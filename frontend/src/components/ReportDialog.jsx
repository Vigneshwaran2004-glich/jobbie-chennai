import { useEffect, useRef, useState } from 'react'
import { errorMessage } from '../api/client.js'
import { createReport } from '../api/jobs.js'

const REASONS = [
  'No-show',
  'Rude or unsafe behaviour',
  'Asked for extra money',
  'Fake or misleading job',
  'Other',
]

function ReportForm({ jobId, userId, userName, onClose }) {
  const [reason, setReason] = useState(REASONS[0])
  const [details, setDetails] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await createReport({ job: jobId, reported_user: userId, reason, details: details.trim() })
      setSent(true)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  if (sent) {
    return (
      <div className="report-form">
        <h2>Thank you</h2>
        <p>The Jobbie team will review your report. Nothing is shared with {userName}.</p>
        <button type="button" className="btn btn-ink btn-small" onClick={onClose}>Close</button>
      </div>
    )
  }

  return (
    <form className="report-form" onSubmit={handleSubmit}>
      <h2>Report {userName}</h2>
      <p className="hint">Reports go to the Jobbie team, not to {userName}.</p>

      <div className="field">
        <label htmlFor="report-reason">What happened?</label>
        <select id="report-reason" className="input" value={reason} onChange={(event) => setReason(event.target.value)}>
          {REASONS.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="report-details">Details (optional)</label>
        <textarea
          id="report-details"
          className="input"
          value={details}
          onChange={(event) => setDetails(event.target.value)}
          maxLength={1000}
          placeholder="Tell us what happened, so we can look into it."
        />
      </div>

      {error && <p className="alert" role="alert">{error}</p>}

      <div className="applicant-actions">
        <button type="submit" className="btn btn-ink btn-small" disabled={busy}>
          {busy ? 'Sending…' : 'Send report'}
        </button>
        <button type="button" className="btn btn-outline btn-small" onClick={onClose}>Cancel</button>
      </div>
    </form>
  )
}

export default function ReportDialog({ open, onClose, jobId, userId, userName }) {
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      className="report-dialog"
      aria-label="Report a person"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose()
      }}
    >
      {open && <ReportForm jobId={jobId} userId={userId} userName={userName} onClose={onClose} />}
    </dialog>
  )
}