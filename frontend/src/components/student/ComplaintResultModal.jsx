import StatusBadge from "./StatusBadge";

export default function ComplaintResultModal({ complaint, onClose, onViewAll }) {
  if (!complaint) return null;

  const isLinkedDuplicate = complaint.incident_id !== null && complaint.incident_id !== undefined;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6 space-y-5">
        <div className="flex items-start justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              Ticket Created • #{complaint.id}
            </span>
            <h3 className="text-lg font-bold text-slate-900 mt-1">{complaint.title}</h3>
          </div>
          <StatusBadge status={complaint.status} />
        </div>

        {/* AI Classification & Routing Box */}
        <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              AI Issue Intelligence
            </p>
            {complaint.confidence !== null && complaint.confidence !== undefined && (
              <span className="text-xs font-medium text-slate-500">
                Confidence: {Math.round(complaint.confidence * 100)}%
              </span>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3 text-sm">
            <div>
              <span className="text-slate-500 block text-xs">Category</span>
              <span className="font-semibold text-slate-900">{complaint.category || "General"}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-xs">Department</span>
              <span className="font-semibold text-blue-700">{complaint.department || "Pending"}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-xs">Priority</span>
              <span className="font-semibold text-slate-900">{complaint.priority}</span>
            </div>
          </div>
        </div>

        {/* Linked Incident / Duplicate Alert */}
        {isLinkedDuplicate && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-amber-800 font-semibold text-sm">
              <span>⚠️ Linked to Active Incident #{complaint.incident_id}</span>
            </div>
            <p className="text-xs text-amber-700">
              Similar reports were detected in <strong>{complaint.location}</strong>. Your complaint has been grouped under Incident #{complaint.incident_id} for faster resolution.
            </p>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
          >
            Submit Another
          </button>
          <button
            onClick={onViewAll}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition"
          >
            Track My Complaints
          </button>
        </div>
      </div>
    </div>
  );
}
