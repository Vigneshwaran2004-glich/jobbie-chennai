const EARTH_RADIUS_KM = 6371

export function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (degrees) => (degrees * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a))
}

// How far is it from the map's center to its corner? That is our search radius.
export function radiusFromBounds(bounds) {
  const center = bounds.getCenter()
  const corner = bounds.getNorthEast()
  const km = haversineKm(center.lat, center.lng, corner.lat, corner.lng)
  return Math.min(Math.max(Math.round(km * 10) / 10, 1), 40)
}

// Free place search for anything not in our Chennai list.
// OpenStreetMap's Nominatim allows 1 request per second and no search-as-you-type,
// so we only call it when the person presses Enter, we wait between calls,
// and we remember answers.
const cache = new Map()
let lastRequestAt = 0

export async function geocodePlace(query) {
  const key = query.trim().toLowerCase()
  if (cache.has(key)) return cache.get(key)

  const wait = 1100 - (Date.now() - lastRequestAt)
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait))
  lastRequestAt = Date.now()

  const url = new URL('https://nominatim.openstreetmap.org/search')
  url.search = new URLSearchParams({
    q: query.trim(),
    format: 'jsonv2',
    limit: '1',
    countrycodes: 'in',
    viewbox: '79.95,13.3,80.45,12.75',
    bounded: '0',
  }).toString()

  const response = await fetch(url)
  if (!response.ok) throw new Error('Place search is unavailable right now.')
  const results = await response.json()

  const place = results[0]
    ? { lat: Number(results[0].lat), lng: Number(results[0].lon), label: query.trim() }
    : null
  cache.set(key, place)
  return place
}