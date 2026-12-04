from django.db.models import Avg
from django.utils import timezone
from rest_framework import serializers

from .models import Application, Category, Job, JobPhoto, Report, Review
from .privacy import exact_job_ids


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name"]


class JobPhotoSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()

    class Meta:
        model = JobPhoto
        fields = ["id", "url"]

    def get_url(self, obj):
        request = self.context.get("request")
        url = obj.image.url
        return request.build_absolute_uri(url) if request is not None else url


class JobSerializer(serializers.ModelSerializer):
    provider_name = serializers.CharField(source="provider.username", read_only=True)
    provider_verified = serializers.BooleanField(source="provider.is_verified", read_only=True)
    category_name = serializers.CharField(source="category.name", read_only=True)
    distance_km = serializers.SerializerMethodField()
    pending_count = serializers.SerializerMethodField()
    accepted_count = serializers.SerializerMethodField()
    photos = serializers.SerializerMethodField()

    class Meta:
        model = Job
        fields = [
            "id", "provider", "provider_name", "provider_verified",
            "category", "category_name",
            "title", "description", "pay_amount", "date", "start_time", "end_time",
            "address_text", "latitude", "longitude", "workers_needed",
            "status", "distance_km", "pending_count", "accepted_count", "photos",
            "created_at",
        ]
        read_only_fields = ["id", "provider", "status", "created_at"]

    def get_distance_km(self, obj):
        return getattr(obj, "distance_km", None)

    def get_pending_count(self, obj):
        return getattr(obj, "pending_count", None)

    def get_accepted_count(self, obj):
        return getattr(obj, "accepted_count", None)

    def get_photos(self, obj):
        return JobPhotoSerializer(obj.photos.all(), many=True, context=self.context).data

    def _exact_ids(self):
        request = self.context.get("request")
        if request is None:
            return None
        cached = getattr(request, "_exact_job_ids", None)
        if cached is None:
            cached = exact_job_ids(request.user)
            request._exact_job_ids = cached
        return cached

    def to_representation(self, instance):
        data = super().to_representation(instance)
        exact_ids = self._exact_ids()
        if exact_ids is None or instance.id in exact_ids:
            data["location_is_approximate"] = False
            data["provider_phone"] = instance.provider.phone
        else:
            data["address_text"] = ""
            data["latitude"] = round(instance.latitude, 2)
            data["longitude"] = round(instance.longitude, 2)
            data["location_is_approximate"] = True
            data["provider_phone"] = ""
        return data

    def validate_date(self, value):
        if value < timezone.localdate():
            raise serializers.ValidationError("The job date cannot be in the past.")
        return value

    def validate_pay_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError("Pay must be more than 0.")
        return value

    def validate_workers_needed(self, value):
        if value < 1:
            raise serializers.ValidationError("At least 1 worker is needed.")
        return value

    def validate_latitude(self, value):
        if not -90 <= value <= 90:
            raise serializers.ValidationError("Latitude must be between -90 and 90.")
        return value

    def validate_longitude(self, value):
        if not -180 <= value <= 180:
            raise serializers.ValidationError("Longitude must be between -180 and 180.")
        return value

    def validate(self, data):
        start = data.get("start_time", getattr(self.instance, "start_time", None))
        end = data.get("end_time", getattr(self.instance, "end_time", None))
        if start and end and end <= start:
            raise serializers.ValidationError("End time must be after start time.")
        return data


class ApplicationSerializer(serializers.ModelSerializer):
    job_detail = JobSerializer(source="job", read_only=True)
    worker_name = serializers.CharField(source="worker.username", read_only=True)
    worker_bio = serializers.CharField(source="worker.bio", read_only=True)
    worker_area = serializers.CharField(source="worker.area", read_only=True)
    worker_verified = serializers.BooleanField(source="worker.is_verified", read_only=True)
    worker_rating = serializers.SerializerMethodField()

    class Meta:
        model = Application
        fields = [
            "id", "job", "job_detail", "worker", "worker_name", "worker_bio",
            "worker_area", "worker_verified", "worker_rating", "message",
            "status", "is_paid", "applied_at",
        ]
        read_only_fields = ["id", "job", "worker", "status", "is_paid", "applied_at"]

    def get_worker_rating(self, obj):
        average = obj.worker.reviews_received.aggregate(avg=Avg("rating"))["avg"]
        return round(average, 1) if average is not None else None
    
    def to_representation(self, instance):
        data = super().to_representation(instance)
        request = self.context.get("request")
        job = instance.job
        visible = (
            request is not None
            and request.user.is_authenticated
            and request.user.id == job.provider_id
            and instance.status == Application.Status.ACCEPTED
            and job.status != Job.Status.CANCELLED
        )
        data["worker_phone"] = instance.worker.phone if visible else ""
        return data


class ReviewSerializer(serializers.ModelSerializer):
    reviewer_name = serializers.CharField(source="reviewer.username", read_only=True)
    reviewee_name = serializers.CharField(source="reviewee.username", read_only=True)

    class Meta:
        model = Review
        fields = [
            "id", "job", "reviewer", "reviewer_name", "reviewee",
            "reviewee_name", "rating", "comment", "created_at",
        ]
        read_only_fields = [
            "id", "job", "reviewer", "reviewer_name", "reviewee",
            "reviewee_name", "created_at",
        ]


class ReportSerializer(serializers.ModelSerializer):
    reported_user_name = serializers.CharField(source="reported_user.username", read_only=True)

    class Meta:
        model = Report
        fields = [
            "id", "job", "reporter", "reported_user", "reported_user_name",
            "reason", "details", "status", "created_at",
        ]
        read_only_fields = [
            "id", "reporter", "reported_user_name", "status", "created_at",
        ]
        extra_kwargs = {
            "job": {"required": True, "allow_null": False},
            "reason": {"min_length": 3},
        }