
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  MapPin,
  CalendarDays,
  UserRound,
  Building2,
  Tag,
  AlertCircle,
  Clock3,
  CheckCircle2,
  FileText,
  Link2,
  Save,
  LoaderCircle,
} from "lucide-react";

import {
  getComplaintById,
  updateComplaintStatus,
  assignComplaint,
  getComplaintAssignments,
} from "../../api/adminComplaints";
import ComplaintActivity from "../../components/ComplaintActivity";

import AdminStatusBadge from "../../components/admin/AdminStatusBadge";

const STATUSES = [
  "Received",
  "Under Review",
  "In Progress",
  "Resolved",
  "Rejected",
];

const PRIORITY_STYLES = {
  Critical: "bg-red-50 text-red-700 border-red-200",
  High: "bg-orange-50 text-orange-700 border-orange-200",
  Medium: "bg-amber-50 text-amber-700 border-amber-200",
  Low: "bg-slate-100 text-slate-600 border-slate-200",
};

function formatDate(date) {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function InfoItem({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <div className="p-2 rounded-lg bg-slate-100 text-slate-500">
        <Icon size={17} />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-slate-500">{label}</p>
        <p className="text-sm font-semibold text-slate-800 mt-1 break-words">
          {value || "Not available"}
        </p>
      </div>
    </div>
  );
}

export default function ComplaintDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [newStatus, setNewStatus] = useState("");
  const [remarks, setRemarks] = useState("");
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [updateError, setUpdateError] = useState("");
  const [assignmentHistory, setAssignmentHistory] = useState([]);
  const [department, setDepartment] = useState("");
  const [assignee, setAssignee] = useState("");
  const [assignmentBusy, setAssignmentBusy] = useState(false);
  const [assignmentMessage, setAssignmentMessage] = useState("");

  async function loadComplaint() {
    try {
      setLoading(true);
      setError("");

      const data = await getComplaintById(id);
      setComplaint(data);
      setNewStatus(data.status || "Received");
      setDepartment(data.department || "");
      const history = await getComplaintAssignments(id).catch(() => []);
      setAssignmentHistory(history);
      setAssignee(history[0]?.assignee || "");
    } catch (err) {
      setError(err.message || "Unable to load complaint details.");
    } finally {
      setLoading(false);
    }
  }

  async function handleAssignment(e) {
    e.preventDefault();
    try {
      setAssignmentBusy(true);
      setAssignmentMessage("");
      const record = await assignComplaint(id, { department, assignee });
      setAssignmentHistory((history) => [record, ...history]);
      setComplaint((current) => ({ ...current, department: record.department }));
      setAssignmentMessage("Assignment saved.");
    } catch (err) {
      setUpdateError(err.message || "Could not save assignment.");
    } finally {
      setAssignmentBusy(false);
    }
  }

  useEffect(() => {
    loadComplaint();
  }, [id]);

  async function handleStatusUpdate(e) {
    e.preventDefault();

    if (!complaint || newStatus === complaint.status) return;

    try {
      setSaving(true);
      setUpdateError("");
      setSuccessMessage("");

      const updated = await updateComplaintStatus(
        id,
        newStatus,
        remarks.trim()
      );

      setComplaint(updated);
      setNewStatus(updated.status);
      setRemarks("");
      setSuccessMessage("Complaint status updated successfully.");
    } catch (err) {
      setUpdateError(err.message || "Could not update complaint status.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
        <LoaderCircle className="animate-spin mx-auto text-blue-600 mb-3" size={28} />
        <p className="text-sm text-slate-500">Loading complaint details...</p>
      </div>
    );
  }

  if (error || !complaint) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
        <AlertCircle className="mx-auto text-red-400 mb-3" size={32} />
        <h2 className="font-semibold text-slate-900">
          Unable to load complaint
        </h2>
        <p className="text-sm text-slate-500 mt-2">
          {error || "Complaint not found."}
        </p>
        <button
          onClick={() => navigate("/admin/complaints")}
          className="mt-5 px-4 py-2 bg-blue-700 text-white rounded-lg text-sm font-medium"
        >
          Back to Complaints
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* Back Navigation */}
      <button
        onClick={() => navigate("/admin/complaints")}
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-blue-700 transition"
      >
        <ArrowLeft size={17} />
        Back to All Complaints
      </button>

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
            <span className="font-mono font-semibold text-slate-700">
              #{complaint.id}
            </span>
            <span>•</span>
            <span>Submitted {formatDate(complaint.created_at)}</span>
          </div>

          <h1 className="text-2xl font-bold text-slate-900">
            {complaint.title}
          </h1>

          <p className="text-sm text-slate-500 mt-1">
            Review complaint information and manage its resolution.
          </p>
        </div>

        <AdminStatusBadge status={complaint.status} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

        {/* Main Complaint Information */}
        <div className="xl:col-span-2 space-y-6">

          {/* Description */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
            <div className="flex items-center gap-2 mb-4">
              <FileText size={19} className="text-blue-700" />
              <h2 className="font-bold text-slate-900">
                Complaint Description
              </h2>
            </div>

            <p className="text-sm text-slate-600 leading-7">
              {complaint.description || "No description provided."}
            </p>
          </section>

          <ComplaintActivity key={`${complaint.id}-${complaint.updated_at}`} complaintId={complaint.id} defaultOpen />

          {/* Complaint Information */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
            <h2 className="font-bold text-slate-900 mb-5">
              Complaint Information
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <InfoItem
                icon={UserRound}
                label="Student ID"
                value={complaint.student_id}
              />

              <InfoItem
                icon={MapPin}
                label="Location"
                value={complaint.location}
              />

              <InfoItem
                icon={Tag}
                label="Category"
                value={complaint.category}
              />

              <InfoItem
                icon={Building2}
                label="Assigned Department"
                value={complaint.department}
              />

              <InfoItem
                icon={CalendarDays}
                label="Submitted On"
                value={formatDate(complaint.created_at)}
              />

              <InfoItem
                icon={Clock3}
                label="Last Updated"
                value={formatDate(complaint.updated_at)}
              />
            </div>
          </section>

          {/* Additional Information */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
            <h2 className="font-bold text-slate-900 mb-4">
              Additional Information
            </h2>

            <div className="flex flex-wrap gap-3">
              <span className={`inline-flex items-center px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                PRIORITY_STYLES[complaint.priority] || PRIORITY_STYLES.Low
              }`}>
                {complaint.priority || "Priority unavailable"} Priority
              </span>

              {complaint.incident_id != null && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold">
                  <Link2 size={13} />
                  Linked Incident #{complaint.incident_id}
                </span>
              )}
            </div>

            {complaint.confidence != null && (
              <p className="text-xs text-slate-500 mt-4">
                AI classification confidence:{" "}
                <strong className="text-slate-700">
                  {(Number(complaint.confidence) * 100).toFixed(0)}%
                </strong>
              </p>
            )}
          </section>
        </div>

        {/* Admin Actions */}
        <div className="space-y-6">

          <section className="bg-white rounded-2xl border border-slate-200 p-5">
            <h2 className="font-bold text-slate-900 mb-4">Department and staff assignment</h2>
            <form onSubmit={handleAssignment} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Department</label>
                <input value={department} onChange={(e) => setDepartment(e.target.value)} required maxLength={100} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="e.g. IT Support" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Staff member (optional)</label>
                <input value={assignee} onChange={(e) => setAssignee(e.target.value)} maxLength={160} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="Name or staff email" />
              </div>
              <button disabled={assignmentBusy || !department.trim()} className="w-full rounded-lg bg-slate-900 px-3 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
                {assignmentBusy ? "Saving..." : "Save assignment"}
              </button>
              {assignmentMessage && <p className="text-xs text-emerald-700">{assignmentMessage}</p>}
              {assignmentHistory.length > 0 && <div className="border-t border-slate-100 pt-3 text-xs text-slate-500">
                <p className="mb-2 font-semibold text-slate-700">Assignment history</p>
                {assignmentHistory.map((item) => <p key={item.id} className="mb-1">{formatDate(item.created_at)} · {item.department}{item.assignee ? ` · ${item.assignee}` : ""}</p>)}
              </div>}
            </form>
          </section>

          {/* Status Update */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center gap-2 mb-4">
              <AlertCircle size={19} className="text-blue-700" />
              <h2 className="font-bold text-slate-900">
                Manage Complaint
              </h2>
            </div>

            <div className="mb-5">
              <p className="text-xs text-slate-500 mb-2">
                Current Status
              </p>
              <AdminStatusBadge status={complaint.status} />
            </div>

            <form onSubmit={handleStatusUpdate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-2">
                  Update Status
                </label>

                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-2">
                  Admin Remarks
                  <span className="font-normal text-slate-400"> (Optional)</span>
                </label>

                <textarea
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  rows={4}
                  placeholder="Add an update or resolution note..."
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm outline-none resize-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {updateError && (
                <p className="text-xs text-red-600">{updateError}</p>
              )}

              {successMessage && (
                <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                  {successMessage}
                </p>
              )}

              <button
                type="submit"
                disabled={saving || newStatus === complaint.status}
                className="w-full inline-flex items-center justify-center gap-2 bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white text-sm font-semibold py-3 rounded-xl transition"
              >
                {saving ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : (
                  <Save size={16} />
                )}
                {saving ? "Saving..." : "Update Status"}
              </button>
            </form>
          </section>

        </div>
      </div>
    </div>
  );
}
