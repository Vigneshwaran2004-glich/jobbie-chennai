import { Outlet } from 'react-router-dom'

export default function PageLayout() {
  return (
    <main className="page">
      <Outlet />
    </main>
  )
}