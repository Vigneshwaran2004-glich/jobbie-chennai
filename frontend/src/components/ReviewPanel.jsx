import { useState } from 'react'
import { errorMessage } from '../api/client.js'
import { createReview } from '../api/jobs.js'
import StarRating from './StarRating.jsx'

function ReviewForm({ jobId, revieweeId, revieweeName, onDone, onCancel }) {
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    if (rating === 0) {
      setError('Choose a rating from 1 to 5 stars.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await createReview(jobId, { rating, comment: comment.trim(), reviewee: revieweeId })
      onDone()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="review-form" onSubmit={handleSubmit}>
      <p className="review-q">How was it with {revieweeName}?</p>
      <StarRating name={`rating-${jobId}-${revieweeId}`} value={rating} onChange={setRating} />
      <textarea
        className="input"
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        maxLength={500}
        placeholder="Optional: a line or two for others to read."
        aria-label="Comment"
      />
      {error && <p className="alert" role="alert">{error}</p>}
      <div className="applicant-actions">
        <button type="submit" className="btn btn-ink btn-small" disabled={busy}>
          {busy ? 'Saving…' : 'Submit review'}
        </button>
        <button type="button" className="btn btn-outline btn-small" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}

// Shows "Rate X", the form, or the review you already wrote.
export default function ReviewPanel({ jobId, revieweeId, revieweeName, review, onSaved }) {
  const [open, setOpen] = useState(false)

  if (review) {
    return (
      <p className="reviewed">
        You rated {revieweeName} <strong>{review.rating} ★</strong>
        {review.comment && <span> &mdash; &ldquo;{review.comment}&rdquo;</span>}
      </p>
    )
  }

  if (!open) {
    return (
      <button type="button" className="btn btn-outline btn-small" onClick={() => setOpen(true)}>
        Rate {revieweeName}
      </button>
    )
  }

  return (
    <ReviewForm
      jobId={jobId}
      revieweeId={revieweeId}
      revieweeName={revieweeName}
      onDone={() => {
        setOpen(false)
        onSaved()
      }}
      onCancel={() => setOpen(false)}
    />
  )
}