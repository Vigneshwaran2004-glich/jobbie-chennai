from django.urls import path

from .models import Application
from .views import (
    ApplicationDecisionView,
    ApplyToJobView,
    CategoryListView,
    JobApplicationsView,
    JobDetailView,
    JobListCreateView,
    MyApplicationsView,
    MyJobsView,
)

urlpatterns = [
    path("categories/", CategoryListView.as_view(), name="category-list"),
    path("jobs/", JobListCreateView.as_view(), name="job-list"),
    path("jobs/mine/", MyJobsView.as_view(), name="my-jobs"),
    path("jobs/<int:pk>/", JobDetailView.as_view(), name="job-detail"),
    path("jobs/<int:pk>/apply/", ApplyToJobView.as_view(), name="job-apply"),
    path("jobs/<int:pk>/applications/", JobApplicationsView.as_view(), name="job-applications"),
    path("applications/mine/", MyApplicationsView.as_view(), name="my-applications"),
    path(
        "applications/<int:pk>/accept/",
        ApplicationDecisionView.as_view(decision=Application.Status.ACCEPTED),
        name="application-accept",
    ),
    path(
        "applications/<int:pk>/reject/",
        ApplicationDecisionView.as_view(decision=Application.Status.REJECTED),
        name="application-reject",
    ),
]