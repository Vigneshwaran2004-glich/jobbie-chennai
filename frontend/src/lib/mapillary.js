import { haversineKm } from './geo.js'

// Finds the street-level photo closest to a spot, or null if there is none nearby.
export async function findNearestImage(lat, lng, token) {
  for (const delta of [0.0005, 0.0015]) {
    const bbox = [lng - delta, lat - delta, lng + delta, lat + delta].join(',')
    const url =
      `https://graph.mapillary.com/images?fields=id,computed_geometry&limit=30` +
      `&bbox=${bbox}&access_token=${encodeURIComponent(token)}`

    const response = await fetch(url)
    if (!response.ok) throw new Error('Mapillary request failed')
    const { data } = await response.json()

    let best = null
    let bestKm = Infinity
    for (const image of data ?? []) {
      const [imageLng, imageLat] = image.computed_geometry?.coordinates ?? []
      if (imageLat == null) continue
      const km = haversineKm(lat, lng, imageLat, imageLng)
      if (km < bestKm) {
        best = image.id
        bestKm = km
      }
    }
    if (best) return best
  }
  return null
}