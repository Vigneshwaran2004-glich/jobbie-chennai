import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { CalendarDays, Clock, Plus, Users } from 'lucide-react'
import { errorMessage } from '../api/client.js'
import { fetchMyJobs } from '../api/jobs.js'
import { useAuth } from '../context/useAuth.js'
import { dayLabel, formatDate, formatPay, formatTimeRange } from '../lib/format.js'
import { jobStatus } from '../lib/status.js'

const UPCOMING = ['open', 'filled', 'in_progress']

function JobRow({ job }) {
  const status = jobStatus(job.status)
  return (
    <li className="my-job">
      <div className="my-job-top">
        <div>
          <h3><Link to={`/my-jobs/${job.id}`}>{job.title}</Link></h3>
          <p className="my-job-cat">{job.category_name}</p>
        </div>
        <span className={`status-chip tone-${status.tone}`}>{status.label}</span>
      </div>

      <p className="my-job-meta">
        <span><CalendarDays size={16} aria-hidden="true" /> {dayLabel(job.date)}, {formatDate(job.date)}</span>
        <span><Clock size={16} aria-hidden="true" /> {formatTimeRange(job.start_time, job.end_time)}</span>
        <span><Users size={16} aria-hidden="true" /> {job.accepted_count} of {job.workers_needed} accepted</span>
      </p>

      <div className="my-job-foot">
        <strong>{formatPay(job.pay_amount)}</strong>
        {job.pending_count > 0 && (
          <Link to={`/my-jobs/${job.id}`} className="badge-wait">
            {job.pending_count} {job.pending_count === 1 ? 'application' : 'applications'} waiting
          </Link>
        )}
        <Link to={`/my-jobs/${job.id}`} className="btn btn-outline btn-small push-right">
          Manage
        </Link>
      </div>
    </li>
  )
}

export default function MyJobs() {
  const { user, loading: authLoading } = useAuth()
  const location = useLocation()
  const [state, setState] = useState({ key: null, jobs: [], error: '' })

  const isProvider = user?.role === 'provider'
  const key = String(user?.id ?? 'guest')
  const loading = isProvider && state.key !== key

  useEffect(() => {
    if (!isProvider) return undefined
    let ignore = false
    fetchMyJobs()
      .then((jobs) => {
        if (!ignore) setState({ key, jobs, error: '' })
      })
      .catch((err) => {
        if (!ignore) setState({ key, jobs: [], error: errorMessage(err) })
      })
    return () => {
      ignore = true
    }
  }, [isProvider, key])

  if (authLoading) return null

  if (!user) {
    return (
      <section className="coming-soon">
        <h1>Log in to see your jobs</h1>
        <Link to="/login" className="btn btn-ink">Log in</Link>
      </section>
    )
  }

  if (!isProvider) {
    return (
      <section className="coming-soon">
        <h1>This page is for hosts</h1>
        <p>As a worker, you can follow your applications instead.</p>
        <Link to="/my-applications" className="btn btn-ink">My applications</Link>
      </section>
    )
  }

  const upcoming = state.jobs.filter((job) => UPCOMING.includes(job.status))
  const past = state.jobs.filter((job) => !UPCOMING.includes(job.status))

  return (
    <section className="my-jobs">
      <div className="my-jobs-head">
        <h1>My jobs</h1>
        <Link to="/post" className="btn btn-marigold btn-small">
          <Plus size={16} aria-hidden="true" /> Post a new job
        </Link>
      </div>

      {location.state?.created && (
        <p className="notice" role="status">
          &ldquo;{location.state.created}&rdquo; is now live. Workers can see it and apply.
        </p>
      )}
      {location.state?.photoFailures > 0 && (
        <p className="alert" role="alert">
          {location.state.photoFailures} photo(s) could not be uploaded. You can add them again from
          the job&rsquo;s manage page.
        </p>
      )}

      {state.error && <p className="alert" role="alert">{state.error}</p>}
      {loading && <p className="hint">Loading your jobs…</p>}

      {!loading && !state.error && state.jobs.length === 0 && (
        <div className="empty">
          <h2>You have not posted any jobs yet</h2>
          <p>Post your first job and workers nearby can apply.</p>
          <Link to="/post" className="btn btn-ink btn-small">Post a job</Link>
        </div>
      )}

      {upcoming.length > 0 && (
        <div>
          <h2 className="section-title">Upcoming</h2>
          <ul className="my-job-list">
            {upcoming.map((job) => <JobRow key={job.id} job={job} />)}
          </ul>
        </div>
      )}

      {past.length > 0 && (
        <div>
          <h2 className="section-title">Past</h2>
          <ul className="my-job-list">
            {past.map((job) => <JobRow key={job.id} job={job} />)}
          </ul>
        </div>
      )}
    </section>
  )
}