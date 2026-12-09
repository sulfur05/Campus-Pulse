import { useEffect, useState } from "react";
import { getStudentComplaints } from "../../api/complaints";
import StatusBadge from "../../components/student/StatusBadge";
import { useAuth } from "../../hooks/useAuth";
import ComplaintActivity from "../../components/ComplaintActivity";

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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Complaints</h1>
          <p className="text-sm text-slate-500">
            Track real-time resolution progress and department routing for all your submitted reports.
          </p>
        </div>

        {/* Status Filter Pills */}
        <div className="flex gap-1.5 bg-white p-1 rounded-xl border border-slate-200">
          {statuses.map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                filter === s ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          Loading your complaints...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          No complaints found in this category.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((c) => (
            <div key={c.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-slate-700">#{c.id}</span>
                    <span>•</span>
                    <span>{c.location}</span>
                    <span>•</span>
                    <span>{new Date(c.created_at).toLocaleDateString()}</span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 mt-1">{c.title}</h3>
                </div>
                <StatusBadge status={c.status} />
              </div>

              <p className="text-sm text-slate-600">{c.description}</p>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-slate-500">
                    Category: <strong className="text-slate-800">{c.category || "General"}</strong>
                  </span>
                  <span className="text-slate-500">
                    Department: <strong className="text-blue-700">{c.department || "Pending"}</strong>
                  </span>
                  <span className="text-slate-500">
                    Priority: <strong className="text-slate-800">{c.priority}</strong>
                  </span>
                </div>

                {c.incident_id !== null && c.incident_id !== undefined && (
                  <span className="px-2.5 py-1 rounded-md bg-amber-50 text-amber-800 border border-amber-200 font-medium">
                    Linked Incident #{c.incident_id}
                  </span>
                )}
              </div>
              <ComplaintActivity key={`${c.id}-${c.updated_at}`} complaintId={c.id} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
