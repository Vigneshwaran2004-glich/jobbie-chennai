import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { createJob, fetchCategories, uploadJobPhoto } from '../api/jobs.js'
import LocationPicker from '../components/LocationPicker.jsx'
import PhotoPicker from '../components/PhotoPicker.jsx'
import { useAuth } from '../context/useAuth.js'
import { fieldErrors } from '../lib/apiErrors.js'

const todayIso = () => new Date().toLocaleDateString('en-CA')

function tomorrowIso() {
  const day = new Date()
  day.setDate(day.getDate() + 1)
  return day.toLocaleDateString('en-CA')
}

function FieldError({ text }) {
  return text ? <p className="field-error" role="alert">{text}</p> : null
}

export default function PostJob() {
  const { user, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState({
    category: '',
    title: '',
    description: '',
    pay_amount: '',
    date: tomorrowIso(),
    start_time: '09:00',
    end_time: '12:00',
    workers_needed: 1,
    address_text: '',
  })
  const [point, setPoint] = useState(null)
  const [photos, setPhotos] = useState([])
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    fetchCategories()
      .then(setCategories)
      .catch(() => {})
  }, [])

  function update(field) {
    return (event) => setForm((current) => ({ ...current, [field]: event.target.value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!point) {
      setErrors({ location: 'Click the map to place the location of the job.' })
      return
    }
    setBusy(true)
    setErrors({})
    try {
      const job = await createJob({
        category: Number(form.category),
        title: form.title.trim(),
        description: form.description.trim(),
        pay_amount: Number(form.pay_amount),
        date: form.date,
        start_time: form.start_time,
        end_time: form.end_time,
        workers_needed: Number(form.workers_needed),
        address_text: form.address_text.trim(),
        latitude: point.lat,
        longitude: point.lng,
      })

      // The job exists now, so its photos can be uploaded one by one.
      let photoFailures = 0
      for (const file of photos) {
        try {
          await uploadJobPhoto(job.id, file)
        } catch {
          photoFailures += 1
        }
      }

      navigate('/my-jobs', { state: { created: job.title, photoFailures } })
    } catch (err) {
      setErrors(fieldErrors(err))
    } finally {
      setBusy(false)
    }
  }

  if (authLoading) return null

  if (!user) {
    return (
      <section className="coming-soon">
        <h1>Log in to post a job</h1>
        <p>Only verified hosts can post jobs.</p>
        <Link to="/login" className="btn btn-ink">Log in</Link>
      </section>
    )
  }

  if (user.role !== 'provider') {
    return (
      <section className="coming-soon">
        <h1>Only hosts can post jobs</h1>
        <p>Your account is a worker account. Browse jobs and apply instead.</p>
        <Link to="/" className="btn btn-ink">Find work</Link>
      </section>
    )
  }

  return (
    <section className="post">
      <header className="post-head">
        <h1>Post a job</h1>
        <p className="lead">
          Describe the work, set a fixed pay, and drop a pin. Workers see only the approximate
          area until you accept them.
        </p>
      </header>

      {!user.is_verified && (
        <p className="notice">
          Your profile has to be verified by the Jobbie team before you can post. You can prepare
          the form now.
        </p>
      )}

      <form className="post-grid" onSubmit={handleSubmit}>
        <div className="post-fields">
          <div className="field">
            <label htmlFor="category">Category</label>
            <select id="category" className="input" value={form.category} onChange={update('category')} required>
              <option value="">Choose a category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
            <FieldError text={errors.category} />
          </div>

          <div className="field">
            <label htmlFor="title">Title</label>
            <input
              id="title"
              className="input"
              value={form.title}
              onChange={update('title')}
              maxLength={100}
              placeholder="For example, Fix a leaking kitchen tap"
              required
            />
            <FieldError text={errors.title} />
          </div>

          <div className="field">
            <label htmlFor="description">What needs to be done?</label>
            <textarea
              id="description"
              className="input"
              value={form.description}
              onChange={update('description')}
              placeholder="Describe the work, the tools provided, and anything the worker should know."
              required
            />
            <FieldError text={errors.description} />
          </div>

          <div className="post-row">
            <div className="field">
              <label htmlFor="pay">Fixed pay (₹)</label>
              <input
                id="pay"
                className="input"
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                value={form.pay_amount}
                onChange={update('pay_amount')}
                required
              />
              <FieldError text={errors.pay_amount} />
            </div>
            <div className="field">
              <label htmlFor="workers">Workers needed</label>
              <input
                id="workers"
                className="input"
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                value={form.workers_needed}
                onChange={update('workers_needed')}
                required
              />
              <FieldError text={errors.workers_needed} />
            </div>
          </div>

          <div className="post-row">
            <div className="field">
              <label htmlFor="date">Date</label>
              <input id="date" className="input" type="date" min={todayIso()} value={form.date} onChange={update('date')} required />
              <FieldError text={errors.date} />
            </div>
            <div className="field">
              <label htmlFor="start">Starts</label>
              <input id="start" className="input" type="time" value={form.start_time} onChange={update('start_time')} required />
              <FieldError text={errors.start_time} />
            </div>
            <div className="field">
              <label htmlFor="end">Ends</label>
              <input id="end" className="input" type="time" value={form.end_time} onChange={update('end_time')} required />
              <FieldError text={errors.end_time} />
            </div>
          </div>

          <div className="field">
            <p className="field-label">Photos (optional)</p>
            <PhotoPicker files={photos} onChange={setPhotos} />
          </div>
        </div>

        <div className="post-location">
          <h2>Where is the job?</h2>
          <LocationPicker value={point} onChange={setPoint} />
          <FieldError text={errors.location || errors.latitude || errors.longitude} />

          <div className="field">
            <label htmlFor="address">Address (private)</label>
            <input
              id="address"
              className="input"
              value={form.address_text}
              onChange={update('address_text')}
              maxLength={255}
              placeholder="House or shop number, street, area"
              required
            />
            <p className="hint">Only you and the worker you accept can see this.</p>
            <FieldError text={errors.address_text} />
          </div>
        </div>

        <div className="post-submit">
          {errors.general && <p className="alert" role="alert">{errors.general}</p>}
          <button type="submit" className="btn btn-marigold" disabled={busy || !user.is_verified}>
            {busy ? (photos.length > 0 ? 'Posting and uploading photos…' : 'Posting…') : 'Post job'}
          </button>
        </div>
      </form>
    </section>
  )
}