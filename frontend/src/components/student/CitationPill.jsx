export default function CitationPill({ source }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
      <span>📄</span>
      <span>{source}</span>
    </span>
  );
}
