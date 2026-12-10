import { useState } from "react";
import { useNavigate } from "react-router-dom";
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
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-sea">Make a difference</p>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-[-0.035em] text-ink">Report a campus issue</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Our AI engine will automatically categorize your report, route it to the right department, and check for duplicate incidents.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_32px_rgba(28,36,52,0.035)] sm:p-7">
        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-deep-blue">
            Issue Title
          </label>
          <input
            type="text"
            required
            placeholder="e.g., Wi-Fi is not working near reading hall"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-ink placeholder:text-slate-400 focus:border-sea focus:outline-none focus:ring-2 focus:ring-blue-200"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-deep-blue">Attachments <span className="font-normal normal-case text-muted">(Optional)</span></label>
          <input type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.webp" onChange={(e) => setFiles(Array.from(e.target.files || []))} className="w-full text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-deep-blue hover:file:bg-blue-100" />
          <p className="mt-1.5 text-xs text-muted">PDF, PNG, JPG, or WEBP · up to 8 MB each · maximum 5 files</p>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-deep-blue">
            Campus Location
          </label>
          <select
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-ink focus:border-sea focus:outline-none focus:ring-2 focus:ring-blue-200"
          >
            {locations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-deep-blue">
            Detailed Description
          </label>
          <textarea
            rows={4}
            required
            placeholder="Describe what happened, when it started, and any specific room or equipment numbers..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm leading-6 text-ink placeholder:text-slate-400 focus:border-sea focus:outline-none focus:ring-2 focus:ring-blue-200"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-accent py-3.5 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:cursor-wait disabled:opacity-55"
        >
          {submitting ? "Analyzing & Submitting Report..." : "Submit Complaint"}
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
