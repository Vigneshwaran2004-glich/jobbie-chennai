import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { errorMessage } from '../api/client.js'
import { useAuth } from '../context/useAuth.js'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    role: 'worker',
    username: '',
    email: '',
    password: '',
    area: '',
    bio: '',
  })
  const [agree, setAgree] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function update(field) {
    return (event) => setForm((current) => ({ ...current, [field]: event.target.value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const payload = {
        ...form,
        username: form.username.trim(),
        email: form.email.trim(),
        accept_terms: agree,
      }
      if (form.role !== 'worker') delete payload.bio
      await register(payload)
      navigate('/')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-card">
        <div>
          <h1>Create your account</h1>
          <p className="lead">Join Jobbie to find work or get a hand with a job.</p>
        </div>

        <p className="notice">
          You can browse right after signing up. Before you can apply or post a job,
          the Jobbie team verifies your profile.
        </p>

        <form className="form" onSubmit={handleSubmit}>
          {error && <p className="alert" role="alert">{error}</p>}

          <fieldset className="segmented">
            <legend>I want to</legend>
            <label className={form.role === 'worker' ? 'segment is-on' : 'segment'}>
              <input
                type="radio"
                name="role"
                value="worker"
                checked={form.role === 'worker'}
                onChange={update('role')}
              />
              <strong>Find work</strong>
              <span>Earn money for a few hours</span>
            </label>
            <label className={form.role === 'provider' ? 'segment is-on' : 'segment'}>
              <input
                type="radio"
                name="role"
                value="provider"
                checked={form.role === 'provider'}
                onChange={update('role')}
              />
              <strong>Get help</strong>
              <span>Post a job for someone to take</span>
            </label>
          </fieldset>

          <div className="field">
            <label htmlFor="username">Username</label>
            <input
              id="username"
              className="input"
              value={form.username}
              onChange={update('username')}
              autoComplete="username"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              className="input"
              type="email"
              value={form.email}
              onChange={update('email')}
              autoComplete="email"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              className="input"
              type="password"
              value={form.password}
              onChange={update('password')}
              autoComplete="new-password"
              required
            />
            <p className="hint">At least 8 characters, and not a common password.</p>
          </div>

          <div className="field">
            <label htmlFor="area">Your area in Chennai</label>
            <input
              id="area"
              className="input"
              value={form.area}
              onChange={update('area')}
              placeholder="For example, Velachery"
            />
          </div>

          {form.role === 'worker' && (
            <div className="field">
              <label htmlFor="bio">About you</label>
              <textarea
                id="bio"
                className="input"
                value={form.bio}
                onChange={update('bio')}
                maxLength={300}
                placeholder="A line or two: your college, what you are good at, when you are free."
              />
            </div>
          )}

          <label className="check">
            <input
              type="checkbox"
              checked={agree}
              onChange={(event) => setAgree(event.target.checked)}
              required
            />
            <span>
              I am 18 or older, and I accept the <Link to="/terms">Terms</Link> and the{' '}
              <Link to="/privacy">Privacy Policy</Link>.
            </span>
          </label>

          <button type="submit" className="btn btn-marigold" disabled={busy}>
            {busy ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="switch">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </section>
  )
}