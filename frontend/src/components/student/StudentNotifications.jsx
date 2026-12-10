import { useCallback, useEffect, useState } from "react";
import { Bell, Check } from "lucide-react";
import { getStudentNotifications, markNotificationRead } from "../../api/complaints";
import { getEventNotifications, markEventNotificationRead } from "../../api/events";

export default function StudentNotifications() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);

  const refresh = useCallback(() => {
    Promise.all([getStudentNotifications(), getEventNotifications()])
      .then(([complaints, events]) => setItems([
        ...complaints.map((item) => ({ ...item, kind: "complaint" })),
        ...events.map((item) => ({ ...item, kind: "event" })),
      ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))))
      .catch(() => {});
  }, []);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 30000);
    return () => clearInterval(timer);
  }, [refresh]);

  const markRead = async (item) => {
    if (item.read_at) return;
    try {
      if (item.kind === "event") await markEventNotificationRead(item.id);
      else await markNotificationRead(item.id);
      setItems((current) => current.map((notification) => notification.id === item.id
        ? { ...notification, read_at: new Date().toISOString() }
        : notification));
    } catch {
      // The unread item remains visible and can be retried next time.
    }
  };

  const unread = items.filter((item) => !item.read_at).length;

  return (
    <section className="mb-5 rounded-xl border border-slate-200 bg-white">
      <button type="button" onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between px-4 py-3 text-sm font-semibold text-slate-700">
        <span className="flex items-center gap-2"><Bell size={17} className="text-blue-700" /> Updates {unread > 0 && <span className="rounded-full bg-blue-700 px-2 py-0.5 text-[10px] text-white">{unread}</span>}</span>
        <span className="text-xs text-slate-400">{open ? "Hide" : "Show"}</span>
      </button>
      {open && <div className="max-h-72 space-y-2 overflow-y-auto border-t border-slate-100 p-3">
        {items.map((item) => (
          <button key={item.id} type="button" onClick={() => markRead(item)} className={`block w-full rounded-lg border p-3 text-left ${item.read_at ? "border-slate-100 bg-white" : "border-blue-100 bg-blue-50/60"}`}>
            <span className="flex items-start justify-between gap-2"><span className="text-sm font-semibold text-slate-800">{item.title}</span>{item.read_at && <Check size={14} className="mt-0.5 shrink-0 text-emerald-600" />}</span>
            <span className="mt-1 block text-xs text-slate-600">{item.message}</span>
            <span className="mt-1 block text-[10px] text-slate-400">{new Date(item.created_at).toLocaleString("en-IN")}</span>
          </button>
        ))}
        {!items.length && <p className="px-1 py-2 text-sm text-slate-500">No updates yet.</p>}
      </div>}
    </section>
  );
}
