import { useState } from "react";
import { ArrowRight, Bot, Send } from "lucide-react";
import { askCampusAssistant } from "../../api/chat";
import CitationPill from "../../components/student/CitationPill";

export default function CampusChat() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hi! Ask me anything about campus circulars, exam schedules, library timings, or hostel policies.",
      sources: [],
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const quickPrompts = [
    "What are the library timings?",
    "When do end-semester exams begin?",
    "What is the hackathon registration deadline?",
  ];

  const handleSend = async (questionText) => {
    const query = questionText || input.trim();
    if (!query || loading) return;

    setMessages((prev) => [...prev, { role: "user", text: query }]);
    setInput("");
    setLoading(true);

    try {
      const res = await askCampusAssistant(query);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: res.answer,
          sources: res.sources || [],
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: err.message || "Sorry, I couldn't reach the campus knowledge base right now. Please try again.",
          sources: [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex h-[min(760px,calc(100vh-10rem))] min-h-[480px] max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_8px_32px_rgba(28,36,52,0.035)]">
      <div className="flex items-center justify-between border-b border-slate-200/80 bg-white p-4 sm:px-5">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-sea">Campus knowledge desk</p>
          <h1 className="mt-1 font-display text-lg font-semibold tracking-tight text-ink">Campus assistant</h1>
          <p className="text-xs text-muted">Answers from campus circulars and official documents</p>
        </div>
        <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
          Official sources
        </span>
      </div>

      <div className={`flex-1 overflow-y-auto bg-gradient-to-b from-slate-50/70 to-white p-4 sm:p-6 ${messages.length === 1 ? "flex flex-col justify-center" : ""}`}>
        <div className={`${messages.length === 1 ? "mx-auto w-full max-w-2xl space-y-5" : "space-y-4"}`}>
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex items-start gap-2.5 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
              {msg.role === "assistant" && <span className="mt-1 grid size-8 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-800"><Bot size={17} /></span>}
              <div
                className={`max-w-[85%] space-y-2.5 rounded-2xl px-4 py-3 ${
                  msg.role === "user"
                    ? "rounded-br-md bg-deep-blue text-white"
                    : "rounded-tl-md border border-blue-100 bg-blue-50/80 text-ink"
                }`}
              >
                <p className="text-sm leading-relaxed">{msg.text}</p>
                {msg.sources && msg.sources.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-200/80 pt-2">
                    <span className="mr-1 text-[11px] font-semibold text-muted">Sources:</span>
                    {msg.sources.map((src, sIdx) => <CitationPill key={sIdx} source={src} />)}
                  </div>
                )}
              </div>
            </div>
          ))}

          {messages.length === 1 && (
            <div className="grid gap-2 sm:grid-cols-2">
              {quickPrompts.map((prompt) => (
                <button key={prompt} type="button" onClick={() => handleSend(prompt)} className="group flex min-h-12 items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-left text-xs font-medium leading-5 text-slate-700 transition hover:border-amber-300 hover:bg-amber-50/50">
                  <span>{prompt}</span><ArrowRight size={15} className="shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-amber-700" />
                </button>
              ))}
            </div>
          )}

          {loading && (
            <div className="flex items-start gap-2.5">
              <span className="mt-1 grid size-8 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-800"><Bot size={17} /></span>
              <div className="animate-pulse rounded-2xl rounded-tl-md border border-blue-100 bg-blue-50/80 px-4 py-3 text-xs text-muted">Searching campus documents…</div>
            </div>
          )}
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="flex gap-2 border-t border-slate-200/80 bg-white p-3 sm:p-4"
      >
        <input
          type="text"
          aria-label="Ask the campus assistant a question"
          placeholder="Ask about campus policies, circulars, events…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-ink placeholder:text-slate-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-200"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-45 sm:px-5"
        >
          <span>Send</span><Send size={15} />
        </button>
      </form>
    </div>
  );
}
