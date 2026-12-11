import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Upload } from "lucide-react";
import { submitComplaint, uploadComplaintAttachments } from "../../api/complaints";
import ComplaintResultModal from "../../components/student/ComplaintResultModal";

export default function ReportComplaint() {
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("Block A - Reading Hall");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState(null);
  const [error, setError] = useState("");
  const [files, setFiles] = useState([]);

  const locations = [
    "Block A - Reading Hall",
    "Academic Block B",
    "Main Auditorium",
    "Central Library",
    "Hostel 1",
    "Hostel 2",
    "Cafeteria & Common Area",
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const result = await submitComplaint({
        title,
        location,
        description,
      });
      setSubmittedResult(result);
      setTitle("");
      setDescription("");
      if (files.length) {
        try {
          await uploadComplaintAttachments(result.id, files);
          setFiles([]);
        } catch (uploadError) {
          setError(`Complaint submitted, but its attachments could not be uploaded: ${uploadError.message}`);
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="max-w-2xl">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-sea">Make a difference</p>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-[-0.035em] text-ink sm:text-4xl">Report a campus issue</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Tell us what happened. We’ll route your report to the right team and check for similar issues.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_32px_rgba(28,36,52,0.035)] sm:space-y-6 sm:p-7">
        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="issue-title" className="mb-1.5 block text-sm font-semibold text-ink">Issue title</label>
            <input
              id="issue-title"
              type="text"
              required
              placeholder="e.g., Wi-Fi not working in the reading hall"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-ink placeholder:text-slate-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-200"
            />
          </div>

          <div>
            <label htmlFor="campus-location" className="mb-1.5 block text-sm font-semibold text-ink">Campus location</label>
            <select
              id="campus-location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-ink focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-200"
            >
              {locations.map((loc) => <option key={loc} value={loc}>{loc}</option>)}
            </select>
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-sm font-semibold text-ink">Attachments <span className="font-normal text-muted">(optional)</span></p>
          <input id="issue-attachments" type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.webp" onChange={(e) => setFiles(Array.from(e.target.files || []))} className="peer sr-only" />
          <label htmlFor="issue-attachments" className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-3 transition hover:border-amber-400 hover:bg-amber-50/50 peer-focus-visible:ring-2 peer-focus-visible:ring-amber-300">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-amber-100 text-amber-800"><Upload size={18} /></span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-ink">{files.length ? `${files.length} file${files.length === 1 ? "" : "s"} selected` : "Add photos or documents"}</span>
              <span className="mt-0.5 block text-xs text-muted">PDF, PNG, JPG, or WEBP · up to 8 MB each · max 5 files</span>
            </span>
            <span className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-deep-blue">Browse</span>
          </label>
        </div>

        <div>
          <label htmlFor="issue-description" className="mb-1.5 block text-sm font-semibold text-ink">What happened?</label>
          <textarea
            id="issue-description"
            rows={4}
            required
            placeholder="Include when it started and any useful details, such as a room or equipment number."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm leading-6 text-ink placeholder:text-slate-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-200"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-accent py-3.5 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:cursor-wait disabled:opacity-55"
        >
          {submitting ? "Analyzing and submitting…" : <span className="inline-flex items-center justify-center gap-2">Submit report <ArrowRight size={16} /></span>}
        </button>
      </form>

      <ComplaintResultModal
        complaint={submittedResult}
        onClose={() => setSubmittedResult(null)}
        onViewAll={() => navigate("/student/complaints")}
      />
    </div>
  );
}
