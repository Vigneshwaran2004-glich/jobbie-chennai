// Free driving directions from OSRM's public demo server.
// Its rules: reasonable non-commercial use, at most 1 request per second.
// We call it only when someone clicks "Show route", wait between calls, and remember answers.
const cache = new Map()
let lastRequestAt = 0

export async function fetchRoute(from, to) {
  const key = [from.lat.toFixed(4), from.lng.toFixed(4), to.lat.toFixed(4), to.lng.toFixed(4)].join('|')
  if (cache.has(key)) return cache.get(key)

  const wait = 1100 - (Date.now() - lastRequestAt)
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait))
  lastRequestAt = Date.now()

  const url =
    `https://router.project-osrm.org/route/v1/driving/` +
    `${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`

  const response = await fetch(url)
  if (!response.ok) throw new Error('Directions are unavailable right now.')
  const data = await response.json()

  const route = data.routes?.[0]
  if (!route) throw new Error('No route was found between these places.')

  const result = {
    geometry: route.geometry,
    minutes: Math.max(1, Math.round(route.duration / 60)),
    km: Math.round(route.distance / 100) / 10,
  }
  cache.set(key, result)
  return result
}

// The rectangle that contains a whole route, so the map can zoom to fit it.
export function boundsOf(coordinates) {
  let minLng = Infinity
  let minLat = Infinity
  let maxLng = -Infinity
  let maxLat = -Infinity
  for (const [lng, lat] of coordinates) {
    if (lng < minLng) minLng = lng
    if (lat < minLat) minLat = lat
    if (lng > maxLng) maxLng = lng
    if (lat > maxLat) maxLat = lat
  }
  return [[minLng, minLat], [maxLng, maxLat]]
}