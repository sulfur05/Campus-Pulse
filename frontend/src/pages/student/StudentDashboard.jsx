import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDownRight, ArrowRight, CalendarDays, FilePlus2,
  MapPin, MoveUpRight,
} from "lucide-react";
import { getStudentComplaints } from "../../api/complaints";
import { getEvents } from "../../api/events";
import { useAuth } from "../../hooks/useAuth";
import StatusBadge from "../../components/student/StatusBadge";

const formatDate = (value) => {
  if (!value) return "Date to be announced";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date to be announced" : date.toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
};

export default function StudentDashboard() {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    Promise.allSettled([getStudentComplaints(user.id), getEvents()]).then(([complaintResult, eventResult]) => {
      if (complaintResult.status === "fulfilled") setComplaints(complaintResult.value);
      if (eventResult.status === "fulfilled") setEvents(eventResult.value);
      setLoadError(complaintResult.status === "rejected" && eventResult.status === "rejected");
      setLoading(false);
    });
  }, [user?.id]);

  const activeCount = complaints.filter((complaint) => complaint.status !== "Resolved").length;
  const resolvedCount = complaints.filter((complaint) => complaint.status === "Resolved").length;
  const firstName = user?.name?.trim().split(/\s+/)[0] || "there";
  const today = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="space-y-6 md:space-y-8">
      <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-sea">{today} <span className="px-1.5 text-slate-300">/</span> Student desk</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-[-0.04em] text-ink sm:text-[40px]">Good to see you, {firstName}.</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted">A clearer view of what’s happening across campus—and what needs your attention.</p>
        </div>
        <Link to="/student/report" className="inline-flex w-fit items-center gap-2 rounded-lg bg-accent px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-accent-hover">
          <FilePlus2 size={17} /> Report an issue <ArrowRight size={15} />
        </Link>
      </header>

      <section className="rounded-2xl border border-amber-200/80 bg-amber-50/70 px-5 py-5 sm:px-7">
        <div className="grid gap-5 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-700">Your campus at a glance</p>
            <h2 className="mt-1 font-display text-xl font-semibold tracking-tight text-ink sm:text-2xl">Small signals make a better campus.</h2>
            <p className="mt-1 max-w-xl text-sm leading-5 text-muted">Keep track of your reports and find what’s happening around IIIT Lucknow.</p>
          </div>
          <div className="grid grid-cols-3 divide-x divide-amber-200/80 rounded-xl bg-white/80 px-2 py-3 sm:min-w-[390px] sm:px-4">
            <Stat label="All reports" value={complaints.length} loading={loading} />
            <Stat label="In progress" value={activeCount} loading={loading} />
            <Stat label="Resolved" value={resolvedCount} loading={loading} />
          </div>
        </div>
      </section>

      {loadError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">Campus updates could not be loaded right now. Refresh the page to try again.</p>}

      <div className="grid gap-5 lg:grid-cols-[1.15fr_.85fr]">
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
          <div className="flex items-end justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
            <div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-sea">Out and about</p><h2 className="mt-1 font-display text-xl font-semibold tracking-tight text-ink">Coming up on campus</h2></div>
            <Link to="/student/events" className="inline-flex items-center gap-1 text-xs font-semibold text-deep-blue hover:text-sea">All events <MoveUpRight size={14} /></Link>
          </div>
          {loading ? <div className="space-y-3 p-5 sm:p-6" aria-label="Loading events"><div className="h-16 animate-pulse rounded-lg bg-slate-100" /><div className="h-16 animate-pulse rounded-lg bg-slate-100" /></div> : events.length ? (
            <div className="divide-y divide-slate-100">
              {events.slice(0, 3).map((event, index) => (
                <article key={event.id} className="flex gap-4 px-5 py-4 sm:px-6">
                  <div className={`grid size-12 shrink-0 place-items-center rounded-xl text-xs font-bold ${index === 0 ? "bg-mint text-ink" : "bg-blue-50 text-deep-blue"}`}>
                    <span className="text-center leading-tight">{new Date(event.starts_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2"><span className="text-[10px] font-bold uppercase tracking-[0.13em] text-sea">{event.category || "Campus event"}</span></div>
                    <h3 className="mt-1 truncate text-sm font-semibold text-ink">{event.title}</h3>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted"><span className="inline-flex items-center gap-1"><CalendarDays size={13} /> {formatDate(event.starts_at)}</span><span className="inline-flex items-center gap-1"><MapPin size={13} /> {event.location || "Online"}</span></p>
                  </div>
                </article>
              ))}
            </div>
          ) : <div className="px-6 py-10 text-center"><CalendarDays className="mx-auto text-sea" size={22} /><p className="mt-3 text-sm font-semibold text-ink">Nothing scheduled just yet</p><p className="mt-1 text-xs text-muted">Check back soon for new campus events.</p></div>}
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white">
          <div className="flex items-end justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
            <div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-sea">Your activity</p><h2 className="mt-1 font-display text-xl font-semibold tracking-tight text-ink">Recent reports</h2></div>
            <Link to="/student/complaints" className="inline-flex items-center gap-1 text-xs font-semibold text-deep-blue hover:text-sea">View all <MoveUpRight size={14} /></Link>
          </div>
          {loading ? <div className="space-y-3 p-5 sm:p-6"><div className="h-14 animate-pulse rounded-lg bg-slate-100" /><div className="h-14 animate-pulse rounded-lg bg-slate-100" /></div> : complaints.length ? (
            <div className="divide-y divide-slate-100">
              {complaints.slice(0, 3).map((complaint) => (
                <article key={complaint.id} className="flex items-center justify-between gap-3 px-5 py-4 sm:px-6">
                  <div className="min-w-0"><p className="text-[10px] font-mono text-muted">REPORT #{complaint.id}</p><h3 className="mt-1 truncate text-sm font-semibold text-ink">{complaint.title}</h3><p className="mt-1 truncate text-xs text-muted">{complaint.location} · {complaint.department || "Awaiting department"}</p></div>
                  <StatusBadge status={complaint.status} />
                </article>
              ))}
            </div>
          ) : <div className="px-6 py-10 text-center"><ArrowDownRight className="mx-auto text-sea" size={22} /><p className="mt-3 text-sm font-semibold text-ink">No reports from you yet</p><p className="mt-1 text-xs text-muted">Spot something that needs attention?</p><Link to="/student/report" className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-deep-blue">Make your first report <ArrowRight size={13} /></Link></div>}
        </section>
      </div>

    </div>
  );
}

function Stat({ label, value, loading }) {
  return <div className="px-2 text-center sm:px-3"><p className="font-display text-2xl font-semibold tabular-nums text-ink sm:text-3xl">{loading ? "—" : value}</p><p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-muted sm:text-[10px]">{label}</p></div>;
}
