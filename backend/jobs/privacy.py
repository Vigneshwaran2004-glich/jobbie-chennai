from .models import Application, Job


def exact_job_ids(user):
    """Ids of the jobs whose exact location this user may see:
    the jobs they posted, and the live jobs where they were accepted."""
    if not user.is_authenticated:
        return set()
    posted = Job.objects.filter(provider=user).values_list("id", flat=True)
    accepted = (
        Application.objects.filter(worker=user, status=Application.Status.ACCEPTED)
        .exclude(job__status=Job.Status.CANCELLED)
        .values_list("job_id", flat=True)
    )
    return set(posted) | set(accepted)