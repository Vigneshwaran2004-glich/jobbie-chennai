import { useState } from 'react'
import { Link } from 'react-router-dom'
import { jobPhoto } from '../lib/categoryLook.js'
import { dayLabel, formatPay, formatTimeRange } from '../lib/format.js'

export default function JobCard({ job, selected, highlighted, onHover, anchor = true }) {
  const [photoFailed, setPhotoFailed] = useState(false)
  const photo = jobPhoto(job)
  const className = ['job-card', selected && 'is-selected', highlighted && 'is-hover']
    .filter(Boolean)
    .join(' ')

  return (
    <Link
      id={anchor ? `job-${job.id}` : undefined}
      to={`/jobs/${job.id}`}
      className={className}
      onMouseEnter={() => onHover(job.id)}
      onMouseLeave={() => onHover(null)}
    >
      <div className="job-photo">
        {photo && !photoFailed && (
          <img src={photo} alt="" loading="lazy" onError={() => setPhotoFailed(true)} />
        )}
        <span className="job-day">{dayLabel(job.date)}</span>
      </div>

      <div className="job-info">
        <h3>{job.title}</h3>
        <p className="job-meta">
          {job.category_name}
          {job.distance_km != null && ` · ${job.distance_km} km`}
        </p>
        <p className="job-meta">{formatTimeRange(job.start_time, job.end_time)}</p>
        <p className="job-pay">
          <strong>{formatPay(job.pay_amount)}</strong> for the job
        </p>
      </div>
    </Link>
  )
}