
import { Bell, UserCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";

export default function AdminNavbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      navigate("/admin/login");
    }
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 md:px-8 flex items-center justify-between">
      {/* Page title */}
      <div>
        <h1 className="text-lg font-semibold text-slate-800">
          College Administration
        </h1>
        <p className="text-xs text-slate-500">
          CampusPulse Admin Portal
        </p>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-4">
        <button
          type="button"
          className="relative p-2 rounded-full text-slate-600 hover:bg-blue-50 hover:text-blue-700 transition"
          aria-label="Notifications"
        >
          <Bell size={20} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-blue-600 rounded-full" />
        </button>

        <div className="flex items-center gap-2">
          <UserCircle size={30} className="text-blue-700" />
          <div className="hidden sm:block">
            <p className="text-sm font-semibold text-slate-800">
              {user?.name || "Administrator"}
            </p>
            <p className="text-xs text-slate-500">Admin</p>
          </div>
        </div>
        <button type="button" onClick={handleLogout} className="text-sm font-medium text-slate-600 hover:text-blue-700">
          Sign out
        </button>
      </div>
    </header>
  );
}
