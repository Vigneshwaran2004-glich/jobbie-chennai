import { useRef, useState } from 'react'
import { LayoutGrid, X } from 'lucide-react'

export default function PhotoGallery({ photos, title }) {
  const dialogRef = useRef(null)
  const [failed, setFailed] = useState({})
  const shown = photos.filter((src) => !failed[src])

  function markFailed(src) {
    setFailed((current) => ({ ...current, [src]: true }))
  }

  if (shown.length === 0) {
    return <div className="gallery gallery-empty" role="img" aria-label="No photos yet" />
  }

  return (
    <div className={`gallery gallery-${Math.min(shown.length, 3)}`}>
      {shown.slice(0, 3).map((src, index) => (
        <button
          key={src}
          type="button"
          className="gallery-item"
          onClick={() => dialogRef.current?.showModal()}
          aria-label={`Open photo ${index + 1} of ${title}`}
        >
          <img src={src} alt="" onError={() => markFailed(src)} />
        </button>
      ))}

      <button type="button" className="gallery-all" onClick={() => dialogRef.current?.showModal()}>
        <LayoutGrid size={16} aria-hidden="true" /> Show all photos
      </button>

      <dialog
        ref={dialogRef}
        className="lightbox"
        aria-label={`Photos of ${title}`}
        onClick={(event) => {
          if (event.target === dialogRef.current) dialogRef.current.close()
        }}
      >
        <button type="button" className="lightbox-close" onClick={() => dialogRef.current?.close()}>
          <X size={20} aria-hidden="true" />
          <span className="sr-only">Close photos</span>
        </button>
        <div className="lightbox-scroll">
          {shown.map((src) => (
            <img key={src} src={src} alt="" />
          ))}
        </div>
      </dialog>
    </div>
  )
}