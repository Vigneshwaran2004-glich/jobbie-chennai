import { useRef, useState } from 'react'
import { ImagePlus, X } from 'lucide-react'
import { errorMessage } from '../api/client.js'
import { deleteJobPhoto, uploadJobPhoto } from '../api/jobs.js'

const MAX = 5
const MAX_BYTES = 8 * 1024 * 1024

export default function JobPhotosEditor({ job, onChanged }) {
  const inputRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const photos = job.photos ?? []
  const editable = job.status === 'open' || job.status === 'filled'

  if (!editable && photos.length === 0) return null

  async function handleFiles(event) {
    const picked = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (picked.length === 0) return

    setBusy(true)
    setError('')
    let room = MAX - photos.length
    try {
      for (const file of picked) {
        if (room <= 0) {
          setError(`A job can have at most ${MAX} photos.`)
          break
        }
        if (!file.type.startsWith('image/')) {
          setError(`${file.name} is not an image.`)
          continue
        }
        if (file.size > MAX_BYTES) {
          setError(`${file.name} is larger than 8 MB.`)
          continue
        }
        await uploadJobPhoto(job.id, file)
        room -= 1
      }
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
      onChanged()
    }
  }

  async function handleRemove(photo) {
    if (!window.confirm('Remove this photo?')) return
    setBusy(true)
    setError('')
    try {
      await deleteJobPhoto(job.id, photo.id)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
      onChanged()
    }
  }

  return (
    <div>
      <h2 className="section-title">Photos ({photos.length} of {MAX})</h2>

      <div className="photo-grid">
        {photos.map((photo, index) => (
          <div key={photo.id} className="photo-tile">
            <img src={photo.url} alt={`Photo ${index + 1} of this job`} />
            {editable && (
              <button
                type="button"
                className="photo-remove"
                disabled={busy}
                onClick={() => handleRemove(photo)}
                aria-label={`Remove photo ${index + 1}`}
              >
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>
        ))}

        {editable && photos.length < MAX && (
          <button type="button" className="photo-add" disabled={busy} onClick={() => inputRef.current?.click()}>
            <ImagePlus size={24} aria-hidden="true" />
            <span>{busy ? 'Uploading…' : 'Add photos'}</span>
          </button>
        )}
      </div>

      <input ref={inputRef} type="file" accept="image/*" multiple hidden onChange={handleFiles} />

      {error && <p className="alert" role="alert">{error}</p>}
      {editable && (
        <p className="hint">
          Photos are visible to everyone. Avoid house numbers, street signs and people&rsquo;s faces.
          Location data in photos is removed automatically.
        </p>
      )}
    </div>
  )
}