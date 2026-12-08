import { Outlet } from 'react-router-dom'

function AdminLayout() {
  return (
    <div className="min-h-screen">
      <header className="p-4 bg-slate-900 text-white">
        CampusPulse Admin
      </header>

      <main className="p-6">
        <Outlet />
      </main>
    </div>
  )
}

export default AdminLayout