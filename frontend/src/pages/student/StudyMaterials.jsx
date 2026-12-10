import { useEffect, useState } from "react";
import { Bookmark, Download, FileText, Search, ShieldAlert, ThumbsUp, Upload, X } from "lucide-react";
import {
  bookmarkMaterial, deleteStudyMaterial, downloadStudyMaterial,
  getMyStudyMaterials, getSavedStudyMaterials, getStudyMaterials, markMaterialHelpful,
  removeMaterialBookmark, removeMaterialHelpful, reportStudyMaterial, uploadStudyMaterial,
} from "../../api/studyMaterials";

const types = [["notes", "Notes"], ["study_guide", "Study guide"], ["practice_questions", "Practice questions"], ["reference", "Reference"], ["other", "Other"]];
const prettyType = (value) => types.find(([key]) => key === value)?.[1] || value;
const sizeLabel = (bytes) => bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

export default function StudyMaterials() {
  const [tab, setTab] = useState("browse"); const [items, setItems] = useState([]); const [search, setSearch] = useState("");
  const [course, setCourse] = useState(""); const [semester, setSemester] = useState(""); const [subject, setSubject] = useState(""); const [kind, setKind] = useState(""); const [sort, setSort] = useState("newest");
  const [formOpen, setFormOpen] = useState(false); const [reporting, setReporting] = useState(null); const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [notice, setNotice] = useState("");

  const load = async () => {
    setError("");
    try {
      if (tab === "browse") setItems(await getStudyMaterials({ search, course, semester, subject, material_type: kind, sort }));
      else if (tab === "mine") setItems(await getMyStudyMaterials());
      else setItems(await getSavedStudyMaterials());
    } catch (err) { setError(err.message); }
  };
  useEffect(() => { load(); }, [tab, search, course, semester, subject, kind, sort]);

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError(""); setNotice("");
    const form = new FormData(e.currentTarget);
    try { await uploadStudyMaterial(form); setFormOpen(false); setTab("mine"); setItems(await getMyStudyMaterials()); setNotice("Study material uploaded."); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };
  const toggle = async (item, field) => {
    setError(""); try {
      const active = field === "helpful" ? item.is_helpful : item.is_bookmarked;
      if (field === "helpful") active ? await removeMaterialHelpful(item.id) : await markMaterialHelpful(item.id);
      else active ? await removeMaterialBookmark(item.id) : await bookmarkMaterial(item.id);
      await load();
    } catch (err) { setError(err.message); }
  };
  const remove = async (item) => { setBusy(true); try { await deleteStudyMaterial(item.id); await load(); } catch (err) { setError(err.message); } finally { setBusy(false); } };
  const sendReport = async (e) => { e.preventDefault(); setBusy(true); setError(""); const data = new FormData(e.currentTarget); try { await reportStudyMaterial(reporting.id, { reason: data.get("reason"), details: data.get("details") || null }); setReporting(null); setNotice("Report sent to campus moderators."); } catch (err) { setError(err.message); } finally { setBusy(false); } };

  const tabs = [["browse", "Browse library"], ["mine", "My uploads"], ["saved", "Saved"]];
  return <section className="space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold uppercase tracking-wide text-blue-700">Learning resources</p><h1 className="mt-1 text-3xl font-bold text-slate-900">Study materials</h1><p className="mt-2 text-slate-600">Share notes and find resources for your courses.</p></div><button onClick={() => setFormOpen((value) => !value)} className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white"><Upload size={16}/> Upload PDF</button></header>
    {notice && <div className="flex justify-between rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800"><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Dismiss"><X size={16}/></button></div>}
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <nav className="flex gap-1 rounded-xl bg-slate-100 p-1">{tabs.map(([id, label]) => <button key={id} onClick={() => { setTab(id); setNotice(""); }} className={`rounded-lg px-4 py-2 text-sm font-semibold ${tab === id ? "bg-white text-blue-800 shadow-sm" : "text-slate-600"}`}>{label}</button>)}</nav>
    {formOpen && <form onSubmit={submit} className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 md:grid-cols-2"><div className="flex items-center justify-between md:col-span-2"><h2 className="text-lg font-bold">Upload a study resource</h2><button type="button" onClick={() => setFormOpen(false)} aria-label="Close"><X size={19}/></button></div>
      <label className="text-sm font-medium">Title<input name="title" required minLength="3" maxLength="180" placeholder="Data structures midterm notes" className="mt-1 w-full rounded-lg border p-2.5"/></label>
      <label className="text-sm font-medium">Course or program<input name="course" required minLength="2" maxLength="120" placeholder="B.Tech CSE" className="mt-1 w-full rounded-lg border p-2.5"/></label>
      <label className="text-sm font-medium">Semester<input name="semester" required maxLength="40" placeholder="Semester 3" className="mt-1 w-full rounded-lg border p-2.5"/></label>
      <label className="text-sm font-medium">Subject<input name="subject" required minLength="2" maxLength="120" placeholder="Data Structures" className="mt-1 w-full rounded-lg border p-2.5"/></label>
      <label className="text-sm font-medium">Resource type<select name="material_type" className="mt-1 w-full rounded-lg border bg-white p-2.5">{types.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label className="text-sm font-medium">PDF file<input name="file" required type="file" accept="application/pdf,.pdf" className="mt-1 block w-full rounded-lg border p-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5"/><span className="mt-1 block text-xs text-slate-500">PDF only, up to 20 MB.</span></label>
      <label className="text-sm font-medium md:col-span-2">Description<textarea name="description" required minLength="10" maxLength="5000" rows="3" placeholder="What does this resource cover?" className="mt-1 w-full rounded-lg border p-2.5"/></label>
      <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900 md:col-span-2">Upload material you have permission to share. Avoid personal information and restricted exam content.</p>
      <button disabled={busy} className="w-fit rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Uploading…" : "Publish resource"}</button>
    </form>}
    {tab === "browse" && <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-3 md:grid-cols-6"><label className="relative md:col-span-2"><Search size={17} className="absolute left-3 top-3 text-slate-400"/><input aria-label="Search resources" placeholder="Search title or subject…" value={search} onChange={(e) => setSearch(e.target.value)} className="w-full rounded-lg border py-2.5 pl-9 pr-3 text-sm"/></label><input aria-label="Filter course" placeholder="Course" value={course} onChange={(e) => setCourse(e.target.value)} className="rounded-lg border px-3 py-2 text-sm"/><input aria-label="Filter semester" placeholder="Semester" value={semester} onChange={(e) => setSemester(e.target.value)} className="rounded-lg border px-3 py-2 text-sm"/><input aria-label="Filter subject" placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} className="rounded-lg border px-3 py-2 text-sm"/><select aria-label="Resource type and sort" value={`${kind}|${sort}`} onChange={(e) => { const [a, b] = e.target.value.split("|"); setKind(a); setSort(b); }} className="rounded-lg border bg-white px-3 py-2 text-sm"><option value="|newest">Newest</option><option value="|helpful">Most helpful</option>{types.map(([value, label]) => <option key={value} value={`${value}|newest`}>{label}</option>)}</select></div>}
    <div className="grid gap-4 md:grid-cols-2">{items.map((item) => <article key={item.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start gap-3"><span className="rounded-xl bg-red-50 p-3 text-red-700"><FileText size={22}/></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">{prettyType(item.material_type)}</span>{item.status !== "active" && <span className="rounded-full bg-slate-100 px-2 py-1 text-xs capitalize text-slate-600">{item.status}</span>}</div><h2 className="mt-2 text-lg font-bold text-slate-900">{item.title}</h2><p className="mt-1 text-sm text-slate-600">{item.course} · {item.semester} · {item.subject}</p></div></div><p className="mt-3 line-clamp-3 whitespace-pre-wrap text-sm text-slate-600">{item.description}</p><p className="mt-3 text-xs text-slate-500">{item.original_filename} · {sizeLabel(item.size_bytes)} · Uploaded by {item.uploader_name}</p><div className="mt-4 flex flex-wrap gap-2"><button onClick={() => downloadStudyMaterial(item).catch((err) => setError(err.message))} className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white"><Download size={15}/> Download PDF</button>{item.status === "active" && <><button onClick={() => toggle(item, "helpful")} className={`inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm ${item.is_helpful ? "border-blue-300 bg-blue-50 text-blue-800" : "text-slate-700"}`}><ThumbsUp size={15}/>{item.helpful_count} Helpful</button><button aria-label="Save resource" onClick={() => toggle(item, "bookmark")} className={`rounded-lg border px-3 py-2 ${item.is_bookmarked ? "border-amber-300 bg-amber-50 text-amber-800" : "text-slate-600"}`}><Bookmark size={16} fill={item.is_bookmarked ? "currentColor" : "none"}/></button>{!item.is_owner && <button onClick={() => setReporting(item)} className="rounded-lg border px-3 py-2 text-slate-600" aria-label="Report resource"><ShieldAlert size={16}/></button>}</>}{tab === "mine" && item.status === "active" && <button disabled={busy} onClick={() => remove(item)} className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-700">Remove upload</button>}</div></article>)}</div>
    {!items.length && <div className="rounded-2xl border border-dashed p-12 text-center text-slate-500">{tab === "mine" ? "You haven’t uploaded any materials yet." : tab === "saved" ? "Your saved resources will appear here." : "No resources match these filters yet."}</div>}
    {reporting && <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/40 p-4"><form onSubmit={sendReport} className="w-full max-w-md rounded-2xl bg-white p-5"><div className="flex justify-between"><h2 className="font-bold">Report resource</h2><button type="button" onClick={() => setReporting(null)} aria-label="Close"><X/></button></div><p className="mt-1 text-sm text-slate-600">{reporting.title}</p><select name="reason" className="mt-4 w-full rounded-lg border p-2.5"><option value="incorrect">Incorrect or misleading</option><option value="copyright">Shared without permission</option><option value="inappropriate">Inappropriate content</option><option value="spam">Spam</option><option value="other">Other</option></select><textarea name="details" maxLength="1000" rows="3" placeholder="Additional details (optional)" className="mt-3 w-full rounded-lg border p-2.5"/><button disabled={busy} className="mt-3 rounded-lg bg-red-700 px-4 py-2.5 text-sm font-semibold text-white">Send report</button></form></div>}
  </section>;
}
