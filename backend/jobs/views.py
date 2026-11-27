from django.utils import timezone
from rest_framework import generics, permissions

from .models import Category, Job
from .permissions import IsJobOwnerOrReadOnly, IsProvider
from .serializers import CategorySerializer, JobSerializer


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