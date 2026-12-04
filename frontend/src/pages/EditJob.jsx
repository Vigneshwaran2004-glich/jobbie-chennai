import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { errorMessage } from '../api/client.js'
import { fetchJob, updateJob } from '../api/jobs.js'
import JobForm from '../components/JobForm.jsx'
import { useAuth } from '../context/useAuth.js'

export default function EditJob() {
  const { id } = useParams()
  const { user, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const [state, setState] = useState({ key: null, job: null, error: '' })

  const isProvider = user?.role === 'provider'
  const key = `${id}|${user?.id ?? 'guest'}`
  const loading = isProvider && state.key !== key

  useEffect(() => {
    if (!isProvider) return undefined
    let ignore = false
    fetchJob(id)
      .then((job) => {
        if (!ignore) setState({ key, job, error: '' })
      })
      .catch((err) => {
        if (!ignore) setState({ key, job: null, error: errorMessage(err) })
      })
    return () => {
      ignore = true
    }
  }, [isProvider, id, key])

  async function handleSubmit({ payload }) {
    await updateJob(id, payload)
    navigate(`/my-jobs/${id}`)
  }

  if (authLoading) return null

  if (!user) {
    return (
      <section className="coming-soon">
        <h1>Log in to edit a job</h1>
        <Link to="/login" className="btn btn-ink">Log in</Link>
      </section>
    )
  }

  if (!isProvider) {
    return (
      <section className="coming-soon">
        <h1>This page is for hosts</h1>
        <Link to="/" className="btn btn-ink">Find work</Link>
      </section>
    )
  }

  if (state.error) {
    return (
      <section className="coming-soon">
        <h1>{state.error}</h1>
        <Link to="/my-jobs" className="btn btn-ink">Back to my jobs</Link>
      </section>
    )
  }

  const { job } = state
  if (loading || !job) return <p className="detail-status">Loading job…</p>

  if (job.provider !== user.id || job.status !== 'open') {
    return (
      <section className="coming-soon">
        <h1>{job.provider !== user.id ? 'This is not your job' : 'Only open jobs can be edited'}</h1>
        <Link to={`/my-jobs/${job.id}`} className="btn btn-ink">Back to the job</Link>
      </section>
    )
  }

  const initial = {
    category: String(job.category),
    title: job.title,
    description: job.description,
    pay_amount: String(job.pay_amount),
    date: job.date,
    start_time: job.start_time.slice(0, 5),
    end_time: job.end_time.slice(0, 5),
    workers_needed: job.workers_needed,
    address_text: job.address_text,
  }

  return (
    <section className="post">
      <Link to={`/my-jobs/${job.id}`} className="back-link">Back to the job</Link>

      <header className="post-head">
        <h1>Edit job</h1>
        <p className="lead">
          Workers who already applied will see your changes. Photos are managed on the job&rsquo;s
          manage page.
        </p>
      </header>

      <JobForm
        user={user}
        initial={initial}
        initialPoint={{ lat: job.latitude, lng: job.longitude }}
        lockCore={job.accepted_count > 0}
        submitLabel="Save changes"
        busyLabel="Saving…"
        onSubmit={handleSubmit}
      />
    </section>
  )
}