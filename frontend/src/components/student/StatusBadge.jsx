export default function StatusBadge({ status }) {
  const styles = {
    Received: "bg-amber-100 text-amber-800 border-amber-200",
    Assigned: "bg-blue-50 text-blue-900 border-blue-200",
    Resolved: "bg-blue-100 text-blue-900 border-blue-200",
  };

  const badgeStyle = styles[status] || "bg-slate-100 text-slate-700 border-slate-200";

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badgeStyle}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5" />
      {status}
    </span>
  );
}
