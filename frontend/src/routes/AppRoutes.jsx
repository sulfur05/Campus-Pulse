import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import AdminLayout from "../layouts/AdminLayout";
import StudentLayout from "../layouts/StudentLayout";
import StudentLogin from "../pages/student/StudentLogin";
import StudentDashboard from "../pages/student/StudentDashboard";
import ReportComplaint from "../pages/student/ReportComplaint";
import TrackComplaints from "../pages/student/TrackComplaints";
import CampusChat from "../pages/student/CampusChat";
import AdminLogin from "../pages/admin/AdminLogin";
import CollegeOverview from "../pages/admin/CollegeOverview";
import AllComplaints from "../pages/admin/AllComplaints";
import ComplaintDetails from "../pages/admin/ComplaintDetails";
import DuplicateComplaints from "../pages/admin/DuplicateComplaints";
import ComplaintAnalytics from "../pages/admin/ComplaintAnalytics";

function ProtectedStudentRoute({ children }) {
  const { user, isAuthLoading } = useAuth();
  if (isAuthLoading) return <div className="p-8 text-center text-slate-500">Checking session...</div>;
  if (!user?.verified || user.role !== "student") {
    return <Navigate to="/student/login" replace />;
  }
  return children;
}

function ProtectedAdminRoute({ children }) {
  const { user, isAuthLoading } = useAuth();
  if (isAuthLoading) return <div className="p-8 text-center text-slate-500">Checking session...</div>;
  if (!user?.verified || user.role !== "admin") return <Navigate to="/admin/login" replace />;
  return children;
}

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Default Landing */}
        <Route path="/" element={<Navigate to="/student/login" replace />} />

        {/*Admin Login */}
        <Route path="/admin/login" element={<AdminLogin />} />

        {/* Admin Portal (Reserved for Nakshatra) */}
        <Route path="/admin" element={<ProtectedAdminRoute><AdminLayout /></ProtectedAdminRoute>}>
          <Route index element={<CollegeOverview />} />
          <Route path="complaints/:id" element={<ComplaintDetails />} />
          <Route path="complaints" element={<AllComplaints />} />
          <Route path="complaints/duplicates" element={<DuplicateComplaints />} />
          <Route path="analytics" element={<ComplaintAnalytics />} />
        </Route>

        {/* Public Student Verification */}
        <Route path="/student/login" element={<StudentLogin />} />

        {/* Protected Student Portal */}
        <Route
          path="/student"
          element={
            <ProtectedStudentRoute>
              <StudentLayout />
            </ProtectedStudentRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<StudentDashboard />} />
          <Route path="report" element={<ReportComplaint />} />
          <Route path="complaints" element={<TrackComplaints />} />
          <Route path="chat" element={<CampusChat />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/student/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
