import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Bot, Send, X, Sparkles, Loader2 } from "lucide-react";
import { API } from "@/lib/api";
import { QuoteForm } from "./QuoteForm";
import { ModelPicker } from "./AiTools";

const SUGGESTIONS = ["Which VFD suits a 7.5 kW motor?", "Show me available PLCs", "What sensors do you stock?", "Help me choose an HMI"];

const sessionId = () => {
  let s = localStorage.getItem("ntc_chat_session");
  if (!s) { s = `s-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`; localStorage.setItem("ntc_chat_session", s); }
  return s;
};

function renderInline(text, key) {
  const parts = [];
  const rx = /\[([^\]]+)\]\(([^)]+)\)|\*\*(.+?)\*\*/g;
  let last = 0, m, i = 0;
  while ((m = rx.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    if (m[1]) {
      const href = m[2];
      parts.push(href.startsWith("/")
        ? <Link key={`${key}-${i++}`} to={href} className="text-[color:var(--ntc-sky)] underline underline-offset-2">{m[1]}</Link>
        : <a key={`${key}-${i++}`} href={href} target="_blank" rel="noreferrer" className="text-[color:var(--ntc-sky)] underline">{m[1]}</a>);
    } else parts.push(<strong key={`${key}-${i++}`} className="text-white">{renderInline(m[3], `${key}-b${i}`)}</strong>);
    last = rx.lastIndex;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

const Markdown = ({ text }) => (
  <div className="space-y-1.5">
    {text.split("\n").filter((l, i, a) => l.trim() || (i > 0 && a[i - 1].trim())).map((line, i) => {
      const t = line.trim();
      if (/^[-*•]\s+/.test(t)) return <div key={i} className="flex gap-2"><span className="text-[color:var(--ntc-sky)]">•</span><span>{renderInline(t.replace(/^[-*•]\s+/, ""), i)}</span></div>;
      if (/^#{1,4}\s/.test(t)) return <div key={i} className="font-semibold text-white">{renderInline(t.replace(/^#+\s/, ""), i)}</div>;
      return t ? <p key={i}>{renderInline(t, i)}</p> : <div key={i} className="h-1" />;
    })}
  </div>
);

export const ChatWidget = () => {
  const loc = useLocation();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("chat");
  const [msgs, setMsgs] = useState([{ role: "assistant", content: "Namaste! I'm **NTC Assist**. Tell me about your application and I'll help you find verified products from the NTC catalogue." }]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [model, setModel] = useState(() => localStorage.getItem("ntc_chat_model") || "claude");
  const pickModel = (m) => { setModel(m); localStorage.setItem("ntc_chat_model", m); };
  const endRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, open]);
  if (loc.pathname.startsWith("/admin")) return null;

  const send = async (text) => {
    const q = (text ?? input).trim();
    if (!q || busy) return;
    setInput("");
    setBusy(true);
    setMsgs((m) => [...m, { role: "user", content: q }, { role: "assistant", content: "" }]);
    try {
      const res = await fetch(`${API}/chat`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ session_id: sessionId(), message: q, model }) });
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const events = buf.split("\n\n");
        buf = events.pop();
        for (const ev of events) {
          const data = ev.replace(/^data: /, "");
          if (data === "[DONE]") continue;
          try {
            const { delta } = JSON.parse(data);
            setMsgs((m) => { const c = [...m]; c[c.length - 1] = { ...c[c.length - 1], content: c[c.length - 1].content + delta }; return c; });
          } catch { /* partial */ }
        }
      }
    } catch {
      setMsgs((m) => { const c = [...m]; c[c.length - 1] = { role: "assistant", content: "Connection issue. Please try again or WhatsApp us." }; return c; });
    }
    setBusy(false);
  };

  return (
    <>
      <button data-testid="ai-assistant-toggle-button" onClick={() => setOpen(!open)} aria-label="Open NTC Assist"
        className="fixed bottom-[72px] right-3 md:bottom-[96px] md:right-6 z-50 flex h-12 w-12 md:h-14 md:w-14 items-center justify-center rounded-full text-white border border-[rgba(98,196,236,0.4)] bg-gradient-to-br from-[#0f4fb0] to-[#a866ac] shadow-[0_10px_30px_rgba(15,79,176,0.4)] transition-transform duration-300 hover:scale-110">
        {open ? <X className="h-6 w-6" /> : <Bot className="h-6 w-6" />}
      </button>
      {open && (
        <div data-testid="ai-assistant-panel" className="fixed z-50 bottom-[132px] md:bottom-[160px] right-3 left-3 sm:left-auto sm:right-6 sm:w-[400px] h-[min(560px,calc(100vh-190px))] flex flex-col rounded-2xl glass !bg-[#0a1940]/95 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#0f4fb0] to-[#a866ac]"><Sparkles className="h-4 w-4" /></span>
              <div><div className="font-display font-semibold text-white">NTC Assist</div><div className="text-[11px] text-[color:var(--ntc-muted)]">Answers from verified catalogue data</div></div>
            </div>
            <button data-testid="ai-assistant-close-button" onClick={() => setOpen(false)} className="text-slate-400 hover:text-white"><X className="h-5 w-5" /></button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3">
            <div className="flex gap-1">
            {[["chat", "Ask"], ["inquiry", "Send inquiry"]].map(([k, l]) => (
              <button key={k} data-testid={`ai-assistant-tab-${k}`} onClick={() => setTab(k)} className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${tab === k ? "bg-[color:var(--ntc-sky)] text-[#061334]" : "text-slate-300 hover:bg-white/5"}`}>{l}</button>
            ))}
            </div>
            {tab === "chat" && <ModelPicker value={model} onChange={pickModel} testid="ai-assistant-model" />}
          </div>
          {tab === "chat" ? (
            <>
              <div data-testid="ai-assistant-messages" className="flex-1 overflow-y-auto scrollbar-thin px-4 py-4 space-y-3 text-sm">
                {msgs.map((m, i) => (
                  <div key={i} className={`flex ${m.role === "user" ? "justify-end" : ""}`}>
                    <div data-testid={`ai-message-${m.role}`} className={`max-w-[88%] rounded-2xl px-4 py-2.5 leading-relaxed ${m.role === "user" ? "bg-[color:var(--ntc-royal)] text-white rounded-br-sm" : "bg-white/[0.05] border border-white/5 text-slate-200 rounded-bl-sm"}`}>
                      {m.content ? <Markdown text={m.content} /> : <Loader2 className="h-4 w-4 animate-spin text-[color:var(--ntc-sky)]" />}
                    </div>
                  </div>
                ))}
                {msgs.length === 1 && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {SUGGESTIONS.map((s, i) => <button key={s} data-testid={`ai-suggestion-${i}`} onClick={() => send(s)} className="rounded-full border border-[rgba(98,196,236,0.25)] px-3 py-1.5 text-xs text-slate-300 hover:border-[color:var(--ntc-sky)] hover:text-white transition-colors">{s}</button>)}
                  </div>
                )}
                <div ref={endRef} />
              </div>
              <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex items-center gap-2 border-t border-white/5 p-3">
                <input data-testid="ai-assistant-input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about products, specs, applications…" className="input-dark !rounded-full" />
                <button data-testid="ai-assistant-send-button" disabled={busy} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[color:var(--ntc-sky)] text-[#061334] disabled:opacity-50"><Send className="h-4 w-4" /></button>
              </form>
            </>
          ) : (
            <div className="flex-1 overflow-y-auto scrollbar-thin p-4"><QuoteForm compact source="ai_assistant" testPrefix="chat-quote" /></div>
          )}
        </div>
      )}
    </>
  );
};
