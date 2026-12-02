// A circle drawn on the map, as a GeoJSON polygon (radius in kilometres).
export function circleFeature(lat, lng, radiusKm, points = 64) {
  const latRad = (lat * Math.PI) / 180
  const ring = []
  for (let i = 0; i <= points; i += 1) {
    const angle = (i / points) * 2 * Math.PI
    const dLat = (radiusKm / 111.32) * Math.sin(angle)
    const dLng = (radiusKm / (111.32 * Math.cos(latRad))) * Math.cos(angle)
    ring.push([lng + dLng, lat + dLat])
  }
  return { type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring] }, properties: {} }
}