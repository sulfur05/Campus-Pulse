import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, ArrowUpRight, CalendarDays, CheckCircle2, MapPin, Plus,
} from "lucide-react";
import { getAdminStats, getAllComplaints } from "../../api/adminComplaints";
import { getAdminEvents } from "../../api/events";
import { useAuth } from "../../hooks/useAuth";
import AdminStatusBadge from "../../components/admin/AdminStatusBadge";

const number = (value) => Number(value || 0).toLocaleString("en-IN");
const shortDate = (value) => new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export default function CollegeOverview() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statsError, setStatsError] = useState("");
  const [eventsError, setEventsError] = useState("");

  useEffect(() => {
    Promise.allSettled([getAdminStats(), getAllComplaints(), getAdminEvents("published")]).then(([statsResult, complaintsResult, eventsResult]) => {
      if (statsResult.status === "fulfilled") setStats(statsResult.value);
      else setStatsError(statsResult.reason?.message || "Complaint summary could not be loaded.");

      if (complaintsResult.status === "fulfilled") setComplaints(complaintsResult.value);
      else setStatsError((current) => current || complaintsResult.reason?.message || "Recent reports could not be loaded.");

      if (eventsResult.status === "fulfilled") setEvents(eventsResult.value);
      else setEventsError(eventsResult.reason?.message || "Upcoming events could not be loaded.");
      setLoading(false);
    });
  }, []);

  const upcomingEvents = useMemo(() => events
    .filter((event) => new Date(event.starts_at) >= new Date())
    .sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at))
    .slice(0, 4), [events]);

  const categories = useMemo(() => [...(stats?.by_category || [])]
    .sort((a, b) => b.count - a.count)
    .slice(0, 5), [stats]);

  const categoryMaximum = Math.max(1, ...categories.map((item) => item.count));
  const firstName = user?.name?.trim().split(/\s+/)[0] || "there";
  const today = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
  const metrics = [
    { label: "All reports", value: stats?.total_complaints },
    { label: "Needs review", value: stats?.pending, highlight: true },
    { label: "In progress", value: stats?.in_progress },
    { label: "Resolved", value: stats?.resolved },
  ];

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-sea">{today} · Admin overview</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-[-0.04em] text-ink sm:text-[36px]">Welcome back, {firstName}.</h1>
          <p className="mt-1.5 text-sm text-muted">Here’s what needs attention across campus.</p>
        </div>
        <Link to="/admin/complaints" className="inline-flex w-fit items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover">Review reports <ArrowRight size={15} /></Link>
      </section>

      {statsError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{statsError}</p>}

      <section aria-label="Report summary" className="grid grid-cols-2 divide-x divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200/80 bg-white sm:grid-cols-4 sm:divide-y-0">
        {metrics.map(({ label, value, highlight }) => (
          <div key={label} className="px-4 py-4 sm:px-5">
            <p className="text-xs font-medium text-muted">{label}</p>
            <p className={`mt-1.5 font-display text-2xl font-semibold tabular-nums tracking-tight ${highlight ? "text-amber-700" : "text-ink"}`}>{loading ? "—" : value == null ? "—" : number(value)}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.2fr_.8fr]">
        <article className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
            <div><h2 className="font-display text-lg font-semibold tracking-tight text-ink">Latest reports</h2><p className="mt-0.5 text-xs text-muted">Most recently submitted</p></div>
            <Link to="/admin/complaints" className="inline-flex items-center gap-1 text-xs font-semibold text-sea hover:text-ink">View queue <ArrowUpRight size={15} /></Link>
          </div>
          {loading ? <div className="space-y-3 p-5 sm:p-6">{[0, 1, 2].map((item) => <div key={item} className="h-14 animate-pulse rounded-lg bg-slate-100" />)}</div> : complaints.length ? (
            <div className="divide-y divide-slate-100">
              {complaints.slice(0, 4).map((complaint) => (
                <Link key={complaint.id} to={`/admin/complaints/${complaint.id}`} className="group flex items-center justify-between gap-3 px-5 py-4 transition hover:bg-slate-50 sm:px-6">
                  <div className="min-w-0"><p className="text-[10px] font-mono text-muted">REPORT #{complaint.id}</p><p className="mt-1 truncate text-sm font-semibold text-ink group-hover:text-sea">{complaint.title}</p><p className="mt-1 flex items-center gap-1 truncate text-xs text-muted"><MapPin size={12} /> {complaint.location || "Location not specified"}</p></div>
                  <div className="flex shrink-0 flex-col items-end gap-2"><AdminStatusBadge status={complaint.status} /><span className="text-[10px] text-muted">{shortDate(complaint.created_at)}</span></div>
                </Link>
              ))}
            </div>
          ) : <EmptyState icon={CheckCircle2} title="You're all caught up" detail="New campus reports will show here." />}
        </article>

        <article className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3"><div><h2 className="font-display text-lg font-semibold tracking-tight text-ink">Reports by category</h2><p className="mt-0.5 text-xs text-muted">Current campus issues</p></div><Link to="/admin/analytics" className="text-xs font-semibold text-sea hover:text-ink">Analytics</Link></div>
          {loading ? <div className="mt-5 space-y-4">{[0, 1, 2].map((item) => <div key={item} className="h-7 animate-pulse rounded bg-slate-100" />)}</div> : categories.length ? <div className="mt-5 space-y-4">
            {categories.map((item) => <div key={item.category}><div className="mb-1.5 flex items-center justify-between gap-3 text-xs"><span className="truncate text-slate-700">{item.category}</span><span className="font-medium tabular-nums text-muted">{number(item.count)}</span></div><div className="h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-sea" style={{ width: `${Math.max(4, (item.count / categoryMaximum) * 100)}%` }} /></div></div>)}
          </div> : <p className="mt-5 text-sm text-muted">No complaint data yet.</p>}
        </article>
      </section>

      <section>
        <article className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
            <div><h2 className="font-display text-lg font-semibold tracking-tight text-ink">Upcoming events</h2><p className="mt-0.5 text-xs text-muted">Published campus events</p></div>
            <Link to="/admin/events" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-ink transition hover:bg-slate-50"><Plus size={14}/> Add event</Link>
          </div>
          {eventsError && <p role="alert" className="m-4 rounded-lg bg-red-50 p-3 text-xs text-red-700">{eventsError}</p>}
          {loading ? <div className="space-y-3 p-5 sm:p-6"><div className="h-14 animate-pulse rounded-lg bg-slate-100" /><div className="h-14 animate-pulse rounded-lg bg-slate-100" /></div> : upcomingEvents.length ? (
            <div className="divide-y divide-slate-100">
              {upcomingEvents.map((event) => (
                <div key={event.id} className="flex items-center gap-4 px-5 py-4 sm:px-6">
                  <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-blue-100 text-center text-xs font-bold leading-tight text-ink">{shortDate(event.starts_at)}</div>
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-ink">{event.title}</p><p className="mt-1 flex items-center gap-1 truncate text-xs text-muted"><MapPin size={12} /> {event.location || "Online"}</p></div>
                  <span className="hidden rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-semibold text-blue-900 sm:inline-flex">{event.category}</span>
                </div>
              ))}
            </div>
          ) : !eventsError && <div className="flex items-center gap-3 px-5 py-5 sm:px-6"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-slate-50 text-muted"><CalendarDays size={17}/></span><div><p className="text-sm font-medium text-ink">No upcoming events</p><p className="mt-0.5 text-xs text-muted">Published events will appear here.</p></div></div>}
        </article>
      </section>
    </div>
  );
}

function EmptyState({ icon: Icon, title, detail }) {
  return <div className="px-6 py-7 text-center"><span className="mx-auto grid size-10 place-items-center rounded-full bg-blue-50 text-sea"><Icon size={19} /></span><p className="mt-2.5 text-sm font-semibold text-ink">{title}</p><p className="mt-1 text-xs text-muted">{detail}</p></div>;
}
