import { Link, Route, Routes } from 'react-router-dom'
import './explore.css'
import './detail.css'
import './post.css'
import Header from './components/Header.jsx'
import PageLayout from './components/PageLayout.jsx'
import Explore from './pages/Explore.jsx'
import JobDetail from './pages/JobDetail.jsx'
import Login from './pages/Login.jsx'
import ManageJob from './pages/ManageJob.jsx'
import MyApplications from './pages/MyApplications.jsx'
import MyJobs from './pages/MyJobs.jsx'
import PostJob from './pages/PostJob.jsx'
import Profile from './pages/Profile.jsx'
import Register from './pages/Register.jsx'

function ComingSoon() {
  return (
    <section className="coming-soon">
      <h1>This page is on its way</h1>
      <p>We are building it next.</p>
      <Link to="/" className="btn btn-ink">Back to home</Link>
    </section>
  )
}

export default function App() {
  return (
    <div className="app-shell">
      <Header />
      <Routes>
        <Route element={<PageLayout />}>
          <Route path="/" element={<Explore />} />
          <Route path="/jobs" element={<Explore />} />
          <Route path="/jobs/:id" element={<JobDetail />} />
          <Route path="/post" element={<PostJob />} />
          <Route path="/my-jobs" element={<MyJobs />} />
          <Route path="/my-jobs/:id" element={<ManageJob />} />
          <Route path="/my-applications" element={<MyApplications />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="*" element={<ComingSoon />} />
        </Route>
      </Routes>
    </div>
  )
}