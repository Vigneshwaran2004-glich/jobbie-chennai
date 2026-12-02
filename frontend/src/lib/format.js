export function formatPay(amount) {
  return `₹${Number(amount).toLocaleString('en-IN')}`
}

export function formatDate(isoDate) {
  const date = new Date(`${isoDate}T00:00:00`)
  return date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
}

export function formatTime(time) {
  const [hours, minutes] = time.split(':').map(Number)
  const suffix = hours >= 12 ? 'pm' : 'am'
  const hour = hours % 12 === 0 ? 12 : hours % 12
  return minutes === 0 ? `${hour} ${suffix}` : `${hour}:${String(minutes).padStart(2, '0')} ${suffix}`
}

export function formatTimeRange(start, end) {
  return `${formatTime(start)} – ${formatTime(end)}`
}

const toIso = (date) => date.toLocaleDateString('en-CA')

export function dayLabel(isoDate) {
  const today = new Date()
  const tomorrow = new Date()
  tomorrow.setDate(today.getDate() + 1)
  if (isoDate === toIso(today)) return 'Today'
  if (isoDate === toIso(tomorrow)) return 'Tomorrow'
  return formatDate(isoDate)
}