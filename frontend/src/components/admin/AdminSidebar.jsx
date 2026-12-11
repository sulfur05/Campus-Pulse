import { NavLink, useLocation } from "react-router-dom";
import {
  BarChart3, BookOpen, CalendarDays, ClipboardList,
  LayoutDashboard, Search, ShoppingBag,
} from "lucide-react";
import BrandLogo from "../BrandLogo";

const navItems = [
  { label: "Overview", path: "/admin", icon: LayoutDashboard },
  { label: "Complaints", path: "/admin/complaints", icon: ClipboardList },
  { label: "Analytics", path: "/admin/analytics", icon: BarChart3 },
  { label: "Events", path: "/admin/events", icon: CalendarDays },
  { label: "Marketplace", path: "/admin/marketplace", icon: ShoppingBag },
  { label: "Lost & found", path: "/admin/lost-found", icon: Search },
  { label: "Study materials", path: "/admin/study-materials", icon: BookOpen },
];

export default function AdminSidebar() {
  const { pathname } = useLocation();

  return (
    <aside className="admin-rail flex shrink-0 flex-col md:sticky md:top-0 md:h-screen md:w-[264px]">
      <div className="border-b border-white/10 px-5 py-5 md:px-6 md:py-7">
        <BrandLogo size={38} showText brandName="Campus Pulse" subtitle="Administration" tone="light" />
      </div>

      <nav aria-label="Admin navigation" className="flex gap-1 overflow-x-auto px-3 py-3 md:flex-1 md:flex-col md:gap-1.5 md:overflow-y-auto md:px-3 md:py-6">
        <p className="hidden px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-white/45 md:block">Workspace</p>
        {navItems.map(({ label, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === "/admin" || path === "/admin/complaints"}
            className={({ isActive }) => {
              const complaintDetail = path === "/admin/complaints" && /^\/admin\/complaints\/\d+$/.test(pathname);
              return `admin-nav-link ${isActive || complaintDetail ? "is-active" : ""}`;
            }}
          >
            <Icon size={17} strokeWidth={1.8} />
            <span>{label}</span>
          </NavLink>
        ))}

      </nav>

      <div className="hidden border-t border-white/10 px-5 py-4 md:block">
        <p className="text-[10px] font-medium uppercase tracking-[0.13em] text-white/45">Campus Pulse</p>
        <p className="mt-1 text-xs text-white/70">Operations workspace</p>
      </div>
    </aside>
  );
}
