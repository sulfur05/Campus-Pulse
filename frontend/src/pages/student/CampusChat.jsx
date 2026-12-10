import { useState } from "react";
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
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200/80 bg-slate-50 p-4 sm:px-5">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-sea">Campus knowledge desk</p>
          <h1 className="mt-1 font-display text-lg font-semibold tracking-tight text-ink">AI Campus Assistant</h1>
          <p className="text-xs text-muted">Answers grounded in verified institutional documents</p>
        </div>
        <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-900">
          RAG Verified
        </span>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 space-y-4 overflow-y-auto bg-white p-4 sm:p-6">
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[80%] rounded-2xl p-4 space-y-2.5 ${
                msg.role === "user"
                ? "bg-deep-blue text-white"
                  : "border border-slate-200 bg-blue-50 text-ink"
              }`}
            >
              <p className="text-sm leading-relaxed">{msg.text}</p>
              {msg.sources && msg.sources.length > 0 && (
                <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-[11px] font-semibold text-muted">Sources:</span>
                  {msg.sources.map((src, sIdx) => (
                    <CitationPill key={sIdx} source={src} />
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="animate-pulse rounded-2xl border border-slate-200 bg-blue-50 px-4 py-3 text-xs text-muted">
              Searching institutional documents...
            </div>
          </div>
        )}
      </div>

      {/* Suggested Prompts */}
      <div className="flex flex-wrap gap-2 border-t border-slate-100 bg-slate-50 px-4 py-3">
        {quickPrompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => handleSend(prompt)}
            className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs text-deep-blue transition hover:border-sea hover:bg-blue-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="flex gap-2 border-t border-slate-200/80 bg-white p-3 sm:p-4"
      >
        <input
          type="text"
          placeholder="Ask about campus policies, circulars, events..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-ink placeholder:text-slate-400 focus:border-sea focus:outline-none focus:ring-2 focus:ring-blue-200"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:opacity-45"
        >
          Send
        </button>
      </form>
    </div>
  );
}
