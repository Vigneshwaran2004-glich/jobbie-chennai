import { Link, useNavigate } from 'react-router-dom'
import { createJob, uploadJobPhoto } from '../api/jobs.js'
import JobForm from '../components/JobForm.jsx'
import { useAuth } from '../context/useAuth.js'

function tomorrowIso() {
  const day = new Date()
  day.setDate(day.getDate() + 1)
  return day.toLocaleDateString('en-CA')
}

const INITIAL = {
  category: '',
  title: '',
  description: '',
  pay_amount: '',
  date: tomorrowIso(),
  start_time: '09:00',
  end_time: '12:00',
  workers_needed: 1,
  address_text: '',
}

export default function PostJob() {
  const { user, loading: authLoading } = useAuth()
  const navigate = useNavigate()

  async function handleSubmit({ payload, photos }) {
    const job = await createJob(payload)

    // The job exists now, so its photos can be uploaded one by one.
    let photoFailures = 0
    for (const file of photos) {
      try {
        await uploadJobPhoto(job.id, file)
      } catch {
        photoFailures += 1
      }
    }
    navigate('/my-jobs', { state: { created: job.title, photoFailures } })
  }

  if (authLoading) return null

  if (!user) {
    return (
      <section className="coming-soon">
        <h1>Log in to post a job</h1>
        <p>Only verified hosts can post jobs.</p>
        <Link to="/login" className="btn btn-ink">Log in</Link>
      </section>
    )
  }

  if (user.role !== 'provider') {
    return (
      <section className="coming-soon">
        <h1>Only hosts can post jobs</h1>
        <p>Your account is a worker account. Browse jobs and apply instead.</p>
        <Link to="/" className="btn btn-ink">Find work</Link>
      </section>
    )
  }

  return (
    <section className="post">
      <header className="post-head">
        <h1>Post a job</h1>
        <p className="lead">
          Describe the work, set a fixed pay, and drop a pin. Workers see only the approximate
          area until you accept them.
        </p>
      </header>

      {!user.is_verified && (
        <p className="notice">
          Your profile has to be verified by the Jobbie team before you can post. You can prepare
          the form now. <Link to="/profile">Request verification</Link>
        </p>
      )}

      {!user.phone && (
        <p className="notice">
          Add a phone number in your <Link to="/profile">profile</Link> so the worker you accept
          can reach you.
        </p>
      )}

      <JobForm
        user={user}
        initial={INITIAL}
        withPhotos
        submitLabel="Post job"
        busyLabel="Posting…"
        onSubmit={handleSubmit}
      />
    </section>
  )
}