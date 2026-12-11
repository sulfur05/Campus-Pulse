import { useEffect, useState } from "react";
import { getStudentComplaints } from "../../api/complaints";
import StatusBadge from "../../components/student/StatusBadge";
import { useAuth } from "../../hooks/useAuth";
import ComplaintActivity from "../../components/ComplaintActivity";
import { ClipboardList } from "lucide-react";

export default function TrackComplaints() {
  const [complaints, setComplaints] = useState([]);
  const [filter, setFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    getStudentComplaints(user.id)
      .then(setComplaints)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user.id]);

  const statuses = ["All", "Received", "Assigned", "Resolved"];
  const filtered = filter === "All" ? complaints : complaints.filter((c) => c.status === filter);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-sea">Your activity</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-[-0.035em] text-ink">My reports</h1>
          <p className="mt-1 text-sm text-muted">See the latest status and updates for reports you’ve submitted.</p>
        </div>

        <div role="group" aria-label="Filter reports by status" className="flex w-fit max-w-full flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1">
          {statuses.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFilter(s)}
              aria-pressed={filter === s}
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                filter === s ? "bg-amber-100 text-amber-900" : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center text-sm text-muted">
          Loading your reports…
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white px-6 py-12 text-center">
          <span className="mx-auto grid size-11 place-items-center rounded-full bg-blue-50 text-sea"><ClipboardList size={20} /></span>
          <p className="mt-3 text-sm font-semibold text-ink">No reports in this view</p>
          <p className="mt-1 text-sm text-muted">Try another status filter, or check back after submitting a report.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((c) => (
            <article key={c.id} className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_12px_rgba(28,36,52,0.025)] sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                    <span className="font-mono font-semibold text-slate-700">Report #{c.id}</span>
                    <span aria-hidden="true">·</span>
                    <span>{c.location}</span>
                    <span aria-hidden="true">·</span>
                    <span>{new Date(c.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
                  </div>
                  <h2 className="mt-1.5 text-lg font-semibold tracking-tight text-ink">{c.title}</h2>
                </div>
                <StatusBadge status={c.status} />
              </div>

              <p className="text-sm leading-6 text-slate-600">{c.description}</p>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-3 text-xs">
                  <span className="text-muted">
                    Category <strong className="ml-1 font-semibold text-ink">{c.category || "General"}</strong>
                  </span>
                  <span className="text-muted">
                    Department <strong className="ml-1 font-semibold text-ink">{c.department || "Pending"}</strong>
                  </span>
                  <span className="text-muted">
                    Priority <strong className="ml-1 font-semibold text-ink">{c.priority}</strong>
                  </span>

                {c.incident_id !== null && c.incident_id !== undefined && (
                  <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 font-medium text-amber-800">
                    Linked Incident #{c.incident_id}
                  </span>
                )}
              </div>
              <ComplaintActivity key={`${c.id}-${c.updated_at}`} complaintId={c.id} compact />
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
