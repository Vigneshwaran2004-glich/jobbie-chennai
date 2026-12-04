import { useEffect, useState } from 'react'
import { fetchCategories } from '../api/jobs.js'
import { fieldErrors } from '../lib/apiErrors.js'
import LocationPicker from './LocationPicker.jsx'
import PhotoPicker from './PhotoPicker.jsx'

const todayIso = () => new Date().toLocaleDateString('en-CA')

function FieldError({ text }) {
  return text ? <p className="field-error" role="alert">{text}</p> : null
}

export default function JobForm({
  user,
  initial,
  initialPoint = null,
  lockCore = false,
  withPhotos = false,
  submitLabel,
  busyLabel,
  onSubmit,
}) {
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState(initial)
  const [point, setPoint] = useState(initialPoint)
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
      await onSubmit({
        payload: {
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
        },
        photos,
      })
    } catch (err) {
      setErrors(fieldErrors(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="post-grid" onSubmit={handleSubmit}>
      <div className="post-fields">
        {lockCore && (
          <p className="notice">
            A worker has already been accepted, so the pay, time and place are locked. You can still
            change the title, the description and the number of workers.
          </p>
        )}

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
              disabled={lockCore}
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
            <input
              id="date"
              className="input"
              type="date"
              min={todayIso()}
              value={form.date}
              onChange={update('date')}
              disabled={lockCore}
              required
            />
            <FieldError text={errors.date} />
          </div>
          <div className="field">
            <label htmlFor="start">Starts</label>
            <input id="start" className="input" type="time" value={form.start_time} onChange={update('start_time')} disabled={lockCore} required />
            <FieldError text={errors.start_time} />
          </div>
          <div className="field">
            <label htmlFor="end">Ends</label>
            <input id="end" className="input" type="time" value={form.end_time} onChange={update('end_time')} disabled={lockCore} required />
            <FieldError text={errors.end_time} />
          </div>
        </div>

        {withPhotos && (
          <div className="field">
            <p className="field-label">Photos (optional)</p>
            <PhotoPicker files={photos} onChange={setPhotos} />
          </div>
        )}
      </div>

      <div className="post-location">
        <h2>Where is the job?</h2>
        {lockCore ? (
          <p className="hint">The place is locked because a worker has been accepted.</p>
        ) : (
          <LocationPicker value={point} onChange={setPoint} />
        )}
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
            disabled={lockCore}
            required
          />
          <p className="hint">Only you and the worker you accept can see this.</p>
          <FieldError text={errors.address_text} />
        </div>
      </div>

      <div className="post-submit">
        {errors.general && <p className="alert" role="alert">{errors.general}</p>}
        <button type="submit" className="btn btn-marigold" disabled={busy || !user.is_verified}>
          {busy ? busyLabel : submitLabel}
        </button>
      </div>
    </form>
  )
}