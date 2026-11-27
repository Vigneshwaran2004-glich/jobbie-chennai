from django.urls import path

from .views import CategoryListView, JobDetailView, JobListCreateView, MyJobsView

urlpatterns = [
    path("categories/", CategoryListView.as_view(), name="category-list"),
    path("jobs/", JobListCreateView.as_view(), name="job-list"),
    path("jobs/mine/", MyJobsView.as_view(), name="my-jobs"),
    path("jobs/<int:pk>/", JobDetailView.as_view(), name="job-detail"),
]