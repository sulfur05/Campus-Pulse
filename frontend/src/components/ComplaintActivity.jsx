import { useCallback, useEffect, useState } from "react";
import { FileText, MessageSquare, Paperclip, Send, Upload, Clock3 } from "lucide-react";
import {
  addComplaintComment,
  getComplaintAttachments,
  getComplaintComments,
  getComplaintHistory,
  uploadComplaintAttachments,
} from "../api/complaints";
import { downloadFile } from "../api/client";

function formatDate(value) {
  return value ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "";
}

export default function ComplaintActivity({ complaintId, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  const [history, setHistory] = useState([]);
  const [comments, setComments] = useState([]);
  const [attachments, setAttachments] = useState([]);
  const [comment, setComment] = useState("");
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const loadActivity = useCallback(async () => {
    const [historyResult, commentsResult, attachmentsResult] = await Promise.allSettled([
      getComplaintHistory(complaintId),
      getComplaintComments(complaintId),
      getComplaintAttachments(complaintId),
    ]);
    if (historyResult.status === "fulfilled") setHistory(historyResult.value);
    if (commentsResult.status === "fulfilled") setComments(commentsResult.value);
    if (attachmentsResult.status === "fulfilled") setAttachments(attachmentsResult.value);
  }, [complaintId]);

  useEffect(() => { if (open) loadActivity(); }, [loadActivity, open]);

  const submitComment = async (event) => {
    event.preventDefault();
    if (!comment.trim()) return;
    setBusy(true);
    setError("");
    try {
      const created = await addComplaintComment(complaintId, comment.trim());
      setComments((items) => [...items, created]);
      setComment("");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const submitFiles = async (event) => {
    event.preventDefault();
    if (!files.length) return;
    const formElement = event.currentTarget;
    setBusy(true);
    setError("");
    try {
      const created = await uploadComplaintAttachments(complaintId, files);
      setAttachments((items) => [...items, ...created]);
      setFiles([]);
      formElement.reset();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <button type="button" onClick={() => setOpen((value) => !value)} className="flex w-full items-center gap-2 text-left">
        <Clock3 size={18} className="text-blue-700" />
        <h2 className="flex-1 font-bold text-slate-900">Updates and discussion</h2>
        <span className="text-xs font-medium text-slate-500">{open ? "Hide" : "Show"}</span>
      </button>

      {open && <div className="space-y-5">
      <div>
        <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800"><Clock3 size={15} /> Status history</h3>
        {history.length ? <ol className="space-y-3 border-l-2 border-blue-100 pl-4">
          {history.map((item) => (
            <li key={item.id} className="relative text-sm">
              <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-blue-600" />
              <p className="font-semibold text-slate-800">{item.old_status ? `${item.old_status} → ${item.new_status}` : item.new_status}</p>
              <p className="mt-0.5 text-xs text-slate-500">{formatDate(item.created_at)} · {item.updater_name || "System"}</p>
              {item.remarks && <p className="mt-1 text-sm text-slate-600">{item.remarks}</p>}
            </li>
          ))}
        </ol> : <p className="text-sm text-slate-500">No status history recorded yet.</p>}
      </div>

      <div className="border-t border-slate-100 pt-4">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800"><MessageSquare size={15} /> Comments</h3>
        <div className="space-y-3">
          {comments.map((item) => (
            <article key={item.id} className="rounded-lg bg-slate-50 p-3">
              <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-500">
                <span className="font-semibold text-slate-700">{item.author_name} · {item.author_role}</span><span>{formatDate(item.created_at)}</span>
              </div>
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{item.body}</p>
            </article>
          ))}
          {!comments.length && <p className="text-sm text-slate-500">No comments yet.</p>}
        </div>
        <form onSubmit={submitComment} className="mt-3 flex gap-2">
          <input value={comment} onChange={(event) => setComment(event.target.value)} maxLength={5000} placeholder="Add a comment or update..." className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none" />
          <button disabled={busy || !comment.trim()} className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"><Send size={14} /> Post</button>
        </form>
      </div>

      <div className="border-t border-slate-100 pt-4">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800"><Paperclip size={15} /> Attachments</h3>
        <ul className="space-y-2">
          {attachments.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 px-3 py-2 text-sm">
              <span className="flex min-w-0 items-center gap-2 truncate text-slate-700"><FileText size={15} className="shrink-0 text-slate-400" />{item.original_filename}</span>
              <button type="button" onClick={() => downloadFile(`/complaints/${complaintId}/attachments/${item.id}/download`, item.original_filename).catch((err) => setError(err.message))} className="text-xs font-semibold text-blue-700 hover:underline">Download</button>
            </li>
          ))}
          {!attachments.length && <li className="text-sm text-slate-500">No attachments.</li>}
        </ul>
        <form onSubmit={submitFiles} className="mt-3 flex flex-wrap items-center gap-2">
          <input type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.webp" onChange={(event) => setFiles(Array.from(event.target.files || []))} className="min-w-0 flex-1 text-xs text-slate-600" />
          <button disabled={busy || !files.length} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50"><Upload size={14} /> Upload</button>
        </form>
        <p className="mt-1 text-[11px] text-slate-400">PDF, PNG, JPG, or WEBP · up to 8 MB each</p>
      </div>

      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      </div>}
    </section>
  );
}
