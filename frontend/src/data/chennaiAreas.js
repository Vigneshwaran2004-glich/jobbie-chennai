export const CHENNAI_AREAS = [
  { name: 'Adyar', lat: 13.0012, lng: 80.2565 },
  { name: 'Alandur', lat: 13.003, lng: 80.206 },
  { name: 'Ambattur', lat: 13.1143, lng: 80.1548 },
  { name: 'Anna Nagar', lat: 13.085, lng: 80.2101 },
  { name: 'Ashok Nagar', lat: 13.0373, lng: 80.2123 },
  { name: 'Avadi', lat: 13.1067, lng: 80.097 },
  { name: 'Besant Nagar', lat: 13.0002, lng: 80.2668 },
  { name: 'Chennai Central', lat: 13.0827, lng: 80.2757 },
  { name: 'Chromepet', lat: 12.9516, lng: 80.1462 },
  { name: 'Egmore', lat: 13.0732, lng: 80.2609 },
  { name: 'Ekkattuthangal', lat: 13.017, lng: 80.204 },
  { name: 'Guindy', lat: 13.0067, lng: 80.2206 },
  { name: 'K.K. Nagar', lat: 13.0412, lng: 80.199 },
  { name: 'Kilpauk', lat: 13.0836, lng: 80.242 },
  { name: 'Kodambakkam', lat: 13.0521, lng: 80.2255 },
  { name: 'Koyambedu', lat: 13.0694, lng: 80.1948 },
  { name: 'Madipakkam', lat: 12.9624, lng: 80.1981 },
  { name: 'Marina Beach', lat: 13.05, lng: 80.2824 },
  { name: 'Medavakkam', lat: 12.9171, lng: 80.192 },
  { name: 'Mogappair', lat: 13.0868, lng: 80.1743 },
  { name: 'Mylapore', lat: 13.0368, lng: 80.2676 },
  { name: 'Navalur', lat: 12.8453, lng: 80.2265 },
  { name: 'Nungambakkam', lat: 13.0569, lng: 80.2425 },
  { name: 'Pallavaram', lat: 12.9675, lng: 80.1491 },
  { name: 'Pallikaranai', lat: 12.9367, lng: 80.2112 },
  { name: 'Perambur', lat: 13.1143, lng: 80.2329 },
  { name: 'Perungudi', lat: 12.9653, lng: 80.2461 },
  { name: 'Porur', lat: 13.0382, lng: 80.1565 },
  { name: 'Purasawalkam', lat: 13.0897, lng: 80.2596 },
  { name: 'Royapettah', lat: 13.0526, lng: 80.2637 },
  { name: 'Saidapet', lat: 13.0213, lng: 80.2231 },
  { name: 'Sholinganallur', lat: 12.901, lng: 80.2279 },
  { name: 'T. Nagar', lat: 13.0418, lng: 80.2341 },
  { name: 'Tambaram', lat: 12.9249, lng: 80.1 },
  { name: 'Thiruvanmiyur', lat: 12.983, lng: 80.2594 },
  { name: 'Thoraipakkam', lat: 12.9379, lng: 80.2365 },
  { name: 'Triplicane', lat: 13.0569, lng: 80.2766 },
  { name: 'Vadapalani', lat: 13.05, lng: 80.2121 },
  { name: 'Velachery', lat: 12.9815, lng: 80.218 },
  { name: 'Virugambakkam', lat: 13.0551, lng: 80.1939 },
  { name: 'Washermanpet', lat: 13.1145, lng: 80.2875 },
]

const simplify = (text) => text.toLowerCase().replace(/[^a-z0-9]/g, '')

export function searchAreas(query, limit = 6) {
  const q = simplify(query)
  if (!q) return []
  const starts = []
  const contains = []
  for (const area of CHENNAI_AREAS) {
    const name = simplify(area.name)
    if (name.startsWith(q)) starts.push(area)
    else if (name.includes(q)) contains.push(area)
  }
  return [...starts, ...contains].slice(0, limit)
}