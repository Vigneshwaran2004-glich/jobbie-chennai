from django.urls import path

from .models import Application
from .views import (
    ApplicationDecisionView,
    ApplyToJobView,
    CancelJobView,
    CategoryListView,
    CompleteJobView,
    CreateReportView,
    CreateReviewView,
    JobApplicationsView,
    JobDetailView,
    JobListCreateView,
    MarkPaidView,
    MyApplicationsView,
    MyJobsView,
    MyReviewsView,
    StartJobView,
    UserReviewsView,
    WithdrawApplicationView,
)

urlpatterns = [
    path("categories/", CategoryListView.as_view(), name="category-list"),
    path("jobs/", JobListCreateView.as_view(), name="job-list"),
    path("jobs/mine/", MyJobsView.as_view(), name="my-jobs"),
    path("jobs/<int:pk>/", JobDetailView.as_view(), name="job-detail"),
    path("jobs/<int:pk>/apply/", ApplyToJobView.as_view(), name="job-apply"),
    path("jobs/<int:pk>/applications/", JobApplicationsView.as_view(), name="job-applications"),
    path("jobs/<int:pk>/start/", StartJobView.as_view(), name="job-start"),
    path("jobs/<int:pk>/complete/", CompleteJobView.as_view(), name="job-complete"),
    path("jobs/<int:pk>/cancel/", CancelJobView.as_view(), name="job-cancel"),
    path("jobs/<int:pk>/reviews/", CreateReviewView.as_view(), name="job-review"),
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
    path("applications/<int:pk>/withdraw/", WithdrawApplicationView.as_view(), name="application-withdraw"),
    path("applications/<int:pk>/mark-paid/", MarkPaidView.as_view(), name="application-mark-paid"),
    path("reviews/mine/", MyReviewsView.as_view(), name="my-reviews"),
    path("users/<int:pk>/reviews/", UserReviewsView.as_view(), name="user-reviews"),
    path("reports/", CreateReportView.as_view(), name="report-create"),
]