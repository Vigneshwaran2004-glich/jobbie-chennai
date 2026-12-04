import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CalendarDays, Check, Clock, ShieldCheck, Star, Users, X } from 'lucide-react'
import { errorMessage } from '../api/client.js'
import {
  cancelJob,
  completeJob,
  decideApplication,
  fetchJob,
  fetchJobApplications,
  fetchMyReviews,
  markPaid,
  startJob,
} from '../api/jobs.js'
import ReportDialog from '../components/ReportDialog.jsx'
import ReviewPanel from '../components/ReviewPanel.jsx'
import { useAuth } from '../context/useAuth.js'
import { dayLabel, formatDate, formatPay, formatTimeRange } from '../lib/format.js'
import { applicationStatus, jobStatus } from '../lib/status.js'
import JobPhotosEditor from '../components/JobPhotosEditor.jsx'
import ContactCard from '../components/ContactCard.jsx'

const ORDER = { pending: 0, accepted: 1, rejected: 2, withdrawn: 3 }
const todayIso = () => new Date().toLocaleDateString('en-CA')

function Applicant({ application, job, review, locked, onDecide, onPaid, onReport, onReviewed }) {
  const status = applicationStatus(application.status)
  const canAccept = job.status === 'open'
  const completed = application.status === 'accepted' && job.status === 'completed'

  return (
    <li className="applicant">
      <div className="applicant-top">
        <span className="host-avatar" aria-hidden="true">
          {application.worker_name.charAt(0).toUpperCase()}
        </span>
        <div className="applicant-id">
          <h3>{application.worker_name}</h3>
          <p className="applicant-meta">
            {application.worker_verified && (
              <span className="host-badge">
                <ShieldCheck size={16} aria-hidden="true" /> Verified
              </span>
            )}
            <span className="host-badge">
              <Star size={16} aria-hidden="true" /> {application.worker_rating ?? 'New'}
            </span>
            {application.worker_area && <span>{application.worker_area}</span>}
          </p>
        </div>
        <span className={`status-chip tone-${status.tone}`}>{status.label}</span>
      </div>

      {application.worker_bio && <p className="applicant-bio">{application.worker_bio}</p>}
      {application.message && (
        <blockquote className="applicant-message">&ldquo;{application.message}&rdquo;</blockquote>
      )}
       {application.status === 'accepted' && job.status !== 'cancelled' && job.status !== 'completed' && (
        <ContactCard
          name={application.worker_name}
          phone={application.worker_phone}
          jobTitle={job.title}
        />
      )}

      {completed && (
        <ReviewPanel
          jobId={job.id}
          revieweeId={application.worker}
          revieweeName={application.worker_name}
          review={review}
          onSaved={onReviewed}
        />
      )}

      <div className="applicant-actions">
        {application.status === 'pending' && (
          <>
            <button
              type="button"
              className="btn btn-ink btn-small"
              disabled={locked || !canAccept}
              onClick={() => onDecide(application, 'accept')}
            >
              <Check size={16} aria-hidden="true" /> Accept
            </button>
            <button
              type="button"
              className="btn btn-outline btn-small"
              disabled={locked}
              onClick={() => onDecide(application, 'reject')}
            >
              <X size={16} aria-hidden="true" /> Reject
            </button>
            {!canAccept && <span className="hint">This job is no longer open for new workers.</span>}
          </>
        )}

        {completed &&
          (application.is_paid ? (
            <span className="paid-chip">
              <Check size={16} aria-hidden="true" /> Paid
            </span>
          ) : (
            <button
              type="button"
              className="btn btn-marigold btn-small"
              disabled={locked}
              onClick={() => onPaid(application)}
            >
              Mark as paid ({formatPay(job.pay_amount)} in cash)
            </button>
          ))}

        <button type="button" className="link-button push-right" onClick={() => onReport(application)}>
          Report
        </button>
      </div>
    </li>
  )
}

export default function ManageJob() {
  const { id } = useParams()
  const { user, loading: authLoading } = useAuth()
  const [reloadKey, setReloadKey] = useState(0)
  const [state, setState] = useState({ key: null, job: null, applications: [], written: [], error: '' })
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [reportTarget, setReportTarget] = useState(null)

  const isProvider = user?.role === 'provider'
  const key = `${id}|${user?.id ?? 'guest'}|${reloadKey}`
  const loading = isProvider && state.key !== key

  useEffect(() => {
    if (!isProvider) return undefined
    let ignore = false

    async function load() {
      try {
        const [job, applications, written] = await Promise.all([
          fetchJob(id),
          fetchJobApplications(id),
          fetchMyReviews().catch(() => []),
        ])
        if (!ignore) setState({ key, job, applications, written, error: '' })
      } catch (err) {
        const message =
          err.response?.status === 404
            ? 'This job could not be found among your jobs.'
            : errorMessage(err)
        if (!ignore) setState({ key, job: null, applications: [], written: [], error: message })
      }
    }

    load()
    return () => {
      ignore = true
    }
  }, [isProvider, id, key])

  function reload() {
    setReloadKey((count) => count + 1)
  }

  async function run(action) {
    setBusy(true)
    setActionError('')
    try {
      await action()
      reload()
    } catch (err) {
      setActionError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  function handleDecide(application, decision) {
    if (decision === 'reject' && !window.confirm(`Reject ${application.worker_name}?`)) return
    run(() => decideApplication(application.id, decision))
  }

  function handleCancel() {
    if (!window.confirm('Cancel this job? Workers who are waiting will be told they were not selected.')) {
      return
    }
    run(() => cancelJob(id))
  }

  if (authLoading) return null

  if (!user) {
    return (
      <section className="coming-soon">
        <h1>Log in to manage your jobs</h1>
        <Link to="/login" className="btn btn-ink">Log in</Link>
      </section>
    )
  }

  if (!isProvider) {
    return (
      <section className="coming-soon">
        <h1>This page is for hosts</h1>
        <Link to="/" className="btn btn-ink">Find work</Link>
      </section>
    )
  }

  if (state.error) {
    return (
      <section className="coming-soon">
        <h1>{state.error}</h1>
        <Link to="/my-jobs" className="btn btn-ink">Back to my jobs</Link>
      </section>
    )
  }

  const { job, applications, written } = state
  if (!job) return <p className="detail-status">Loading job…</p>

  const writtenMap = new Map(written.map((item) => [`${item.job}:${item.reviewee}`, item]))
  const status = jobStatus(job.status)
  const accepted = applications.filter((item) => item.status === 'accepted')
  const sorted = [...applications].sort(
    (a, b) => ORDER[a.status] - ORDER[b.status] || new Date(a.applied_at) - new Date(b.applied_at),
  )

  const isLive = job.status === 'open' || job.status === 'filled'
  const dateReached = job.date <= todayIso()
  const canStart = isLive && accepted.length > 0 && dateReached

  let startHint = ''
  if (isLive && accepted.length === 0) startHint = 'Accept at least one worker to start the job.'
  else if (isLive && !dateReached) startHint = `You can start this job on ${formatDate(job.date)}.`

  return (
    <section className={loading ? 'manage is-loading' : 'manage'}>
      <Link to="/my-jobs" className="back-link">
        <ArrowLeft size={18} aria-hidden="true" /> My jobs
      </Link>

      <header className="manage-head">
        <div className="manage-title">
          <h1>{job.title}</h1>
          <span className={`status-chip tone-${status.tone}`}>{status.label}</span>
        </div>
        <p className="manage-meta">
          <span><CalendarDays size={16} aria-hidden="true" /> {dayLabel(job.date)}, {formatDate(job.date)}</span>
          <span><Clock size={16} aria-hidden="true" /> {formatTimeRange(job.start_time, job.end_time)}</span>
          <span><Users size={16} aria-hidden="true" /> {accepted.length} of {job.workers_needed} accepted</span>
          <strong>{formatPay(job.pay_amount)}</strong>
        </p>
        <p className="hint">
          {job.address_text} &middot; <Link to={`/jobs/${job.id}`}>View public page</Link>
        </p>
         {job.status === 'open' && (
          <div>
            <Link to={`/my-jobs/${job.id}/edit`} className="btn btn-outline btn-small">
              Edit details
            </Link>
          </div>
        )}
      </header>

      {(isLive || job.status === 'in_progress') && (
        <div className="manage-actions">
          <div className="manage-actions-row">
            {isLive && (
              <button type="button" className="btn btn-marigold btn-small" disabled={busy || !canStart} onClick={() => run(() => startJob(id))}>
                Start job
              </button>
            )}
            {job.status === 'in_progress' && (
              <button type="button" className="btn btn-marigold btn-small" disabled={busy} onClick={() => run(() => completeJob(id))}>
                Mark job completed
              </button>
            )}
            {isLive && (
              <button type="button" className="btn btn-outline btn-danger btn-small" disabled={busy} onClick={handleCancel}>
                Cancel job
              </button>
            )}
          </div>
          {startHint && <p className="hint">{startHint}</p>}
          {job.status === 'in_progress' && (
            <p className="hint">When the work is done, mark it completed. Then you can mark each worker as paid and rate them.</p>
          )}
        </div>
      )}

      {actionError && <p className="alert" role="alert">{actionError}</p>}
      <JobPhotosEditor job={job} onChanged={reload} />

      <div>
        <h2 className="section-title">
          Applicants {applications.length > 0 && `(${applications.length})`}
        </h2>

        {applications.length === 0 ? (
          <div className="empty">
            <h2>No applications yet</h2>
            <p>Workers nearby can see your job on the home page. They will show up here when they apply.</p>
          </div>
        ) : (
          <ul className="applicant-list">
            {sorted.map((application) => (
              <Applicant
                key={application.id}
                application={application}
                job={job}
                review={writtenMap.get(`${job.id}:${application.worker}`)}
                locked={busy}
                onDecide={handleDecide}
                onPaid={(item) => run(() => markPaid(item.id))}
                onReport={setReportTarget}
                onReviewed={reload}
              />
            ))}
          </ul>
        )}
      </div>

      <ReportDialog
        open={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        jobId={job.id}
        userId={reportTarget?.worker}
        userName={reportTarget?.worker_name}
      />
    </section>
  )
}