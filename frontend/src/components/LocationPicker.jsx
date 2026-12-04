import '../lib/maplibreWorker.js'
import { useRef, useState } from 'react'
import { MapPin } from 'lucide-react'
import Map, { Marker, NavigationControl } from 'react-map-gl/maplibre'
import 'maplibre-gl/dist/maplibre-gl.css'
import { MAP_STYLE } from '../lib/mapStyle.js'
import SearchPill from './SearchPill.jsx'

const CHENNAI_VIEW = { longitude: 80.2707, latitude: 13.0827, zoom: 10.8 }
const round = (value) => Math.round(value * 1e6) / 1e6

export default function LocationPicker({ value, onChange }) {
  const mapRef = useRef(null)
  const [locating, setLocating] = useState(false)
  const [error, setError] = useState('')
  const [initialView] = useState(() =>
    value ? { longitude: value.lng, latitude: value.lat, zoom: 15 } : CHENNAI_VIEW,
  )

  function flyTo(lat, lng, zoom) {
    mapRef.current?.flyTo({ center: [lng, lat], zoom, duration: 900 })
  }

  function pick(lngLat) {
    onChange({ lat: round(lngLat.lat), lng: round(lngLat.lng) })
  }

  // Searching an area only moves the map. The person then clicks the exact spot.
  function handlePlace(place) {
    setError('')
    flyTo(place.lat, place.lng, 14)
  }

  function handleLocate() {
    if (!navigator.geolocation) {
      setError('Your browser cannot share its location.')
      return
    }
    setLocating(true)
    setError('')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        onChange({ lat: round(coords.latitude), lng: round(coords.longitude) })
        flyTo(coords.latitude, coords.longitude, 16)
        setLocating(false)
      },
      () => {
        setError('We could not get your location. Search an area and click the map instead.')
        setLocating(false)
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  return (
    <div className="picker">
      <SearchPill onPlace={handlePlace} onLocate={handleLocate} locating={locating} />
      {error && <p className="alert" role="alert">{error}</p>}

      <div className="picker-map">
        <Map
          ref={mapRef}
          initialViewState={initialView}
          mapStyle={MAP_STYLE}
          cooperativeGestures
          cursor="crosshair"
          onClick={(event) => pick(event.lngLat)}
          style={{ width: '100%', height: '100%' }}
        >
          <NavigationControl position="top-right" showCompass={false} />
          {value && (
            <Marker
              longitude={value.lng}
              latitude={value.lat}
              anchor="bottom"
              draggable
              onDragEnd={(event) => pick(event.lngLat)}
            >
              <div className="drop-pin">
                <MapPin size={42} strokeWidth={1.5} aria-hidden="true" />
              </div>
            </Marker>
          )}
        </Map>
      </div>

      <p className="hint">
        {value
          ? 'Pin placed. Drag it to fine-tune the spot.'
          : 'Search an area, then click the map where the job is.'}
      </p>
    </div>
  )
}