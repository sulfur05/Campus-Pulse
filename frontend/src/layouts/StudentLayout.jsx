import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  BookOpen, CalendarDays, CircleHelp, FilePlus2, LayoutDashboard,
  LogOut, Search, ShoppingBag, UserRound, ClipboardList,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import StudentNotifications from "../components/student/StudentNotifications";

const navItems = [
  { to: "/student/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/student/report", label: "Report an issue", icon: FilePlus2 },
  { to: "/student/complaints", label: "My reports", icon: ClipboardList },
  { to: "/student/chat", label: "Campus assistant", icon: CircleHelp },
  { to: "/student/events", label: "Events", icon: CalendarDays },
  { to: "/student/marketplace", label: "Marketplace", icon: ShoppingBag },
  { to: "/student/lost-found", label: "Lost & found", icon: Search },
  { to: "/student/study-materials", label: "Study materials", icon: BookOpen },
];

export default function StudentLayout() {
  const { user, isVerifiedStudent, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try { await logout(); } finally { navigate("/student/login"); }
  };

  if (!isVerifiedStudent) return <div className="min-h-screen bg-paper"><Outlet /></div>;

  const initials = (user?.name || "Student").split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

  return (
    <div className="min-h-screen bg-paper text-ink md:flex">
      <aside className="student-rail flex shrink-0 flex-col md:sticky md:top-0 md:h-screen md:w-[264px]">
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5 md:px-6 md:py-7">
          <div className="brand-mark" aria-hidden="true"><span /></div>
          <div>
            <p className="font-display text-lg font-semibold leading-tight tracking-tight text-white">Campus Pulse</p>
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.19em] text-white/45">IIIT Lucknow · Student desk</p>
          </div>
        </div>

        <nav aria-label="Student navigation" className="flex gap-1 overflow-x-auto px-3 py-3 md:flex-1 md:flex-col md:gap-1.5 md:overflow-y-auto md:px-3 md:py-6">
          <p className="hidden px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35 md:block">Your campus</p>
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `student-nav-link ${isActive ? "is-active" : ""}`}>
              <Icon size={17} strokeWidth={1.8} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="hidden border-t border-white/10 p-4 md:block">
          <div className="flex items-center gap-3 rounded-xl bg-white/[0.06] p-3">
            <div className="grid size-9 shrink-0 place-items-center rounded-full bg-mint text-sm font-bold text-ink">{initials}</div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{user?.name || "Student"}</p>
              <p className="truncate text-xs text-white/45">{user?.roll_number || user?.email}</p>
            </div>
            <span title="Verified student" className="size-2 rounded-full bg-mint" />
          </div>
          <button onClick={handleLogout} className="mt-3 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-white/55 transition hover:bg-white/[0.07] hover:text-white">
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-4 pb-8 pt-4 sm:px-6 md:px-8 md:py-7 xl:px-11">
        <div className="mx-auto w-full max-w-[1440px]">
          <div className="mb-5 flex items-center justify-between md:mb-7">
            <div className="flex items-center gap-2 text-xs font-medium text-muted"><span className="size-1.5 rounded-full bg-sea" /> Your campus, in one place</div>
            <div className="flex items-center gap-3 text-xs text-muted md:hidden"><span className="flex items-center gap-2"><UserRound size={14} /> {user?.name?.split(" ")[0] || "Student"}</span><button onClick={handleLogout} className="font-semibold text-deep-blue">Sign out</button></div>
          </div>
          <StudentNotifications />
          <Outlet />
        </div>
      </main>
    </div>
  );
}
