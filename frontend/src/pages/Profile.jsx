import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { MapPin, ShieldCheck, Star } from 'lucide-react'
import { fetchUserReviews } from '../api/jobs.js'
import { changePassword, requestVerification, updateProfile } from '../api/profile.js'
import SearchPill from '../components/SearchPill.jsx'
import { useAuth } from '../context/useAuth.js'
import { fieldErrors } from '../lib/apiErrors.js'

function FieldError({ text }) {
  return text ? <p className="field-error" role="alert">{text}</p> : null
}

function Stars({ rating }) {
  return (
    <span className="stars" role="img" aria-label={`${rating} out of 5`}>
      {'★'.repeat(rating)}
      {'☆'.repeat(5 - rating)}
    </span>
  )
}

function ProfileForm({ user, onSaved }) {
  const isWorker = user.role === 'worker'
  const [form, setForm] = useState({
    email: user.email ?? '',
    phone: user.phone ?? '',
    area: user.area ?? '',
    bio: user.bio ?? '',
  })
  const [point, setPoint] = useState(
    user.latitude != null && user.longitude != null
      ? { lat: user.latitude, lng: user.longitude }
      : null,
  )
  const [locating, setLocating] = useState(false)
  const [errors, setErrors] = useState({})
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)

  function update(field) {
    return (event) => {
      setSaved(false)
      setForm((current) => ({ ...current, [field]: event.target.value }))
    }
  }

  function handlePlace(place) {
    setSaved(false)
    setErrors({})
    setPoint({ lat: Math.round(place.lat * 1e5) / 1e5, lng: Math.round(place.lng * 1e5) / 1e5 })
    if (place.label && place.label !== 'you') {
      setForm((current) => ({ ...current, area: place.label }))
    }
  }

  function handleLocate() {
    if (!navigator.geolocation) {
      setErrors({ location: 'Your browser cannot share its location.' })
      return
    }
    setLocating(true)
    setErrors({})
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        handlePlace({ lat: coords.latitude, lng: coords.longitude, label: 'you' })
        setLocating(false)
      },
      () => {
        setErrors({ location: 'We could not get your location. Search your area instead.' })
        setLocating(false)
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setErrors({})
    setSaved(false)
    try {
      await updateProfile({
        email: form.email.trim(),
        phone: form.phone.trim(),
        area: form.area.trim(),
        bio: form.bio.trim(),
        ...(isWorker ? { latitude: point?.lat ?? null, longitude: point?.lng ?? null } : {}),
      })
      await onSaved()
      setSaved(true)
    } catch (err) {
      setErrors(fieldErrors(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="profile-card" onSubmit={handleSubmit}>
      <h2>Your details</h2>

      <div className="field">
        <label htmlFor="p-email">Email</label>
        <input id="p-email" className="input" type="email" value={form.email} onChange={update('email')} required />
        <FieldError text={errors.email} />
      </div>

      <div className="field">
        <label htmlFor="p-phone">Phone (optional)</label>
        <input id="p-phone" className="input" type="tel" value={form.phone} onChange={update('phone')} placeholder="9876543210" />
        <p className="hint">Never shown on public pages.</p>
        <FieldError text={errors.phone} />
      </div>

      <div className="field">
        <label htmlFor="p-area">Your area in Chennai</label>
        <input id="p-area" className="input" value={form.area} onChange={update('area')} maxLength={100} placeholder="For example, Velachery" />
        <FieldError text={errors.area} />
      </div>

      <div className="field">
        <label htmlFor="p-bio">{isWorker ? 'About you' : 'About you or your business'}</label>
        <textarea
          id="p-bio"
          className="input"
          value={form.bio}
          onChange={update('bio')}
          maxLength={300}
          placeholder={
            isWorker
              ? 'A line or two: your college, what you are good at, when you are free.'
              : 'A line or two about you or your shop, so workers know who they are helping.'
          }
        />
        <FieldError text={errors.bio} />
      </div>

      {isWorker && (
        <div className="field">
          <p className="field-label">Where you look for work</p>
          <SearchPill onPlace={handlePlace} onLocate={handleLocate} locating={locating} />
          {point ? (
            <p className="where-set">
              <MapPin size={16} aria-hidden="true" />
              Saved{form.area ? ` near ${form.area}` : ''}. The home page will show jobs close to here first.
              <button type="button" className="link-button" onClick={() => { setPoint(null); setSaved(false) }}>
                Remove
              </button>
            </p>
          ) : (
            <p className="hint">
              Search your area, or press the target button to use your current position. Only you can
              see this, and it is never shown to other people.
            </p>
          )}
          <FieldError text={errors.location || errors.latitude || errors.longitude || errors.non_field_errors} />
        </div>
      )}

      {errors.general && <p className="alert" role="alert">{errors.general}</p>}
      {saved && <p className="notice" role="status">Saved.</p>}

      <button type="submit" className="btn btn-ink" disabled={busy}>
        {busy ? 'Saving…' : 'Save changes'}
      </button>
    </form>
  )
}

function VerificationCard({ user, onSaved }) {
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await requestVerification(note.trim())
      await onSaved()
    } catch (err) {
      const errors = fieldErrors(err)
      setError(errors.note || errors.general || 'Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  if (user.is_verified) {
    return (
      <div className="profile-card">
        <h2>Verification</h2>
        <p className="verify-ok">
          <ShieldCheck size={20} aria-hidden="true" /> Verified by the Jobbie team
        </p>
        <p className="hint">
          {user.role === 'provider'
            ? 'You can post jobs.'
            : 'You can apply to jobs.'}
        </p>
      </div>
    )
  }

  if (user.verification_requested_at) {
    return (
      <div className="profile-card">
        <h2>Verification</h2>
        <p className="chip-wait">Request received</p>
        <p>
          Sent on{' '}
          {new Date(user.verification_requested_at).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })}
          . The Jobbie team will check it and verify your profile.
        </p>
        <blockquote className="applicant-message">&ldquo;{user.verification_note}&rdquo;</blockquote>
      </div>
    )
  }

  return (
    <form className="profile-card" onSubmit={handleSubmit}>
      <h2>Get verified</h2>
      <p>
        {user.role === 'provider'
          ? 'Hosts are checked before they can post jobs.'
          : 'Workers are checked before they can apply to jobs.'}{' '}
        Tell us who you are, and the Jobbie team will review it.
      </p>
      <div className="field">
        <label htmlFor="v-note">About you</label>
        <textarea
          id="v-note"
          className="input"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          maxLength={300}
          placeholder={
            user.role === 'provider'
              ? 'Your name and what you run, for example: Priya, owner of a bakery in Mylapore.'
              : 'Your college and course, for example: BSc Computer Science, Loyola College.'
          }
          required
        />
      </div>
      {error && <p className="alert" role="alert">{error}</p>}
      <button type="submit" className="btn btn-marigold" disabled={busy}>
        {busy ? 'Sending…' : 'Request verification'}
      </button>
    </form>
  )
}

function PasswordForm() {
  const [form, setForm] = useState({ old: '', next: '', again: '' })
  const [errors, setErrors] = useState({})
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)

  function update(field) {
    return (event) => {
      setDone(false)
      setForm((current) => ({ ...current, [field]: event.target.value }))
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setDone(false)
    if (form.next !== form.again) {
      setErrors({ again: 'The two new passwords do not match.' })
      return
    }
    setBusy(true)
    setErrors({})
    try {
      await changePassword(form.old, form.next)
      setForm({ old: '', next: '', again: '' })
      setDone(true)
    } catch (err) {
      setErrors(fieldErrors(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="profile-card" onSubmit={handleSubmit}>
      <h2>Change password</h2>

      <div className="field">
        <label htmlFor="pw-old">Current password</label>
        <input id="pw-old" className="input" type="password" value={form.old} onChange={update('old')} autoComplete="current-password" required />
        <FieldError text={errors.old_password} />
      </div>
      <div className="field">
        <label htmlFor="pw-new">New password</label>
        <input id="pw-new" className="input" type="password" value={form.next} onChange={update('next')} autoComplete="new-password" required />
        <FieldError text={errors.new_password} />
      </div>
      <div className="field">
        <label htmlFor="pw-again">New password again</label>
        <input id="pw-again" className="input" type="password" value={form.again} onChange={update('again')} autoComplete="new-password" required />
        <FieldError text={errors.again} />
      </div>

      {errors.general && <p className="alert" role="alert">{errors.general}</p>}
      {done && <p className="notice" role="status">Password changed.</p>}

      <button type="submit" className="btn btn-outline" disabled={busy}>
        {busy ? 'Saving…' : 'Change password'}
      </button>
    </form>
  )
}

export default function Profile() {
  const { user, loading: authLoading, refreshUser } = useAuth()
  const [reviews, setReviews] = useState({ key: null, data: null })
  const userId = user?.id

  useEffect(() => {
    if (!userId) return undefined
    let ignore = false
    fetchUserReviews(userId)
      .then((data) => {
        if (!ignore) setReviews({ key: userId, data })
      })
      .catch(() => {
        if (!ignore) setReviews({ key: userId, data: null })
      })
    return () => {
      ignore = true
    }
  }, [userId])

  if (authLoading) return null

  if (!user) {
    return (
      <section className="coming-soon">
        <h1>Log in to see your profile</h1>
        <Link to="/login" className="btn btn-ink">Log in</Link>
      </section>
    )
  }

  const received = reviews.key === userId ? reviews.data : null
  const hasReviews = received && received.review_count > 0

  return (
    <section className="profile">
      <header className="profile-head">
        <span className="host-avatar big" aria-hidden="true">
          {user.username.charAt(0).toUpperCase()}
        </span>
        <div>
          <h1>{user.username}</h1>
          <p className="host-meta">
            <span>{user.role === 'provider' ? 'Host' : 'Worker'}</span>
            {user.is_verified ? (
              <span className="host-badge">
                <ShieldCheck size={16} aria-hidden="true" /> Verified
              </span>
            ) : (
              <span className="chip-wait">Awaiting verification</span>
            )}
            {hasReviews && (
              <span className="host-badge">
                <Star size={16} aria-hidden="true" /> {received.average_rating} &middot;{' '}
                {received.review_count} {received.review_count === 1 ? 'review' : 'reviews'}
              </span>
            )}
          </p>
        </div>
      </header>

      <div className="profile-grid">
        <ProfileForm key={user.id} user={user} onSaved={refreshUser} />

        <div className="profile-side">
          <VerificationCard user={user} onSaved={refreshUser} />
          <PasswordForm />

          <div className="profile-card">
            <h2>Reviews about you</h2>
            {hasReviews ? (
              <ul className="reviews one-column">
                {received.reviews.slice(0, 6).map((review) => (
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
              <p className="hint">No reviews yet. They appear after you finish a job.</p>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}