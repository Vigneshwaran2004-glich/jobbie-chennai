from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Application, Category, Job
from .permissions import IsJobOwnerOrReadOnly, IsProvider, IsWorker
from .serializers import ApplicationSerializer, CategorySerializer, JobSerializer
from .utils import haversine_km

class CategoryListView(generics.ListAPIView):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [permissions.IsAuthenticated]


class JobListCreateView(generics.ListCreateAPIView):
    serializer_class = JobSerializer

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsProvider()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        queryset = Job.objects.filter(
            status=Job.Status.OPEN,
            date__gte=timezone.localdate(),
        ).select_related("provider", "category")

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

        nearby = []
        for job in self.filter_queryset(self.get_queryset()):
            distance = haversine_km(lat, lng, job.latitude, job.longitude)
            if radius is None or distance <= radius:
                job.distance_km = round(distance, 1)
                nearby.append(job)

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
            .order_by("-created_at")
        )


class JobDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Job.objects.select_related("provider", "category")
    serializer_class = JobSerializer
    permission_classes = [permissions.IsAuthenticated, IsJobOwnerOrReadOnly]

class ApplyToJobView(APIView):
    permission_classes = [IsWorker]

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