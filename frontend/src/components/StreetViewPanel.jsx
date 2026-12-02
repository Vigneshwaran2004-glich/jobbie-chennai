import { useEffect, useRef, useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { Viewer } from 'mapillary-js'
import 'mapillary-js/dist/mapillary.css'
import { findNearestImage } from '../lib/mapillary.js'

const TOKEN = import.meta.env.VITE_MAPILLARY_TOKEN

const MESSAGES = {
  'no-token': 'In-page street view is not switched on yet.',
  none: 'There are no street-level photos at this spot yet.',
  error: 'Street view could not be loaded right now.',
}

export default function StreetViewPanel({ lat, lng, fallbackUrl }) {
  const containerRef = useRef(null)
  const [status, setStatus] = useState(TOKEN ? 'loading' : 'no-token')

  useEffect(() => {
    if (!TOKEN) return undefined
    let viewer = null
    let cancelled = false

    findNearestImage(lat, lng, TOKEN)
      .then((imageId) => {
        if (cancelled) return
        if (!imageId) {
          setStatus('none')
          return
        }
        viewer = new Viewer({
          accessToken: TOKEN,
          container: containerRef.current,
          imageId,
        })
        setStatus('ready')
      })
      .catch(() => {
        if (!cancelled) setStatus('error')
      })

    return () => {
      cancelled = true
      viewer?.remove()
    }
  }, [lat, lng])

  return (
    <div className="street-panel">
      <div className="street-frame">
        <div ref={containerRef} className="street-view" />
        {status !== 'ready' && (
          <div className="street-message">
            <p>{status === 'loading' ? 'Looking for street-level photos…' : MESSAGES[status]}</p>
            {status !== 'loading' && (
              <a className="btn btn-outline btn-small" href={fallbackUrl} target="_blank" rel="noopener noreferrer">
                Open in Google Street View <ExternalLink size={14} aria-hidden="true" />
              </a>
            )}
          </div>
        )}
      </div>
      <p className="street-credit">
        Street-level images from{' '}
        <a href="https://www.mapillary.com" target="_blank" rel="noopener noreferrer">Mapillary</a>, CC BY-SA.
      </p>
    </div>
  )
}