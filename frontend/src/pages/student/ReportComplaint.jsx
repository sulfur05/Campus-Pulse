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
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Report a Campus Issue</h1>
        <p className="text-sm text-slate-500">
          Our AI engine will automatically categorize your report, route it to the right department, and check for duplicate incidents.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold uppercase text-slate-600 mb-1.5">
            Issue Title
          </label>
          <input
            type="text"
            required
            placeholder="e.g., Wi-Fi is not working near reading hall"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-slate-600 mb-1.5">Attachments <span className="font-normal normal-case text-slate-400">(Optional)</span></label>
          <input type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.webp" onChange={(e) => setFiles(Array.from(e.target.files || []))} className="w-full text-sm text-slate-600" />
          <p className="mt-1 text-xs text-slate-400">PDF, PNG, JPG, or WEBP · up to 8 MB each · maximum 5 files</p>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-slate-600 mb-1.5">
            Campus Location
          </label>
          <select
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            {locations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-slate-600 mb-1.5">
            Detailed Description
          </label>
          <textarea
            rows={4}
            required
            placeholder="Describe what happened, when it started, and any specific room or equipment numbers..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition disabled:opacity-50"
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
