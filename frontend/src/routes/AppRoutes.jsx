import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

import AdminLayout from '../layouts/AdminLayout'
import StudentLayout from '../layouts/StudentLayout'

function AdminHome() {
  return <h1 className="text-2xl font-bold">Admin Portal</h1>
}

function StudentHome() {
  return <h1 className="text-2xl font-bold">Student Portal</h1>
}

function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>

        <Route path="/" element={<Navigate to="/student" replace />} />

        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminHome />} />
        </Route>

        <Route path="/student" element={<StudentLayout />}>
          <Route index element={<StudentHome />} />
        </Route>

      </Routes>
    </BrowserRouter>
  )
}

export default AppRoutes