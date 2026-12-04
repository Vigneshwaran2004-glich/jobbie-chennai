import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage } from '../api/client.js'
import { fetchCategories, fetchJobs } from '../api/jobs.js'
import CategoryChips from '../components/CategoryChips.jsx'
import JobCard from '../components/JobCard.jsx'
import SearchPill from '../components/SearchPill.jsx'
import { useAuth } from '../context/useAuth.js'

const RADIUS_OPTIONS = [5, 10, 20, 30]
const noop = () => {}

export default function Explore() {
  const { user, loading: authLoading } = useAuth()

  const [categories, setCategories] = useState([])
  const [category, setCategory] = useState(null)
  // undefined = use the worker's saved area, null = show all of Chennai, object = a chosen place
  const [placeChoice, setPlaceChoice] = useState(undefined)
  const [radiusKm, setRadiusKm] = useState(10)
  const [result, setResult] = useState({ key: null, jobs: [], error: '' })
  const [locating, setLocating] = useState(false)
  const [locateError, setLocateError] = useState('')

  const savedPlace =
    user?.role === 'worker' && user.latitude != null && user.longitude != null
      ? { lat: user.latitude, lng: user.longitude, label: user.area || 'you' }
      : null
  const place = placeChoice === undefined ? savedPlace : placeChoice
  const usingSaved = placeChoice === undefined && savedPlace !== null
  const placeLat = place?.lat
  const placeLng = place?.lng

  const requestKey = [
    user?.id ?? 'guest',
    placeLat ?? 'all',
    placeLng ?? 'all',
    placeLat != null ? radiusKm : 'all',
    category ?? 'any',
  ].join('|')
  const loading = result.key !== requestKey
  const { jobs, error } = result

  useEffect(() => {
    fetchCategories()
      .then(setCategories)
      .catch(() => {})
  }, [])

  // Load jobs whenever the place, distance, category or login changes.
  useEffect(() => {
    if (authLoading) return undefined
    let ignore = false
    fetchJobs({
      lat: placeLat,
      lng: placeLng,
      radiusKm: placeLat != null ? radiusKm : undefined,
      category,
    })
      .then((data) => {
        if (!ignore) setResult({ key: requestKey, jobs: data, error: '' })
      })
      .catch((err) => {
        if (!ignore) setResult({ key: requestKey, jobs: [], error: errorMessage(err) })
      })
    return () => {
      ignore = true
    }
  }, [authLoading, requestKey, placeLat, placeLng, radiusKm, category])

  function handlePlace(next) {
    setPlaceChoice(next)
    setLocateError('')
  }

  function handleClear() {
    setPlaceChoice(null)
    setCategory(null)
  }

  function handleLocate() {
    if (!navigator.geolocation) {
      setLocateError('Your browser cannot share its location.')
      return
    }
    setLocating(true)
    setLocateError('')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        handlePlace({ lat: coords.latitude, lng: coords.longitude, label: 'you' })
        setLocating(false)
      },
      () => {
        setLocateError('We could not get your location. You can search an area instead.')
        setLocating(false)
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  const count = jobs.length
  const noun = count === 1 ? 'job' : 'jobs'
  const headline =
    loading && count === 0
      ? 'Finding jobs…'
      : place
        ? `${count} ${noun} near ${place.label}`
        : `${count} open ${noun} in Chennai`

  return (
    <section className="explore">
      <div className="explore-top">
        <SearchPill onPlace={handlePlace} onLocate={handleLocate} locating={locating} />
        <CategoryChips categories={categories} selected={category} onSelect={setCategory} />
      </div>

      {locateError && <p className="alert" role="alert">{locateError}</p>}

      <div className="explore-list">
        <div className="list-head">
          <h1>{headline}</h1>
          <p>
            {usingSaved ? (
              <>
                Showing jobs near your saved area, nearest first.{' '}
                <Link to="/profile">Change it in your profile</Link>.
              </>
            ) : place ? (
              'Nearest first. Open a job to see where it is on the map.'
            ) : (
              'Pick up a few hours of paid work, close to home.'
            )}
          </p>
        </div>

        {place && (
          <div className="list-controls">
            <label className="radius-select">
              <span>Within</span>
              <select value={radiusKm} onChange={(event) => setRadiusKm(Number(event.target.value))}>
                {RADIUS_OPTIONS.map((km) => (
                  <option key={km} value={km}>{km} km</option>
                ))}
              </select>
            </label>
            <button type="button" className="btn btn-outline btn-small" onClick={handleClear}>
              Show all of Chennai
            </button>
          </div>
        )}

        {!user && !authLoading && count > 0 && (
          <div className="login-nudge">
            <span>Anyone can browse jobs.</span>
            <span>
              <Link to="/login">Log in</Link> or <Link to="/register">sign up</Link> to apply.
            </span>
          </div>
        )}

        {!loading && error && <p className="alert" role="alert">{error}</p>}

        {!loading && !error && count === 0 && (
          <div className="empty">
            <h2>No jobs here yet</h2>
            <p>Try a wider distance or another category.</p>
            <button type="button" className="btn btn-ink btn-small" onClick={handleClear}>
              Show all of Chennai
            </button>
          </div>
        )}

        <div className={loading ? 'job-grid is-loading' : 'job-grid'}>
          {jobs.map((job) => (
            <JobCard key={job.id} job={job} onHover={noop} />
          ))}
        </div>
      </div>
    </section>
  )
}