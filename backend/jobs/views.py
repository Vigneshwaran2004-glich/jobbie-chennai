from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Avg, Count, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Application, Category, Job, JobPhoto, Report, Review
from .permissions import IsJobOwnerOrReadOnly, IsProvider, IsVerified, IsWorker
from .photos import MAX_PHOTOS, clean_image
from .privacy import exact_job_ids
from .serializers import (
    ApplicationSerializer,
    CategorySerializer,
    JobPhotoSerializer,
    JobSerializer,
    ReportSerializer,
    ReviewSerializer,
)
from .utils import haversine_km

User = get_user_model()


class CategoryListView(generics.ListAPIView):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [permissions.AllowAny]


class JobListCreateView(generics.ListCreateAPIView):
    serializer_class = JobSerializer

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsProvider(), IsVerified()]
        return [permissions.AllowAny()]
    
    def get_queryset(self):
        queryset = Job.objects.filter(
            status=Job.Status.OPEN,
            date__gte=timezone.localdate(),
        ).select_related("provider", "category").prefetch_related("photos")

        category = self.request.query_params.get("category")
        if category:
            queryset = queryset.filter(category_id=category)

        return queryset.order_by("date", "start_time")

    def list(self, request, *args, **kwargs):
        lat = request.query_params.get("lat")
        lng = request.query_params.get("lng")

        if lat is None and lng is None:
            return super().list(request, *args, **kwargs)

        try:
            lat = float(lat)
            lng = float(lng)
        except (TypeError, ValueError):
            return Response(
                {"detail": "Both lat and lng must be given, as numbers."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not (-90 <= lat <= 90 and -180 <= lng <= 180):
            return Response(
                {"detail": "lat or lng is out of range."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        radius = request.query_params.get("radius_km")
        if radius is not None:
            try:
                radius = float(radius)
                if radius <= 0:
                    raise ValueError
            except ValueError:
                return Response(
                    {"detail": "radius_km must be a number above 0."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        exact_ids = exact_job_ids(request.user)
        nearby = []
        for job in self.filter_queryset(self.get_queryset()):
            is_exact = job.id in exact_ids
            job_lat = job.latitude if is_exact else round(job.latitude, 2)
            job_lng = job.longitude if is_exact else round(job.longitude, 2)
            distance = haversine_km(lat, lng, job_lat, job_lng)

        nearby.sort(key=lambda job: job.distance_km)
        serializer = self.get_serializer(nearby, many=True)
        return Response(serializer.data)

    def perform_create(self, serializer):
        serializer.save(provider=self.request.user)


class MyJobsView(generics.ListAPIView):
    serializer_class = JobSerializer
    permission_classes = [IsProvider]

    def get_queryset(self):
        return (
            Job.objects.filter(provider=self.request.user)
            .select_related("provider", "category")
            .prefetch_related("photos")
            .annotate(
                pending_count=Count(
                    "applications",
                    filter=Q(applications__status=Application.Status.PENDING),
                    distinct=True,
                ),
                accepted_count=Count(
                    "applications",
                    filter=Q(applications__status=Application.Status.ACCEPTED),
                    distinct=True,
                ),
            )
            .order_by("-created_at")
        )


class JobDetailView(generics.RetrieveUpdateAPIView):
    queryset = (
        Job.objects.select_related("provider", "category")
        .prefetch_related("photos")
        .annotate(
            pending_count=Count(
                "applications",
                filter=Q(applications__status=Application.Status.PENDING),
                distinct=True,
            ),
            accepted_count=Count(
                "applications",
                filter=Q(applications__status=Application.Status.ACCEPTED),
                distinct=True,
            ),
        )
    )
    serializer_class = JobSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsJobOwnerOrReadOnly]
    http_method_names = ["get", "patch", "head", "options"]

    CORE_FIELDS = (
        "pay_amount", "date", "start_time", "end_time",
        "latitude", "longitude", "address_text",
    )

    def perform_update(self, serializer):
        job = serializer.instance
        if job.status != Job.Status.OPEN:
            raise ValidationError({"detail": "Only open jobs can be edited."})

        accepted = job.applications.filter(status=Application.Status.ACCEPTED).count()
        data = serializer.validated_data

        if accepted:
            changed = [
                name for name in self.CORE_FIELDS
                if name in data and data[name] != getattr(job, name)
            ]
            if changed:
                raise ValidationError({
                    "detail": (
                        "You cannot change the pay, time or place after a worker has "
                        "been accepted. Cancel the job instead."
                    )
                })

        if "workers_needed" in data and data["workers_needed"] < accepted:
            raise ValidationError({
                "workers_needed": f"You have already accepted {accepted} worker(s)."
            })

        job = serializer.save()
        if accepted and accepted >= job.workers_needed:
            job.status = Job.Status.FILLED
            job.save(update_fields=["status"])


class ApplyToJobView(APIView):
    permission_classes = [IsWorker, IsVerified]

    def post(self, request, pk):
        job = get_object_or_404(Job, pk=pk)

        if job.status != Job.Status.OPEN:
            return Response(
                {"detail": "This job is not open for applications."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if job.date < timezone.localdate():
            return Response(
                {"detail": "This job date has already passed."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if Application.objects.filter(job=job, worker=request.user).exists():
            return Response(
                {"detail": "You have already applied to this job."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = ApplicationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(job=job, worker=request.user)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class MyApplicationsView(generics.ListAPIView):
    serializer_class = ApplicationSerializer
    permission_classes = [IsWorker]

    def get_queryset(self):
        return (
            Application.objects.filter(worker=self.request.user)
            .select_related("job", "job__category", "job__provider", "worker")
            .order_by("-applied_at")
        )


class JobApplicationsView(generics.ListAPIView):
    serializer_class = ApplicationSerializer
    permission_classes = [IsProvider]

    def get_queryset(self):
        job = get_object_or_404(Job, pk=self.kwargs["pk"], provider=self.request.user)
        return (
            job.applications.select_related("job", "job__category", "job__provider", "worker")
            .order_by("applied_at")
        )


class ApplicationDecisionView(APIView):
    """Accept or reject an application. Which one is set in urls.py."""

    permission_classes = [IsProvider]
    decision = None

    def post(self, request, pk):
        with transaction.atomic():
            application = get_object_or_404(
                Application, pk=pk, job__provider=request.user
            )
            job = Job.objects.select_for_update().get(pk=application.job_id)

            if application.status != Application.Status.PENDING:
                return Response(
                    {"detail": "Only pending applications can be accepted or rejected."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if self.decision == Application.Status.ACCEPTED:
                if job.status != Job.Status.OPEN:
                    return Response(
                        {"detail": "This job is no longer open."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                application.status = Application.Status.ACCEPTED
                application.save()

                accepted = job.applications.filter(
                    status=Application.Status.ACCEPTED
                ).count()
                if accepted >= job.workers_needed:
                    job.status = Job.Status.FILLED
                    job.save()
            else:
                application.status = Application.Status.REJECTED
                application.save()

        return Response(ApplicationSerializer(application).data)


class WithdrawApplicationView(APIView):
    permission_classes = [IsWorker]

    def post(self, request, pk):
        with transaction.atomic():
            application = get_object_or_404(Application, pk=pk, worker=request.user)
            job = Job.objects.select_for_update().get(pk=application.job_id)

            if application.status not in (
                Application.Status.PENDING,
                Application.Status.ACCEPTED,
            ):
                return Response(
                    {"detail": "This application can no longer be withdrawn."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if job.status not in (Job.Status.OPEN, Job.Status.FILLED):
                return Response(
                    {"detail": "You cannot withdraw once the job has started."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            application.status = Application.Status.WITHDRAWN
            application.save()

            accepted = job.applications.filter(
                status=Application.Status.ACCEPTED
            ).count()
            if job.status == Job.Status.FILLED and accepted < job.workers_needed:
                job.status = Job.Status.OPEN
                job.save()

        return Response(ApplicationSerializer(application).data)


class StartJobView(APIView):
    permission_classes = [IsProvider]

    def post(self, request, pk):
        with transaction.atomic():
            job = get_object_or_404(
                Job.objects.select_for_update(), pk=pk, provider=request.user
            )

            if job.status not in (Job.Status.OPEN, Job.Status.FILLED):
                return Response(
                    {"detail": "Only an open or filled job can be started."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if job.date > timezone.localdate():
                return Response(
                    {"detail": "You can only start a job on its scheduled date."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            accepted = job.applications.filter(
                status=Application.Status.ACCEPTED
            ).count()
            if accepted == 0:
                return Response(
                    {"detail": "Accept at least one worker before starting the job."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            job.applications.filter(status=Application.Status.PENDING).update(
                status=Application.Status.REJECTED
            )
            job.status = Job.Status.IN_PROGRESS
            job.save()

        return Response(JobSerializer(job).data)


class CompleteJobView(APIView):
    permission_classes = [IsProvider]

    def post(self, request, pk):
        job = get_object_or_404(Job, pk=pk, provider=request.user)

        if job.status != Job.Status.IN_PROGRESS:
            return Response(
                {"detail": "Only a job in progress can be completed."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        job.status = Job.Status.COMPLETED
        job.save()
        return Response(JobSerializer(job).data)


class MarkPaidView(APIView):
    permission_classes = [IsProvider]

    def post(self, request, pk):
        application = get_object_or_404(
            Application.objects.select_related("job"),
            pk=pk,
            job__provider=request.user,
        )

        if (
            application.status != Application.Status.ACCEPTED
            or application.job.status != Job.Status.COMPLETED
        ):
            return Response(
                {"detail": "Payment can only be confirmed for an accepted worker on a completed job."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if application.is_paid:
            return Response(
                {"detail": "This worker is already marked as paid."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        application.is_paid = True
        application.save()
        return Response(ApplicationSerializer(application).data)


class CreateReviewView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        job = get_object_or_404(Job, pk=pk)
        user = request.user

        if job.status != Job.Status.COMPLETED:
            return Response(
                {"detail": "You can only review after the job is completed."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        accepted_worker_ids = set(
            job.applications.filter(status=Application.Status.ACCEPTED)
            .values_list("worker_id", flat=True)
        )

        if user == job.provider:
            try:
                reviewee_id = int(request.data.get("reviewee"))
            except (TypeError, ValueError):
                return Response(
                    {"detail": "Send the id of the worker you are reviewing as 'reviewee'."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if reviewee_id not in accepted_worker_ids:
                return Response(
                    {"detail": "You can only review a worker who worked on this job."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            reviewee = User.objects.get(pk=reviewee_id)
        elif user.id in accepted_worker_ids:
            reviewee = job.provider
        else:
            return Response(
                {"detail": "Only people who took part in this job can review it."},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = ReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        if Review.objects.filter(job=job, reviewer=user, reviewee=reviewee).exists():
            return Response(
                {"detail": "You have already reviewed this person for this job."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer.save(job=job, reviewer=user, reviewee=reviewee)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class UserReviewsView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request, pk):
        user = get_object_or_404(User, pk=pk)
        reviews = (
            Review.objects.filter(reviewee=user)
            .select_related("reviewer", "reviewee")
            .order_by("-created_at")
        )
        summary = reviews.aggregate(average=Avg("rating"), count=Count("id"))
        average = summary["average"]
        return Response(
            {
                "user": user.username,
                "average_rating": round(average, 1) if average is not None else None,
                "review_count": summary["count"],
                "reviews": ReviewSerializer(reviews, many=True).data,
            }
        )
    
class CreateReportView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ReportSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        job = serializer.validated_data["job"]
        reported = serializer.validated_data["reported_user"]
        user = request.user

        if reported == user:
            return Response(
                {"detail": "You cannot report yourself."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        participant_ids = set(job.applications.values_list("worker_id", flat=True))
        participant_ids.add(job.provider_id)
        if user.id not in participant_ids or reported.id not in participant_ids:
            return Response(
                {"detail": "You can only report someone you shared this job with."},
                status=status.HTTP_403_FORBIDDEN,
            )

        if Report.objects.filter(
            reporter=user,
            reported_user=reported,
            job=job,
            status=Report.Status.NEW,
        ).exists():
            return Response(
                {"detail": "You already reported this person for this job. It is being reviewed."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer.save(reporter=user)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    
class CancelJobView(APIView):
    permission_classes = [IsProvider]

    def post(self, request, pk):
        with transaction.atomic():
            job = get_object_or_404(
                Job.objects.select_for_update(), pk=pk, provider=request.user
            )

            if job.status not in (Job.Status.OPEN, Job.Status.FILLED):
                return Response(
                    {"detail": "Only an open or filled job can be cancelled."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            job.applications.filter(status=Application.Status.PENDING).update(
                status=Application.Status.REJECTED
            )
            job.status = Job.Status.CANCELLED
            job.save()

        return Response(JobSerializer(job).data)
    
class MyReviewsView(generics.ListAPIView):
    serializer_class = ReviewSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return (
            Review.objects.filter(reviewer=self.request.user)
            .select_related("reviewer", "reviewee")
            .order_by("-created_at")
        )
    
class JobPhotoCreateView(APIView):
    permission_classes = [IsProvider]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, pk):
        job = get_object_or_404(Job, pk=pk, provider=request.user)

        if job.status not in (Job.Status.OPEN, Job.Status.FILLED):
            return Response(
                {"detail": "Photos can only be changed while the job is open or filled."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if job.photos.count() >= MAX_PHOTOS:
            return Response(
                {"detail": f"A job can have at most {MAX_PHOTOS} photos."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        upload = request.data.get("image")
        if upload is None:
            return Response(
                {"detail": "Send an image file in the 'image' field."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            cleaned = clean_image(upload)
        except ValueError as error:
            return Response({"detail": str(error)}, status=status.HTTP_400_BAD_REQUEST)

        photo = JobPhoto.objects.create(job=job, image=cleaned)
        return Response(
            JobPhotoSerializer(photo, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


class JobPhotoDeleteView(APIView):
    permission_classes = [IsProvider]

    def delete(self, request, pk, photo_id):
        photo = get_object_or_404(
            JobPhoto.objects.select_related("job"),
            pk=photo_id,
            job_id=pk,
            job__provider=request.user,
        )
        if photo.job.status not in (Job.Status.OPEN, Job.Status.FILLED):
            return Response(
                {"detail": "Photos can only be changed while the job is open or filled."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        photo.image.delete(save=False)
        photo.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)