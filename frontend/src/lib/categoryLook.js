import { Briefcase, CakeSlice, HandHelping, Leaf, Wrench, Zap } from 'lucide-react'

const LOOKS = {
  Plumber: { Icon: Wrench, photo: 'plumber' },
  Electrician: { Icon: Zap, photo: 'electrician' },
  'Lawn mowing': { Icon: Leaf, photo: 'lawn' },
  Helper: { Icon: HandHelping, photo: 'helper' },
  'Bakery supplier': { Icon: CakeSlice, photo: 'bakery' },
}

const FALLBACK = { Icon: Briefcase, photo: null }
const PHOTOS_PER_CATEGORY = 3

export function categoryLook(name) {
  return LOOKS[name] ?? FALLBACK
}

// One photo for the card, chosen by the job's id so the list has variety.
export function jobPhoto(job) {
  const { photo } = categoryLook(job.category_name)
  if (!photo) return null
  return `/photos/${photo}-${(job.id % PHOTOS_PER_CATEGORY) + 1}.jpg`
}

// All the category's photos for the gallery, starting from a different one per job.
export function jobPhotos(job) {
  const { photo } = categoryLook(job.category_name)
  if (!photo) return []
  const start = job.id % PHOTOS_PER_CATEGORY
  return Array.from(
    { length: PHOTOS_PER_CATEGORY },
    (_, i) => `/photos/${photo}-${((start + i) % PHOTOS_PER_CATEGORY) + 1}.jpg`,
  )
}