import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import StudentNotifications from "../components/student/StudentNotifications";

export default function StudentLayout() {
  const { user, isVerifiedStudent, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      navigate("/student/login");
    }
  };

  // Render clean full-screen wrapper when on StudentLogin
  if (!isVerifiedStudent) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Outlet />
      </div>
    );
  }

  const navItems = [
    { to: "/student/dashboard", label: "Dashboard", icon: "🏠" },
    { to: "/student/report", label: "Report an Issue", icon: "📝" },
    { to: "/student/complaints", label: "My Complaints", icon: "📋" },
    { to: "/student/chat", label: "AI Campus Assistant", icon: "✨" },
    { to: "/student/events", label: "Events", icon: "📅" },
    { to: "/student/marketplace", label: "Marketplace", icon: "🛍️" },
    { to: "/student/lost-found", label: "Lost & Found", icon: "🔎" },
    { to: "/student/study-materials", label: "Study Materials", icon: "📚" },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-slate-900 text-white flex flex-col justify-between shrink-0">
        <div>
          <div className="p-6 border-b border-slate-800">
            <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
              CampusPulse
            </h1>
            <p className="text-xs text-slate-400 mt-1">Student Portal</p>
          </div>

          <nav className="p-4 space-y-1.5">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                    isActive
                      ? "bg-blue-600 text-white shadow-sm"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`
                }
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Verified Student Profile Footer */}
        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="bg-slate-800/80 rounded-xl p-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-white">{user?.name || "Student"}</span>
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                ✓ Verified
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">{user?.roll_number || user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full py-2 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition"
          >
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-8 max-w-6xl w-full mx-auto">
        <StudentNotifications />
        <Outlet />
      </main>
    </div>
  );
}
