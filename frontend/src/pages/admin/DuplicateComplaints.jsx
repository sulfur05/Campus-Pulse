import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Copy, ExternalLink, Filter, MapPin, Search, Split } from "lucide-react";
import { decideDuplicateReview, getDuplicateReviews } from "../../api/adminComplaints";

function formatDate(value) {
  return value ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "—";
}

export default function DuplicateComplaints() {
  const navigate = useNavigate();
  const [reviews, setReviews] = useState([]);
  const [decision, setDecision] = useState("pending");
  const [search, setSearch] = useState("");
  const [notes, setNotes] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  async function loadReviews() {
    try {
      setLoading(true);
      setError("");
      setReviews(await getDuplicateReviews(decision));
    } catch (err) {
      setError(err.message || "Could not load potential duplicate matches.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadReviews(); }, [decision]);

  const visibleReviews = useMemo(() => reviews.filter((review) => {
    const text = `${review.complaint.title} ${review.complaint.location} ${review.matched_complaint.title} ${review.complaint.id} ${review.matched_complaint.id}`.toLowerCase();
    return text.includes(search.trim().toLowerCase());
  }), [reviews, search]);

  async function reviewMatch(review, choice) {
    try {
      setBusyId(review.id);
      setError("");
      const result = await decideDuplicateReview(review.id, choice, notes[review.id] || "");
      setReviews((items) => items.map((item) => item.id === review.id
        ? { ...item, decision: result.decision, reviewed_at: result.reviewed_at, review_note: notes[review.id] || "" }
        : item));
    } catch (err) {
      setError(err.message || "Could not save this review.");
    } finally {
      setBusyId(null);
    }
  }

  const pendingCount = reviews.filter((review) => review.decision === "pending").length;
  const mergedCount = reviews.filter((review) => review.decision === "merge").length;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="mb-1 text-sm text-slate-500">Complaints / Duplicate Review</p>
          <h1 className="text-2xl font-bold text-slate-900">Potential duplicate matches</h1>
          <p className="mt-1 text-sm text-slate-500">Review each AI match before grouping complaints into a shared incident.</p>
        </div>
        <button onClick={() => navigate("/admin/complaints")} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700">View all complaints</button>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        <Summary label="Matches shown" value={reviews.length} icon={<Copy size={18} />} />
        <Summary label="Awaiting review" value={pendingCount} icon={<AlertTriangle size={18} />} />
        <Summary label="Confirmed and grouped" value={mergedCount} icon={<CheckCircle2 size={18} />} />
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search complaint title, ID, or location" className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm" /></div>
        <label className="flex items-center gap-2 text-sm text-slate-600"><Filter size={15} /><select value={decision} onChange={(event) => setDecision(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2"><option value="pending">Pending review</option><option value="all">All reviews</option><option value="merge">Confirmed duplicate</option><option value="separate">Separate issues</option></select></label>
      </div>

      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {loading ? <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">Loading duplicate matches…</div> : visibleReviews.length ? (
        <div className="space-y-4">
          {visibleReviews.map((review) => {
            const items = [review.complaint, review.matched_complaint];
            const statusText = review.decision === "pending" ? "Pending review" : review.decision === "merge" ? "Confirmed duplicate" : "Separate issues";
            return (
              <article key={review.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3">
                  <div className="flex items-center gap-2 text-xs text-slate-500"><MapPin size={14} />{review.complaint.location}<span>·</span>Detected {formatDate(review.created_at)}</div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${review.decision === "pending" ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"}`}>{statusText}</span>
                </div>
                <div className="grid gap-4 p-4 lg:grid-cols-2">
                  {items.map((complaint, index) => <div key={complaint.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="mb-2 flex items-center justify-between text-xs text-slate-500"><span>COMPLAINT {index === 0 ? "A" : "B"}</span><span>#{complaint.id}</span></div>
                    <h2 className="font-semibold text-slate-900">{complaint.title}</h2>
                    <p className="mt-2 line-clamp-3 text-sm text-slate-600">{complaint.description}</p>
                    <p className="mt-2 text-xs text-slate-500">{complaint.location} · {formatDate(complaint.created_at)}</p>
                    <button onClick={() => navigate(`/admin/complaints/${complaint.id}`)} className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-700">Open complaint <ExternalLink size={13} /></button>
                  </div>)}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3">
                  <div><p className="text-sm font-semibold text-slate-800">AI similarity: {(review.similarity * 100).toFixed(0)}%</p>{review.review_note && <p className="mt-1 text-xs text-slate-500">Admin note: {review.review_note}</p>}</div>
                  {review.decision === "pending" ? <div className="flex flex-wrap items-center gap-2">
                    <input value={notes[review.id] || ""} onChange={(event) => setNotes((current) => ({ ...current, [review.id]: event.target.value }))} placeholder="Optional review note" maxLength={2000} className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                    <button disabled={busyId === review.id} onClick={() => reviewMatch(review, "separate")} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50"><Split size={15} /> Keep separate</button>
                    <button disabled={busyId === review.id} onClick={() => reviewMatch(review, "merge")} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">Confirm and merge</button>
                  </div> : <span className="text-xs text-slate-500">Reviewed {formatDate(review.reviewed_at)}</span>}
                </div>
              </article>
            );
          })}
        </div>
      ) : <div className="rounded-xl border border-slate-200 bg-white p-12 text-center"><Copy size={28} className="mx-auto text-slate-300" /><p className="mt-3 font-semibold text-slate-800">No potential matches here</p><p className="mt-1 text-sm text-slate-500">New candidates appear after students submit similar complaints.</p></div>}
    </div>
  );
}

function Summary({ label, value, icon }) {
  return <div className="rounded-xl border border-slate-200 bg-white p-4"><div className="flex items-center justify-between text-sm text-slate-500"><span>{label}</span><span className="text-blue-700">{icon}</span></div><p className="mt-2 text-2xl font-bold text-slate-900">{value}</p></div>;
}
