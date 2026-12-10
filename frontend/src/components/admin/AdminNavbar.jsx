import { LogOut } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";

const pageTitles = [
  ["/admin/complaints/duplicates", "Duplicate review"],
  ["/admin/complaints", "Complaint management"],
  ["/admin/events", "Events"],
  ["/admin/marketplace", "Marketplace"],
  ["/admin/lost-found", "Lost & found"],
  ["/admin/study-materials", "Study materials"],
  ["/admin/analytics", "Complaint analytics"],
  ["/admin", "College overview"],
];

export default function AdminNavbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const pageTitle = /^\/admin\/complaints\/\d+/.test(pathname)
    ? "Complaint details"
    : pageTitles.find(([path]) => pathname.startsWith(path))?.[1] || "Administration";
  const initials = (user?.name || "Admin").split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

  const handleLogout = async () => {
    try { await logout(); } finally { navigate("/admin/login"); }
  };

  return (
    <header className="sticky top-0 z-20 flex min-h-[76px] items-center justify-between gap-4 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur sm:px-6 lg:px-9">
      <div className="min-w-0">
        <p className="truncate text-[10px] font-bold uppercase tracking-[0.17em] text-sea">Admin workspace <span className="px-1.5 text-slate-300">/</span> {pageTitle}</p>
      </div>

      <div className="flex shrink-0 items-center gap-3 sm:gap-5">
        <div className="hidden text-right sm:block">
          <p className="text-sm font-semibold text-ink">{user?.name || "Administrator"}</p>
          <p className="text-[11px] text-muted">Campus administrator</p>
        </div>
        <div aria-hidden="true" className="grid size-9 place-items-center rounded-full bg-blue-100 text-xs font-bold text-blue-900">{initials}</div>
        <span className="hidden h-8 w-px bg-slate-200 sm:block" />
        <button type="button" onClick={handleLogout} aria-label="Sign out" className="inline-flex items-center gap-2 rounded-lg px-2 py-2 text-xs font-semibold text-muted transition hover:bg-slate-100 hover:text-ink sm:px-3 sm:text-sm">
          <LogOut size={15} /> <span className="hidden sm:inline">Sign out</span>
        </button>
      </div>
    </header>
  );
}
