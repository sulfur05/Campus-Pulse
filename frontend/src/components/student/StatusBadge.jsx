export default function StatusBadge({ status }) {
  const styles = {
    Received: "bg-amber-50 text-amber-800 border-amber-200",
    Assigned: "bg-blue-50 text-blue-800 border-blue-200",
    Resolved: "bg-teal-50 text-teal-800 border-teal-200",
  };

  const badgeStyle = styles[status] || "bg-slate-100 text-slate-700 border-slate-200";

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badgeStyle}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5" />
      {status}
    </span>
  );
}
