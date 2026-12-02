import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, Clock, MapPin } from 'lucide-react'
import { errorMessage } from '../api/client.js'
import { fetchMyApplications, fetchUserReviews, withdrawApplication } from '../api/jobs.js'
import { useAuth } from '../context/useAuth.js'
import { jobPhoto } from '../lib/categoryLook.js'
import { dayLabel, formatDate, formatPay, formatTimeRange } from '../lib/format.js'
import { applicationStatus } from '../lib/status.js'

const LIVE = ['open', 'filled', 'in_progress']

// What the worker should see: a short label and a colour for the application's stage.
function stage(application) {
  const jobState = application.job_detail.status

  if (application.status === 'accepted') {
    if (jobState === 'completed') {
      return application.is_paid
        ? { label: 'Paid', tone: 'open' }
        : { label: 'Done, awaiting payment', tone: 'filled' }
    }
    if (jobState === 'in_progress') return { label: 'In progress', tone: 'progress' }
    if (jobState === 'cancelled') return { label: 'Job cancelled', tone: 'cancelled' }
    return { label: 'Accepted', tone: 'open' }
  }
  if (application.status === 'pending') return { label: 'Waiting for the host', tone: 'filled' }
  return applicationStatus(application.status)
}

function ApplicationCard({ application, busy, onWithdraw }) {
  const job = application.job_detail
  const [photoFailed, setPhotoFailed] = useState(false)
  const photo = jobPhoto(job)
  const info = stage(application)

  const canWithdraw =
    ['pending', 'accepted'].includes(application.status) && ['open', 'filled'].includes(job.status)
  const accepted = application.status === 'accepted' && job.status !== 'cancelled'

  return (
    <li className="app-card">
      <Link to={`/jobs/${job.id}`} className="app-photo" tabIndex={-1} aria-hidden="true">
        {photo && !photoFailed && (
          <img src={photo} alt="" loading="lazy" onError={() => setPhotoFailed(true)} />
        )}
      </Link>

      <div className="app-body">
        <div className="app-top">
          <div>
            <h3><Link to={`/jobs/${job.id}`}>{job.title}</Link></h3>
            <p className="my-job-cat">
              {job.category_name} &middot; Hosted by {job.provider_name}
            </p>
          </div>
          <span className={`status-chip tone-${info.tone}`}>{info.label}</span>
        </div>

        <p className="my-job-meta">
          <span><CalendarDays size={16} aria-hidden="true" /> {dayLabel(job.date)}, {formatDate(job.date)}</span>
          <span><Clock size={16} aria-hidden="true" /> {formatTimeRange(job.start_time, job.end_time)}</span>
          <strong>{formatPay(job.pay_amount)}</strong>
        </p>

        {accepted && (
          <p className="app-where">
            <MapPin size={16} aria-hidden="true" />
            {job.address_text || 'The host will share the address shortly.'}
          </p>
        )}
        {application.status === 'pending' && (
          <p className="hint">The exact location is shared once the host accepts you.</p>
        )}

        <div className="applicant-actions">
          {canWithdraw && (
            <button
              type="button"
              className="btn btn-outline btn-small"
              disabled={busy}
              onClick={() => onWithdraw(application)}
            >
              Withdraw
            </button>
          )}
          <Link to={`/jobs/${job.id}`} className="plain-link">
            {accepted ? 'Open job page for route and street view' : 'Open job page'}
          </Link>
        </div>
      </div>
    </li>
  )
}

function Section({ title, items, busy, onWithdraw }) {
  if (items.length === 0) return null
  return (
    <div>
      <h2 className="section-title">{title} ({items.length})</h2>
      <ul className="my-job-list">
        {items.map((application) => (
          <ApplicationCard
            key={application.id}
            application={application}
            busy={busy}
            onWithdraw={onWithdraw}
          />
        ))}
      </ul>
    </div>
  )
}

export default function MyApplications() {
  const { user, loading: authLoading } = useAuth()
  const [reloadKey, setReloadKey] = useState(0)
  const [state, setState] = useState({ key: null, applications: [], reviews: null, error: '' })
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')

  const isWorker = user?.role === 'worker'
  const userId = user?.id
  const key = `${userId ?? 'guest'}|${reloadKey}`
  const loading = isWorker && state.key !== key

  useEffect(() => {
    if (!isWorker) return undefined
    let ignore = false

    async function load() {
      try {
        const [applications, reviews] = await Promise.all([
          fetchMyApplications(),
          fetchUserReviews(userId).catch(() => null),
        ])
        if (!ignore) setState({ key, applications, reviews, error: '' })
      } catch (err) {
        if (!ignore) setState({ key, applications: [], reviews: null, error: errorMessage(err) })
      }
    }

    load()
    return () => {
      ignore = true
    }
  }, [isWorker, userId, key])

  async function handleWithdraw(application) {
    const title = application.job_detail.title
    if (!window.confirm(`Withdraw from "${title}"? You cannot apply to this job again.`)) return
    setBusy(true)
    setActionError('')
    try {
      await withdrawApplication(application.id)
      setReloadKey((count) => count + 1)
    } catch (err) {
      setActionError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  if (authLoading) return null

  if (!user) {
    return (
      <section className="coming-soon">
        <h1>Log in to see your applications</h1>
        <Link to="/login" className="btn btn-ink">Log in</Link>
      </section>
    )
  }

  if (!isWorker) {
    return (
      <section className="coming-soon">
        <h1>This page is for workers</h1>
        <p>As a host, you manage applicants from your jobs.</p>
        <Link to="/my-jobs" className="btn btn-ink">My jobs</Link>
      </section>
    )
  }

  const { applications, reviews } = state
  const isActive = (a) =>
    a.status === 'pending' || (a.status === 'accepted' && LIVE.includes(a.job_detail.status))
  const isFinished = (a) => a.status === 'accepted' && a.job_detail.status === 'completed'

  const active = applications.filter(isActive)
  const finished = applications.filter(isFinished)
  const closed = applications.filter((a) => !isActive(a) && !isFinished(a))

  const earned = applications
    .filter((a) => a.status === 'accepted' && a.is_paid)
    .reduce((sum, a) => sum + a.job_detail.pay_amount, 0)
  const rating = reviews?.review_count ? `${reviews.average_rating} ★` : 'No reviews yet'

  return (
    <section className="my-jobs">
      <h1>My applications</h1>

      {!user.is_verified && (
        <p className="notice">
          Your profile is waiting for verification by the Jobbie team. You can apply to jobs once it
          is verified.
        </p>
      )}

      <ul className="stats">
        <li><strong>{formatPay(earned)}</strong><span>Earned</span></li>
        <li><strong>{finished.length}</strong><span>Jobs completed</span></li>
        <li><strong>{rating}</strong><span>Your rating</span></li>
      </ul>

      {state.error && <p className="alert" role="alert">{state.error}</p>}
      {actionError && <p className="alert" role="alert">{actionError}</p>}
      {loading && <p className="hint">Loading your applications…</p>}

      {!loading && !state.error && applications.length === 0 && (
        <div className="empty">
          <h2>You have not applied to any jobs yet</h2>
          <p>Find a job close to home and apply. It takes a minute.</p>
          <Link to="/" className="btn btn-ink btn-small">Find work</Link>
        </div>
      )}

      <Section title="Active" items={active} busy={busy} onWithdraw={handleWithdraw} />
      <Section title="Finished" items={finished} busy={busy} onWithdraw={handleWithdraw} />
      <Section title="Closed" items={closed} busy={busy} onWithdraw={handleWithdraw} />
    </section>
  )
}