import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, Clock, Users } from 'lucide-react'
import { errorMessage } from '../api/client.js'
import { applyToJob, fetchMyApplications } from '../api/jobs.js'
import { dayLabel, formatDate, formatPay, formatTimeRange } from '../lib/format.js'
import ContactCard from './ContactCard.jsx'
import ReportDialog from './ReportDialog.jsx'

const STATUS_TEXT = {
  pending: 'Application sent. The host will review it.',
  accepted: 'You are in! The exact location is now visible to you.',
  rejected: 'The host chose someone else this time.',
  withdrawn: 'You withdrew your application.',
}

export default function ApplyCard({ job, user, authLoading }) {
  const isWorker = user?.role === 'worker'
  const isOwner = user?.id === job.provider
  const [application, setApplication] = useState(undefined)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [reportOpen, setReportOpen] = useState(false)

  useEffect(() => {
    if (!isWorker) return undefined
    let ignore = false
    fetchMyApplications()
      .then((list) => {
        if (!ignore) setApplication(list.find((item) => item.job === job.id) ?? null)
      })
      .catch(() => {
        if (!ignore) setApplication(null)
      })
    return () => {
      ignore = true
    }
  }, [isWorker, job.id])

  async function handleApply() {
    setBusy(true)
    setError('')
    try {
      setApplication(await applyToJob(job.id, message.trim()))
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  function renderAction() {
    if (authLoading) return null

    if (!user) {
      return (
        <>
          <Link to="/login" className="btn btn-marigold apply-btn">Log in to apply</Link>
          <p className="hint center">
            New here? <Link to="/register">Create an account</Link>
          </p>
        </>
      )
    }
    if (isOwner) {
      return (
        <>
          <p className="notice">This is your job.</p>
          <Link to={`/my-jobs/${job.id}`} className="btn btn-ink apply-btn">Manage this job</Link>
        </>
      )
    }
    if (!isWorker) return <p className="notice">Only worker accounts can apply for jobs.</p>
    if (application === undefined) return <p className="hint">Checking your application…</p>
    if (application) {
      const showContact = application.status === 'accepted' && job.status !== 'cancelled'
      return (
        <>
          <p className={`status status-${application.status}`}>{STATUS_TEXT[application.status]}</p>
          {showContact && (
            <ContactCard name={job.provider_name} phone={job.provider_phone} jobTitle={job.title} />
          )}
          <p className="hint center">
            <button type="button" className="link-button" onClick={() => setReportOpen(true)}>
              Report this host
            </button>
          </p>
        </>
      )
    }
    if (job.status !== 'open') return <p className="notice">This job is no longer open.</p>
    if (!user.is_verified) {
      return (
        <>
          <p className="notice">
            Your profile has to be verified by the Jobbie team before you can apply.{' '}
            <Link to="/profile">Request verification</Link>
          </p>
          <button type="button" className="btn btn-marigold apply-btn" disabled>Apply</button>
        </>
      )
    }
    return (
      <>
        {error && <p className="alert" role="alert">{error}</p>}
        <div className="field">
          <label htmlFor="apply-message">Message to the host (optional)</label>
          <textarea
            id="apply-message"
            className="input"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            maxLength={300}
            placeholder="Say when you can arrive and anything the host should know."
          />
        </div>
        <button type="button" className="btn btn-marigold apply-btn" onClick={handleApply} disabled={busy}>
          {busy ? 'Sending…' : 'Apply for this job'}
        </button>
        <p className="hint center">Nothing is charged here. Pay is settled directly with the host.</p>
      </>
    )
  }

  return (
    <aside id="apply" className="apply-card" aria-label="Apply for this job">
      <p className="apply-pay">
        <strong>{formatPay(job.pay_amount)}</strong> for the job
      </p>

      <ul className="apply-facts">
        <li><CalendarDays size={18} aria-hidden="true" /> {dayLabel(job.date)}, {formatDate(job.date)}</li>
        <li><Clock size={18} aria-hidden="true" /> {formatTimeRange(job.start_time, job.end_time)}</li>
        <li>
          <Users size={18} aria-hidden="true" /> {job.workers_needed}{' '}
          {job.workers_needed === 1 ? 'worker needed' : 'workers needed'}
        </li>
      </ul>

      {renderAction()}

      {application && (
        <ReportDialog
          open={reportOpen}
          onClose={() => setReportOpen(false)}
          jobId={job.id}
          userId={job.provider}
          userName={job.provider_name}
        />
      )}
    </aside>
  )
}