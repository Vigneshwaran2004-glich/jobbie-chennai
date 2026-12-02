import '../lib/maplibreWorker.js'
import { useMemo, useRef, useState } from 'react'
import { Briefcase, Car, ExternalLink, Eye, Navigation, X } from 'lucide-react'
import Map, { Layer, Marker, NavigationControl, Source } from 'react-map-gl/maplibre'
import 'maplibre-gl/dist/maplibre-gl.css'
import { circleFeature } from '../lib/circle.js'
import { MAP_STYLE } from '../lib/mapStyle.js'
import { nearestArea } from '../lib/places.js'
import { boundsOf, fetchRoute } from '../lib/routing.js'
import StreetViewPanel from './StreetViewPanel.jsx'

const APPROX_RADIUS_KM = 0.9

export default function LocationMap({ job }) {
  const mapRef = useRef(null)
  const exact = !job.location_is_approximate
  const area = nearestArea(job.latitude, job.longitude)
  const circle = useMemo(
    () => circleFeature(job.latitude, job.longitude, APPROX_RADIUS_KM),
    [job.latitude, job.longitude],
  )

  const [route, setRoute] = useState(null)
  const [userPos, setUserPos] = useState(null)
  const [routing, setRouting] = useState(false)
  const [routeError, setRouteError] = useState('')
  const [showStreet, setShowStreet] = useState(false)

  const spot = `${job.latitude}%2C${job.longitude}`
  const googleStreetView = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${spot}`
  const googleDirections = `https://www.google.com/maps/dir/?api=1&destination=${spot}`

  function showRoute() {
    if (!navigator.geolocation) {
      setRouteError('Your browser cannot share its location.')
      return
    }
    setRouting(true)
    setRouteError('')
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const from = { lat: coords.latitude, lng: coords.longitude }
        try {
          const result = await fetchRoute(from, { lat: job.latitude, lng: job.longitude })
          setUserPos(from)
          setRoute(result)
          mapRef.current?.fitBounds(boundsOf(result.geometry.coordinates), {
            padding: 70,
            duration: 900,
          })
        } catch (err) {
          setRouteError(err.message)
        } finally {
          setRouting(false)
        }
      },
      () => {
        setRouteError('We could not get your location. Allow location access and try again.')
        setRouting(false)
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  function clearRoute() {
    setRoute(null)
    setUserPos(null)
    mapRef.current?.flyTo({ center: [job.longitude, job.latitude], zoom: 15, duration: 800 })
  }

  return (
    <section className="detail-section" aria-labelledby="where-title">
      <h2 id="where-title">Where you&rsquo;ll be</h2>
      <p className="where-sub">
        {exact && job.address_text ? job.address_text : area ? `Near ${area}, Chennai` : 'Chennai'}
      </p>

      <div className="location-map">
        <Map
          ref={mapRef}
          initialViewState={{
            longitude: job.longitude,
            latitude: job.latitude,
            zoom: exact ? 15 : 13.4,
          }}
          mapStyle={MAP_STYLE}
          cooperativeGestures
          style={{ width: '100%', height: '100%' }}
        >
          <NavigationControl position="top-right" showCompass={false} />

          {exact ? (
            <>
              {route && (
                <Source
                  id="route"
                  type="geojson"
                  data={{ type: 'Feature', geometry: route.geometry, properties: {} }}
                >
                  <Layer
                    id="route-line"
                    type="line"
                    layout={{ 'line-cap': 'round', 'line-join': 'round' }}
                    paint={{ 'line-color': '#1F2024', 'line-width': 4, 'line-dasharray': [0.1, 2] }}
                  />
                </Source>
              )}
              {userPos && (
                <Marker longitude={userPos.lng} latitude={userPos.lat} anchor="center">
                  <div className="you-dot" />
                </Marker>
              )}
              <Marker longitude={job.longitude} latitude={job.latitude} anchor="center">
                <div className="place-pin">
                  <Briefcase size={22} aria-hidden="true" />
                </div>
              </Marker>
            </>
          ) : (
            <Source id="approx-area" type="geojson" data={circle}>
              <Layer
                id="approx-fill"
                type="fill"
                paint={{ 'fill-color': '#1F2024', 'fill-opacity': 0.12 }}
              />
              <Layer
                id="approx-line"
                type="line"
                paint={{ 'line-color': '#1F2024', 'line-width': 2, 'line-opacity': 0.6 }}
              />
            </Source>
          )}
        </Map>

        {route && (
          <div className="route-chip">
            <Car size={18} aria-hidden="true" />
            <strong>{route.minutes} min</strong>
            <span>{route.km} km</span>
          </div>
        )}
      </div>

      {exact ? (
        <>
          <div className="location-actions">
            <button
              type="button"
              className="btn btn-outline btn-small"
              onClick={route ? clearRoute : showRoute}
              disabled={routing}
            >
              {route ? <X size={16} aria-hidden="true" /> : <Navigation size={16} aria-hidden="true" />}
              {routing ? 'Finding route…' : route ? 'Clear route' : 'Show route'}
            </button>
            <button
              type="button"
              className="btn btn-outline btn-small"
              onClick={() => setShowStreet((open) => !open)}
              aria-expanded={showStreet}
            >
              <Eye size={16} aria-hidden="true" /> {showStreet ? 'Hide street view' : 'Street view'}
            </button>
            <a className="plain-link" href={googleDirections} target="_blank" rel="noopener noreferrer">
              Open in Google Maps <ExternalLink size={14} aria-hidden="true" />
            </a>
          </div>

          {routeError && <p className="alert" role="alert">{routeError}</p>}

          <p className="location-note">
            {route
              ? 'Drive time by car from where you are now. Routes by OSRM, map data © OpenStreetMap contributors.'
              : 'Show route asks your browser for your location. It is sent only to the free OSRM routing service and is not stored by Jobbie.'}
          </p>

          {showStreet && (
            <StreetViewPanel lat={job.latitude} lng={job.longitude} fallbackUrl={googleStreetView} />
          )}
        </>
      ) : (
        <p className="location-note">The exact location is shared once the host accepts you.</p>
      )}
    </section>
  )
}