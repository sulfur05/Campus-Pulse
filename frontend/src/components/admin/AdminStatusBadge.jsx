
const statusStyles = {
  Received: "bg-amber-100 text-amber-800 border-amber-200",
  "Under Review": "bg-blue-100 text-blue-800 border-blue-200",
  "In Progress": "bg-violet-100 text-violet-800 border-violet-200",
  Resolved: "bg-emerald-100 text-emerald-800 border-emerald-200",
  Rejected: "bg-red-100 text-red-800 border-red-200",
};

export default function AdminStatusBadge({ status }) {
  const style =
    statusStyles[status] ||
    "bg-slate-100 text-slate-700 border-slate-200";

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${style}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5" />
      {status || "Unknown"}
    </span>
  );
}
