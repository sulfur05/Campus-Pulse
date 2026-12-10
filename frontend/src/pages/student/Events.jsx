import { useEffect, useMemo, useState } from "react";
import { CalendarDays, MapPin, Users, ExternalLink } from "lucide-react";
import { cancelEventRsvp, getEvents, getMyEventRsvps, rsvpToEvent } from "../../api/events";

const formatDate = (value) => new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

export default function Events() {
  const [items, setItems] = useState([]);
  const [mine, setMine] = useState([]);
  const [category, setCategory] = useState("");
  const [view, setView] = useState("upcoming");
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const [events, rsvps] = await Promise.all([
        view === "mine" ? getMyEventRsvps() : getEvents({ include_past: view === "past", ...(category ? { category } : {}) }),
        getMyEventRsvps(),
      ]);
      setItems(events);
      setMine(rsvps);
      setError("");
    } catch (err) { setError(err.message); }
  };
  useEffect(() => { load(); }, [view, category]);

  const categories = useMemo(() => [...new Set(items.map((event) => event.category))].sort(), [items]);
  const rsvpIds = new Set(mine.map((event) => event.id));

  const toggleRsvp = async (event) => {
    setBusy(event.id); setError("");
    try {
      if (rsvpIds.has(event.id)) await cancelEventRsvp(event.id);
      else await rsvpToEvent(event.id);
      await load();
    } catch (err) { setError(err.message); }
    finally { setBusy(null); }
  };

  return <section className="space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-sm font-semibold uppercase tracking-wide text-blue-700">Campus life</p><h1 className="mt-1 text-3xl font-bold text-slate-900">Events</h1><p className="mt-2 text-slate-600">Find something happening on campus and save your spot.</p></div>
      <div className="flex gap-2">
        <select value={view} onChange={(e) => setView(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"><option value="upcoming">Upcoming</option><option value="mine">My RSVPs</option><option value="past">Past events</option></select>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"><option value="">All categories</option>{categories.map((item) => <option key={item}>{item}</option>)}</select>
      </div>
    </header>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {!items.length ? <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center"><CalendarDays className="mx-auto text-slate-400"/><p className="mt-3 font-semibold text-slate-800">No events found</p><p className="mt-1 text-sm text-slate-500">Try another filter or check back later.</p></div> :
      <div className="grid gap-4 md:grid-cols-2">{items.map((event) => <article key={event.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3"><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">{event.category}</span><span className="flex items-center gap-1 text-xs text-slate-500"><Users size={14}/>{event.rsvp_count} going</span></div>
        <h2 className="mt-4 text-xl font-bold text-slate-900">{event.title}</h2><p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm text-slate-600">{event.description}</p>
        <div className="mt-4 space-y-2 text-sm text-slate-600"><p className="flex gap-2"><CalendarDays size={16}/><span>{formatDate(event.starts_at)} – {formatDate(event.ends_at)}</span></p><p className="flex gap-2"><MapPin size={16}/><span>{event.location || "Online"}{event.location && event.online_url ? " · Online option" : ""}</span></p><p className="text-xs text-slate-500">Organized by {event.organizer}</p></div>
        <div className="mt-5 flex flex-wrap gap-2">{(view === "upcoming" || view === "mine") && event.status !== "cancelled" && <button disabled={busy === event.id} onClick={() => toggleRsvp(event)} className={`rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 ${rsvpIds.has(event.id) ? "bg-slate-700 hover:bg-slate-800" : "bg-blue-700 hover:bg-blue-800"}`}>{busy === event.id ? "Saving…" : rsvpIds.has(event.id) ? "Cancel RSVP" : "RSVP"}</button>}{event.registration_url && <a href={event.registration_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">Registration link <ExternalLink size={14}/></a>}{event.online_url && <a href={event.online_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">Join online <ExternalLink size={14}/></a>}</div>
      </article>)}</div>}
  </section>;
}
