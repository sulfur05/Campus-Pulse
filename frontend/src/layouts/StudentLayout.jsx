import { Outlet } from 'react-router-dom'

function StudentLayout() {
  return (
    <div className="min-h-screen">
      <header className="p-4 bg-blue-900 text-white">
        CampusPulse Student
      </header>

      <main className="p-6">
        <Outlet />
      </main>
    </div>
  )
}

export default StudentLayout