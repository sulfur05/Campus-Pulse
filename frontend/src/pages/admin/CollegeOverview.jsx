import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, ArrowUpRight, BookOpen, CalendarDays, CheckCircle2,
  ClipboardList, Clock3, FolderKanban, MapPin, Plus, TrendingUp,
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
  const total = stats?.total_complaints || 0;
  const resolved = stats?.resolved || 0;
  const resolutionRate = total ? Math.round((resolved / total) * 100) : 0;

  const metrics = [
    { label: "Total reports", value: stats?.total_complaints, note: "All campus reports", icon: ClipboardList, tone: "blue" },
    { label: "Awaiting review", value: stats?.pending, note: "Needs administrator attention", icon: Clock3, tone: "sand" },
    { label: "In progress", value: stats?.in_progress, note: "Assigned and being handled", icon: FolderKanban, tone: "sky" },
    { label: "Resolved", value: stats?.resolved, note: `${resolutionRate}% of all reports`, icon: CheckCircle2, tone: "mint" },
  ];

  return (
    <div className="space-y-6 md:space-y-8">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-sea">{today} <span className="px-1.5 text-slate-300">/</span> Admin workspace</p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-[-0.04em] text-ink sm:text-[38px]">Welcome back, {firstName}.</h2>
          <p className="mt-2 text-sm text-muted">A live view of reports and what’s coming up on campus.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/complaints" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-deep-blue transition hover:border-sea hover:bg-blue-50"><ClipboardList size={16} /> Review reports</Link>
          <Link to="/admin/events" className="inline-flex items-center gap-2 rounded-lg bg-accent px-3.5 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover"><Plus size={16} /> Add event</Link>
        </div>
      </section>

      {statsError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{statsError}</p>}

      <section aria-label="Complaint metrics" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(({ label, value, note, icon: Icon, tone }) => (
          <MetricCard key={label} label={label} value={value} note={note} icon={Icon} tone={tone} loading={loading} />
        ))}
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.05fr_.95fr]">
        <article className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-6">
            <div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-sea">Report health</p><h3 className="mt-1 font-display text-xl font-semibold tracking-tight text-ink">Complaint overview</h3><p className="mt-1 text-xs text-muted">Breakdown by category</p></div>
            <div className="rounded-xl bg-blue-50 px-3 py-2 text-right"><p className="font-display text-xl font-semibold tabular-nums text-ink">{loading ? "—" : `${resolutionRate}%`}</p><p className="text-[9px] font-bold uppercase tracking-wide text-muted">Resolved</p></div>
          </div>

          {loading ? <div className="space-y-5 p-5 sm:p-6">{[0, 1, 2, 3].map((item) => <div key={item} className="h-8 animate-pulse rounded-lg bg-slate-100" />)}</div> : categories.length ? (
            <div className="space-y-5 p-5 sm:p-6">
              {categories.map((item) => (
                <div key={item.category}>
                  <div className="mb-2 flex items-center justify-between gap-3 text-xs"><span className="truncate font-medium text-ink">{item.category}</span><span className="shrink-0 font-semibold tabular-nums text-muted">{number(item.count)}</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-sea" style={{ width: `${Math.max(4, (item.count / categoryMaximum) * 100)}%` }} /></div>
                </div>
              ))}
              <Link to="/admin/analytics" className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-sea hover:text-ink">Open complaint analytics <ArrowRight size={14} /></Link>
            </div>
          ) : <EmptyState icon={ClipboardList} title="No complaint data yet" detail="Category trends will appear when reports are submitted." />}
        </article>

        <article className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
            <div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-sea">Needs attention</p><h3 className="mt-1 font-display text-xl font-semibold tracking-tight text-ink">Latest reports</h3><p className="mt-1 text-xs text-muted">Most recently submitted campus issues</p></div>
            <Link to="/admin/complaints" aria-label="View all reports" className="rounded-lg p-2 text-sea transition hover:bg-blue-50 hover:text-ink"><ArrowUpRight size={18} /></Link>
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
      </section>

      <section className="grid gap-5 xl:grid-cols-[1fr_.72fr]">
        <article className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
            <div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-sea">On the calendar</p><h3 className="mt-1 font-display text-xl font-semibold tracking-tight text-ink">Upcoming events</h3><p className="mt-1 text-xs text-muted">Published events with upcoming dates</p></div>
            <Link to="/admin/events" aria-label="Manage events" className="rounded-lg p-2 text-sea transition hover:bg-blue-50 hover:text-ink"><CalendarDays size={18} /></Link>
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
          ) : !eventsError && <EmptyState icon={CalendarDays} title="No upcoming events" detail="Published events will appear here." />}
        </article>

        <article className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-sea">Quick access</p>
          <h3 className="mt-1 font-display text-xl font-semibold tracking-tight text-ink">Admin workspaces</h3>
          <div className="mt-4 space-y-2">
            <QuickLink to="/admin/complaints" label="Complaint queue" detail={stats ? `${number(stats.pending)} awaiting review` : loading ? "Loading report summary" : "Summary unavailable"} icon={ClipboardList} />
            <QuickLink to="/admin/marketplace" label="Marketplace reports" detail="Review student listings" icon={FolderKanban} />
            <QuickLink to="/admin/lost-found" label="Lost & found reports" detail="Review item reports" icon={MapPin} />
            <QuickLink to="/admin/study-materials" label="Study materials" detail="Moderate shared resources" icon={BookOpen} />
          </div>
          <div className="mt-5 flex items-center gap-2 rounded-xl bg-blue-50 px-3.5 py-3 text-xs text-blue-900"><TrendingUp size={15} className="shrink-0 text-sea" /><span>Metrics reflect current complaint records.</span></div>
        </article>
      </section>
    </div>
  );
}

function MetricCard({ label, value, note, icon: Icon, tone, loading }) {
  const tones = {
    blue: "bg-blue-100 text-blue-800",
    sand: "bg-slate-100 text-slate-700",
    sky: "bg-blue-100 text-blue-800",
    mint: "bg-blue-50 text-blue-800",
  };
  return (
    <article className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold text-muted">{label}</p><p className="mt-3 font-display text-3xl font-semibold tabular-nums tracking-tight text-ink">{loading ? <span className="inline-block h-8 w-16 animate-pulse rounded bg-slate-100" /> : value == null ? "—" : number(value)}</p></div><span className={`grid size-10 place-items-center rounded-xl ${tones[tone]}`}><Icon size={19} /></span></div>
      <p className="mt-3 text-[11px] text-muted">{note}</p>
    </article>
  );
}

function QuickLink({ to, label, detail, icon: Icon }) {
  return (
    <Link to={to} className="group flex items-center gap-3 rounded-xl px-3 py-3 transition hover:bg-slate-50">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-blue-50 text-sea"><Icon size={17} /></span>
      <span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold text-ink group-hover:text-sea">{label}</span><span className="mt-0.5 block truncate text-[10px] text-muted">{detail}</span></span>
      <ArrowRight size={15} className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-sea" />
    </Link>
  );
}

function EmptyState({ icon: Icon, title, detail }) {
  return <div className="px-6 py-10 text-center"><Icon className="mx-auto text-sea" size={22} /><p className="mt-3 text-sm font-semibold text-ink">{title}</p><p className="mt-1 text-xs text-muted">{detail}</p></div>;
}
