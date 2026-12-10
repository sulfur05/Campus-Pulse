
import { NavLink } from "react-router-dom";

const navItems = [
  { label: "College Overview", path: "/admin", icon: "🏠" },
  { label: "Complaints", path: "/admin/complaints", icon: "📋" },
  { label: "Events", path: "/admin/events", icon: "📅" },
  { label: "Marketplace", path: "/admin/marketplace", icon: "🛍️" },
  { label: "Lost & Found", path: "/admin/lost-found", icon: "🔎" },
  { label: "Study Materials", path: "/admin/study-materials", icon: "📚" },
  { label: "Announcements", path: "/admin/announcements", icon: "📢", future: true },
  { label: "Student Affairs", path: "/admin/students", icon: "🎓", future: true },
  { label: "Departments", path: "/admin/departments", icon: "🏢", future: true },
];

export default function AdminSidebar() {
  return (
    <aside className="w-full md:w-64 bg-slate-900 text-white flex flex-col shrink-0">
      {/* Branding */}
      <div className="p-6 border-b border-slate-800">
        <h1 className="text-xl font-bold tracking-tight flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
          CampusPulse
        </h1>
        <p className="text-xs text-slate-400 mt-1">Admin Portal</p>
      </div>

      {/* Navigation */}
      <nav className="p-4 space-y-1.5 flex-1">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === "/admin"}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                isActive
                  ? "bg-blue-700 text-white shadow-sm"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`
            }
          >
            <span>{item.icon}</span>
            <span className="flex-1">{item.label}</span>

            {item.future && (
              <span className="text-[10px] text-slate-500">Soon</span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-slate-800">
        <p className="text-xs text-slate-400">CampusPulse Administration</p>
      </div>
    </aside>
  );
}
