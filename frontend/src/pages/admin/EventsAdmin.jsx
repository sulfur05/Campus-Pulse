import { useEffect, useState } from "react";
import { CalendarDays, CalendarPlus, ChevronLeft, ChevronRight, Users, X } from "lucide-react";
import { createEvent, getAdminEvents, getEventAttendees, updateEvent } from "../../api/events";

const blank = { title: "", description: "", category: "Workshop", starts_at: "", ends_at: "", location: "", online_url: "", organizer: "", registration_url: "", status: "draft" };
const localInput = (value) => { const date = new Date(value); return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
const dateKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export default function EventsAdmin() {
  const [events, setEvents] = useState([]); const [form, setForm] = useState(blank); const [editing, setEditing] = useState(null);
  const [attendees, setAttendees] = useState(null); const [error, setError] = useState(""); const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(() => dateKey(new Date()));
  const load = () => getAdminEvents().then(setEvents).catch((err) => setError(err.message));
  useEffect(() => { load(); }, []);
  const change = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const startEdit = (event) => { setEditing(event.id); setForm({ ...event, starts_at: localInput(event.starts_at), ends_at: localInput(event.ends_at), online_url: event.online_url || "", location: event.location || "", registration_url: event.registration_url || "" }); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const reset = () => { setEditing(null); setForm(blank); setPreview(false); };
  const submit = async (e) => { e.preventDefault(); setSaving(true); setError(""); const payload = { ...form, starts_at: new Date(form.starts_at).toISOString(), ends_at: new Date(form.ends_at).toISOString(), location: form.location || null, online_url: form.online_url || null, registration_url: form.registration_url || null };
    try { if (editing) await updateEvent(editing, payload); else await createEvent(payload); reset(); await load(); } catch (err) { setError(err.message); } finally { setSaving(false); }
  };
  const setStatus = async (event, status) => { setError(""); try { await updateEvent(event.id, { ...event, starts_at: new Date(event.starts_at).toISOString(), ends_at: new Date(event.ends_at).toISOString(), status }); await load(); } catch (err) { setError(err.message); } };
  const showAttendees = async (event) => { try { setAttendees({ event, people: await getEventAttendees(event.id) }); } catch (err) { setError(err.message); } };
  const monthStart = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1);
  const daysInMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0).getDate();
  const calendarOffset = (monthStart.getDay() + 6) % 7;
  const eventsByDate = new Map();
  events.forEach((event) => {
    const eventDate = new Date(event.starts_at);
    if (Number.isNaN(eventDate.getTime())) return;
    const key = dateKey(eventDate);
    eventsByDate.set(key, [...(eventsByDate.get(key) || []), event]);
  });
  const selectedDayEvents = eventsByDate.get(selectedDate) || [];
  const changeCalendarMonth = (offset) => {
    const nextMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + offset, 1);
    setCalendarMonth(nextMonth);
    setSelectedDate(dateKey(nextMonth));
  };

  return <section className="space-y-6">
    <header>
      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-sea">Campus life</p>
      <h1 className="mt-1 font-display text-3xl font-semibold tracking-[-0.035em] text-ink">Events</h1>
      <p className="mt-1 text-sm text-muted">Create and manage campus events.</p>
    </header>
    {error && <p role="alert" className="max-w-5xl rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
    <form onSubmit={submit} className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
      <div className="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">
        <span className="grid size-9 place-items-center rounded-xl bg-amber-50 text-amber-800"><CalendarPlus size={18}/></span>
        <div><h2 className="font-semibold text-ink">{editing ? "Edit event" : "Create an event"}</h2><p className="mt-0.5 text-xs text-muted">Add the key details students need to know.</p></div>
      </div>
      <div className="grid gap-x-5 gap-y-4 md:grid-cols-2">
        <label className="text-sm font-medium text-slate-700">Event title<input required minLength="3" maxLength="200" value={form.title} onChange={(e) => change("title", e.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"/></label>
        <label className="text-sm font-medium text-slate-700">Organizer<input required value={form.organizer} onChange={(e) => change("organizer", e.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"/></label>
        <label className="text-sm font-medium text-slate-700">Category<select value={form.category} onChange={(e) => change("category", e.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 outline-none focus:border-amber-500">{["Workshop", "Club event", "Talk", "Competition", "Sports", "Cultural", "Academic", "Other"].map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className="text-sm font-medium text-slate-700">Status<select value={form.status} onChange={(e) => change("status", e.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 capitalize outline-none focus:border-amber-500">{["draft", "published", "cancelled", "archived"].map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className="text-sm font-medium text-slate-700">Starts at<input required type="datetime-local" value={form.starts_at} onChange={(e) => change("starts_at", e.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"/></label>
        <label className="text-sm font-medium text-slate-700">Ends at<input required type="datetime-local" value={form.ends_at} onChange={(e) => change("ends_at", e.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"/></label>
        <label className="text-sm font-medium text-slate-700">Location<input value={form.location} onChange={(e) => change("location", e.target.value)} placeholder="Auditorium, block A…" className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"/></label>
        <label className="text-sm font-medium text-slate-700">Online meeting URL <span className="font-normal text-slate-400">(if online)</span><input type="url" value={form.online_url} onChange={(e) => change("online_url", e.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"/></label>
        <label className="text-sm font-medium text-slate-700 md:col-span-2">Description<textarea required rows="3" value={form.description} onChange={(e) => change("description", e.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"/></label>
        <label className="text-sm font-medium text-slate-700 md:col-span-2">Registration URL <span className="font-normal text-slate-400">(optional)</span><input type="url" value={form.registration_url} onChange={(e) => change("registration_url", e.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"/></label>
      </div>
      <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
        <button disabled={saving} className="rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-700 disabled:opacity-50">{saving ? "Saving…" : editing ? "Save changes" : "Create event"}</button>
        <button type="button" onClick={() => setPreview((value) => !value)} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50">{preview ? "Hide preview" : "Preview"}</button>
        {editing && <button type="button" onClick={reset} className="rounded-lg px-4 py-2.5 text-sm text-slate-500 hover:bg-slate-50">Cancel edit</button>}
      </div>
    </form>
    <aside className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <div><h2 className="font-semibold text-ink">Event calendar</h2><p className="mt-0.5 text-xs text-muted">Browse scheduled events</p></div>
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Previous month" onClick={() => changeCalendarMonth(-1)} className="grid size-8 place-items-center rounded-lg text-slate-600 hover:bg-slate-50"><ChevronLeft size={17}/></button>
          <button type="button" aria-label="Next month" onClick={() => changeCalendarMonth(1)} className="grid size-8 place-items-center rounded-lg text-slate-600 hover:bg-slate-50"><ChevronRight size={17}/></button>
        </div>
      </div>
      <p className="mt-4 text-sm font-semibold text-slate-700">{calendarMonth.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</p>
      <div className="mt-3 grid grid-cols-7 text-center text-[11px] font-medium text-slate-400">{["M", "T", "W", "T", "F", "S", "S"].map((day, index) => <span key={`${day}-${index}`} className="py-2">{day}</span>)}</div>
      <div className="grid grid-cols-7 gap-y-1">
        {Array.from({ length: calendarOffset }, (_, index) => <span key={`empty-${index}`} />)}
        {Array.from({ length: daysInMonth }, (_, index) => {
          const day = index + 1;
          const key = dateKey(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), day));
          const hasEvents = Boolean(eventsByDate.get(key)?.length);
          const selected = selectedDate === key;
          return <button key={key} type="button" onClick={() => setSelectedDate(key)} aria-pressed={selected} className={`relative mx-auto grid size-9 place-items-center rounded-full text-sm transition ${selected ? "bg-amber-600 font-semibold text-white" : "text-slate-700 hover:bg-slate-100"}`}>
            {day}{hasEvents && <span className={`absolute bottom-1 h-1 w-1 rounded-full ${selected ? "bg-white" : "bg-amber-600"}`} />}
          </button>;
        })}
      </div>
      <div className="mt-4 border-t border-slate-100 pt-4">
        <p className="text-xs font-semibold text-slate-700">{new Date(`${selectedDate}T00:00:00`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" })}</p>
        {selectedDayEvents.length ? <ul className="mt-2 space-y-2">{selectedDayEvents.map((event) => <li key={event.id} className="rounded-lg bg-slate-50 px-3 py-2.5"><p className="text-sm font-medium text-ink">{event.title}</p><p className="mt-0.5 text-xs text-slate-500">{new Date(event.starts_at).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })} · {event.category}</p></li>)}</ul> : <p className="mt-2 text-xs leading-5 text-slate-500">No events scheduled for this day.</p>}
      </div>
      <div className="mt-4 flex items-center gap-2 text-[11px] text-slate-500"><CalendarDays size={14} className="text-amber-700"/> Dots mark scheduled events</div>
    </aside>
    </div>
    {preview && <article className="max-w-5xl rounded-2xl border border-slate-200 bg-white p-5"><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-sea">Student preview</p><span className="mt-3 inline-block rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900">{form.category || "Category"}</span><h2 className="mt-3 text-xl font-semibold text-ink">{form.title || "Event title"}</h2><p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{form.description || "Event description will appear here."}</p><p className="mt-3 text-sm text-slate-600">{form.starts_at ? new Date(form.starts_at).toLocaleString("en-IN") : "Start time"} · {form.location || (form.online_url ? "Online" : "Location")}</p><p className="mt-1 text-xs text-slate-500">Organized by {form.organizer || "Organizer"}</p></article>}
    <div className="space-y-3">
      {events.map((event) => <article key={event.id} className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200/80 bg-white p-4 sm:flex-row sm:items-center">
        <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="truncate font-semibold text-ink">{event.title}</h2><span className={`rounded-full px-2.5 py-1 text-[11px] font-medium capitalize ${event.status === "published" ? "bg-emerald-50 text-emerald-800" : event.status === "cancelled" ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-600"}`}>{event.status}</span></div><p className="mt-1 text-sm text-slate-500">{event.category} · {new Date(event.starts_at).toLocaleString("en-IN")} · {event.rsvp_count} RSVPs</p></div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => showAttendees(event)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"><Users size={15}/> Attendees</button>
          <button onClick={() => startEdit(event)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">Edit</button>
          {event.status === "draft" && <button onClick={() => setStatus(event, "published")} className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-800">Publish</button>}
          {event.status === "published" && <button onClick={() => setStatus(event, "cancelled")} className="rounded-lg border border-rose-200 px-3 py-2 text-sm text-rose-700 hover:bg-rose-50">Cancel event</button>}
          {["cancelled", "published"].includes(event.status) && <button onClick={() => setStatus(event, "archived")} className="rounded-lg px-3 py-2 text-sm text-slate-500 hover:bg-slate-50">Archive</button>}
        </div>
      </article>)}
    </div>
    {attendees && <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-950/40 p-4" onClick={() => setAttendees(null)}><div role="dialog" aria-modal="true" className="max-h-[80vh] w-full max-w-lg overflow-auto rounded-2xl bg-white p-5" onClick={(e) => e.stopPropagation()}><div className="flex items-center justify-between"><h2 className="text-lg font-bold">RSVPs · {attendees.event.title}</h2><button aria-label="Close" onClick={() => setAttendees(null)}><X/></button></div><p className="mt-1 text-sm text-slate-500">{attendees.people.length} attendees</p><ul className="mt-4 divide-y">{attendees.people.map((person) => <li key={person.id} className="py-3"><p className="font-medium">{person.student_name}</p><p className="text-sm text-slate-500">{person.student_email}</p></li>)}</ul>{!attendees.people.length && <p className="py-6 text-center text-sm text-slate-500">No RSVPs yet.</p>}</div></div>}
  </section>;
}
