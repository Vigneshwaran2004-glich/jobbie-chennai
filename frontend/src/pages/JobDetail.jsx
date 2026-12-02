import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CalendarDays, Clock, ShieldCheck, Star, Users } from 'lucide-react'
import { errorMessage } from '../api/client.js'
import { fetchJob, fetchUserReviews } from '../api/jobs.js'
import ApplyCard from '../components/ApplyCard.jsx'
import LocationMap from '../components/LocationMap.jsx'
import PhotoGallery from '../components/PhotoGallery.jsx'
import { useAuth } from '../context/useAuth.js'
import { jobPhotos } from '../lib/categoryLook.js'
import { dayLabel, formatDate, formatPay, formatTimeRange } from '../lib/format.js'
import { nearestArea } from '../lib/places.js'

function Stars({ rating }) {
  return (
    <span className="stars" role="img" aria-label={`${rating} out of 5`}>
      {'★'.repeat(rating)}
      {'☆'.repeat(5 - rating)}
    </span>
  )
}

export default function JobDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, loading: authLoading } = useAuth()
  const [state, setState] = useState({ key: null, job: null, reviews: null, error: '' })

  const key = `${id}|${user?.id ?? 'guest'}`
  const loading = state.key !== key

  useEffect(() => {
    if (authLoading) return undefined
    let ignore = false

    async function load() {
      try {
        const job = await fetchJob(id)
        const reviews = await fetchUserReviews(job.provider).catch(() => null)
        if (!ignore) setState({ key, job, reviews, error: '' })
      } catch (err) {
        const message =
          err.response?.status === 404 ? 'This job could not be found.' : errorMessage(err)
        if (!ignore) setState({ key, job: null, reviews: null, error: message })
      }
    }

    load()
    return () => {
      ignore = true
    }
  }, [authLoading, id, key])

  function goBack() {
    if (window.history.length > 1) navigate(-1)
    else navigate('/')
  }

  if (loading) return <p className="detail-status">Loading job…</p>

  if (state.error) {
    return (
      <section className="detail-status">
        <h1>{state.error}</h1>
        <Link to="/" className="btn btn-ink">Back to jobs</Link>
      </section>
    )
  }

  const { job, reviews } = state
  const area = nearestArea(job.latitude, job.longitude)
  const hasReviews = reviews && reviews.review_count > 0

  return (
    <article className="detail">
      <button type="button" className="back-link" onClick={goBack}>
        <ArrowLeft size={18} aria-hidden="true" /> Back
      </button>

      <header className="detail-head">
        <h1>{job.title}</h1>
        <p className="detail-sub">
          {job.category_name} &middot; {area ? `Near ${area}, Chennai` : 'Chennai'}
        </p>
      </header>

      <PhotoGallery photos={jobPhotos(job)} title={job.title} />

      <div className="detail-body">
        <div className="detail-main">
          <section className="host-row">
            <span className="host-avatar" aria-hidden="true">
              {job.provider_name.charAt(0).toUpperCase()}
            </span>
            <div>
              <h2 className="host-name">Hosted by {job.provider_name}</h2>
              <p className="host-meta">
                {job.provider_verified && (
                  <span className="host-badge">
                    <ShieldCheck size={16} aria-hidden="true" /> Verified host
                  </span>
                )}
                {hasReviews && (
                  <span className="host-badge">
                    <Star size={16} aria-hidden="true" /> {reviews.average_rating} &middot;{' '}
                    {reviews.review_count} {reviews.review_count === 1 ? 'review' : 'reviews'}
                  </span>
                )}
              </p>
            </div>
          </section>

          <section className="detail-section">
            <h2>About this job</h2>
            <p className="detail-text">{job.description}</p>
          </section>

          <section className="detail-section">
            <h2>The details</h2>
            <ul className="facts">
              <li>
                <CalendarDays size={22} aria-hidden="true" />
                <span>
                  <strong>{dayLabel(job.date)}, {formatDate(job.date)}</strong>
                  <small>Date</small>
                </span>
              </li>
              <li>
                <Clock size={22} aria-hidden="true" />
                <span>
                  <strong>{formatTimeRange(job.start_time, job.end_time)}</strong>
                  <small>Time</small>
                </span>
              </li>
              <li>
                <Users size={22} aria-hidden="true" />
                <span>
                  <strong>
                    {job.workers_needed} {job.workers_needed === 1 ? 'worker' : 'workers'}
                  </strong>
                  <small>Needed</small>
                </span>
              </li>
              <li>
                <ShieldCheck size={22} aria-hidden="true" />
                <span>
                  <strong>{formatPay(job.pay_amount)}</strong>
                  <small>Fixed pay for the job</small>
                </span>
              </li>
            </ul>
          </section>

          <section className="detail-section" aria-labelledby="reviews-title">
            <h2 id="reviews-title">
              {hasReviews
                ? `${reviews.average_rating} ★ · ${reviews.review_count} ${reviews.review_count === 1 ? 'review' : 'reviews'} of ${job.provider_name}`
                : 'Reviews'}
            </h2>
            {hasReviews ? (
              <ul className="reviews">
                {reviews.reviews.slice(0, 6).map((review) => (
                  <li key={review.id} className="review">
                    <div className="review-head">
                      <strong>{review.reviewer_name}</strong>
                      <span>
                        {new Date(review.created_at).toLocaleDateString('en-IN', {
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                    <Stars rating={review.rating} />
                    {review.comment && <p>{review.comment}</p>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="detail-text">No reviews yet. Reviews appear after a job is completed.</p>
            )}
          </section>

          <LocationMap job={job} />
        </div>

        <div className="detail-side">
          <ApplyCard job={job} user={user} authLoading={authLoading} />
        </div>
      </div>

      {job.status === 'open' && (
        <div className="mobile-bar">
          <div>
            <strong>{formatPay(job.pay_amount)}</strong>
            <span>{dayLabel(job.date)}</span>
          </div>
          <button
            type="button"
            className="btn btn-marigold"
            onClick={() =>
              document.getElementById('apply')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
            }
          >
            Apply
          </button>
        </div>
      )}
    </article>
  )
}