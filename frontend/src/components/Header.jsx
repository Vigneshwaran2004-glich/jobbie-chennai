import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'

function linksFor(user) {
  if (!user) {
    return [
      { to: '/jobs', label: 'Find work' },
      { to: '/post', label: 'Post a job' },
    ]
  }
  if (user.role === 'provider') {
    return [
      { to: '/my-jobs', label: 'My jobs' },
      { to: '/post', label: 'Post a job' },
      { to: '/profile', label: 'Profile' },
    ]
  }
  return [
    { to: '/jobs', label: 'Find work' },
    { to: '/my-applications', label: 'My applications' },
    { to: '/profile', label: 'Profile' },
  ]
}

export default function Header() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/')
  }

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link to="/" className="brand" aria-label="Jobbie home">
          <span className="brand-mark" aria-hidden="true">J</span>
          <span className="brand-name">Jobbie</span>
        </Link>

        <nav className="site-nav" aria-label="Main">
          {linksFor(user).map((link) => (
            <NavLink key={link.to} to={link.to}>{link.label}</NavLink>
          ))}
        </nav>

        <div className="header-actions">
          {user ? (
            <>
              <Link to="/profile" className="whoami">{user.username}</Link>
              <span className={user.is_verified ? 'chip chip-ok' : 'chip'}>
                {user.is_verified ? 'Verified' : 'Awaiting verification'}
              </span>
              <button type="button" className="btn btn-outline btn-small" onClick={handleLogout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline btn-small">Log in</Link>
              <Link to="/register" className="btn btn-ink btn-small">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}