import { CHENNAI_AREAS } from '../data/chennaiAreas.js'
import { haversineKm } from './geo.js'

// The name of the closest known Chennai area, e.g. "Velachery".
export function nearestArea(lat, lng, maxKm = 12) {
  let best = null
  let bestKm = Infinity
  for (const area of CHENNAI_AREAS) {
    const km = haversineKm(lat, lng, area.lat, area.lng)
    if (km < bestKm) {
      best = area
      bestKm = km
    }
  }
  return best && bestKm <= maxKm ? best.name : null
}