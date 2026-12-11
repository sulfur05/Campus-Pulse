import { useEffect, useMemo, useState } from "react";
import { CalendarDays, MapPin, Users, ExternalLink, ArrowRight } from "lucide-react";
import { cancelEventRsvp, getEvents, getMyEventRsvps, rsvpToEvent } from "../../api/events";

const formatDate = (value) => new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

export default function Events() {
  const [items, setItems] = useState([]);
  const [mine, setMine] = useState([]);
  const [category, setCategory] = useState("");
  const [view, setView] = useState("upcoming");
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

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
    finally { setLoading(false); }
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

  return <section className="mx-auto max-w-6xl space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-sea">Campus life</p><h1 className="mt-1 font-display text-3xl font-semibold tracking-[-0.035em] text-ink">Events</h1><p className="mt-2 text-sm leading-6 text-muted">Find something happening on campus and save your spot.</p></div>
      <div className="flex gap-2">
        <select aria-label="Event view" value={view} onChange={(e) => setView(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-ink focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-200"><option value="upcoming">Upcoming</option><option value="mine">My RSVPs</option><option value="past">Past events</option></select>
        <select aria-label="Filter by event category" value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-ink focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-200"><option value="">All categories</option>{categories.map((item) => <option key={item}>{item}</option>)}</select>
      </div>
    </header>
    {error && items.length > 0 && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    {loading ? <div className="grid gap-4 md:grid-cols-2" aria-label="Loading events"><div className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white"/><div className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white"/></div> : error && !items.length ? <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700"><span>Events couldn’t be loaded. Please try again.</span><button type="button" onClick={() => { setLoading(true); load(); }} className="font-semibold underline underline-offset-2">Try again</button></div> : !items.length ? <div className="flex flex-col items-start gap-4 rounded-2xl border border-slate-200/80 bg-white px-5 py-5 sm:flex-row sm:items-center sm:px-6">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700"><CalendarDays size={21}/></span>
      <div className="min-w-0 flex-1"><p className="font-semibold text-ink">No events in this view</p><p className="mt-1 text-sm leading-5 text-muted">{view === "mine" ? "You haven’t RSVP’d to an event yet." : view === "past" ? "There are no past events to show." : "There aren’t any upcoming events listed right now."}{category ? " Try clearing the category filter." : ""}</p></div>
      <button type="button" onClick={() => { setCategory(""); setView(view === "upcoming" ? "past" : "upcoming"); }} className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm font-semibold text-amber-900 transition hover:bg-amber-100">{view === "upcoming" ? "View past events" : "Browse upcoming"}<ArrowRight size={15}/></button>
    </div> :
      <div className="grid gap-4 md:grid-cols-2">{items.map((event) => <article key={event.id} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_32px_rgba(28,36,52,0.035)]">
        <div className="flex items-start justify-between gap-3"><span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800">{event.category}</span><span className="flex items-center gap-1 text-xs text-muted"><Users size={14}/>{event.rsvp_count} going</span></div>
        <h2 className="mt-4 font-display text-xl font-semibold tracking-tight text-ink">{event.title}</h2><p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm leading-6 text-muted">{event.description}</p>
        <div className="mt-4 space-y-2 text-sm text-muted"><p className="flex gap-2"><CalendarDays size={16} className="shrink-0 text-sea"/><span>{formatDate(event.starts_at)} – {formatDate(event.ends_at)}</span></p><p className="flex gap-2"><MapPin size={16} className="shrink-0 text-sea"/><span>{event.location || "Online"}{event.location && event.online_url ? " · Online option" : ""}</span></p><p className="text-xs text-muted">Organized by {event.organizer}</p></div>
        <div className="mt-5 flex flex-wrap gap-2">{(view === "upcoming" || view === "mine") && event.status !== "cancelled" && <button disabled={busy === event.id} onClick={() => toggleRsvp(event)} className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:opacity-50">{busy === event.id ? "Saving…" : rsvpIds.has(event.id) ? "Cancel RSVP" : "RSVP"}</button>}{event.registration_url && <a href={event.registration_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-deep-blue transition hover:border-sea hover:bg-slate-50">Registration link <ExternalLink size={14}/></a>}{event.online_url && <a href={event.online_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-deep-blue transition hover:border-sea hover:bg-slate-50">Join online <ExternalLink size={14}/></a>}</div>
      </article>)}</div>}
  </section>;
}
