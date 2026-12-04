import { useEffect, useMemo, useRef, useState } from 'react'
import { ImagePlus, X } from 'lucide-react'

const MAX_BYTES = 8 * 1024 * 1024

export default function PhotoPicker({ files, onChange, max = 5 }) {
  const inputRef = useRef(null)
  const [error, setError] = useState('')
  const previews = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files])

  // Free the browser memory used by the previews when they change or the page closes.
  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews])

  function handleChange(event) {
    const picked = Array.from(event.target.files ?? [])
    event.target.value = ''
    const next = [...files]
    setError('')

    for (const file of picked) {
      if (!file.type.startsWith('image/')) {
        setError(`${file.name} is not an image.`)
        continue
      }
      if (file.size > MAX_BYTES) {
        setError(`${file.name} is larger than 8 MB.`)
        continue
      }
      if (next.length >= max) {
        setError(`You can add up to ${max} photos.`)
        break
      }
      next.push(file)
    }
    onChange(next)
  }

  function remove(index) {
    onChange(files.filter((_, position) => position !== index))
  }

  return (
    <div className="photo-picker">
      <div className="photo-grid">
        {previews.map((src, index) => (
          <div key={src} className="photo-tile">
            <img src={src} alt={`Photo ${index + 1} to upload`} />
            <button type="button" className="photo-remove" onClick={() => remove(index)} aria-label={`Remove photo ${index + 1}`}>
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        ))}

        {files.length < max && (
          <button type="button" className="photo-add" onClick={() => inputRef.current?.click()}>
            <ImagePlus size={24} aria-hidden="true" />
            <span>Add photos</span>
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={handleChange}
      />

      {error && <p className="field-error" role="alert">{error}</p>}
      <p className="hint">
        Up to {max} photos. They are visible to everyone, so avoid house numbers, street signs and
        people&rsquo;s faces. Location data in photos is removed automatically.
      </p>
    </div>
  )
}