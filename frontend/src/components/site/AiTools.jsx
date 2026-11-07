import { useState } from "react";
import { Sparkles, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";

export const AI_MODELS = [["chatgpt", "ChatGPT"], ["gemini", "Gemini"], ["claude", "Claude"]];

export const ModelPicker = ({ value, onChange, testid, dark = true }) => (
  <div data-testid={testid} className={`inline-flex rounded-full p-0.5 ${dark ? "bg-white/5 border border-white/10" : "bg-slate-100"}`}>
    {AI_MODELS.map(([k, l]) => (
      <button key={k} type="button" onClick={() => onChange(k)} data-testid={`${testid}-${k}`}
        className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${value === k ? "bg-[#f5821f] text-white" : dark ? "text-slate-300 hover:text-white" : "text-slate-600"}`}>{l}</button>
    ))}
  </div>
);

export const AiCopyButton = ({ f, onApply }) => {
  const [model, setModel] = useState("chatgpt");
  const [busy, setBusy] = useState(false);
  const run = async () => {
    if (!f.name) return toast.error("Enter the product name first");
    if (!window.confirm("Replace the short description, overview, features, applications and FAQs with AI-written text?")) return;
    setBusy(true);
    try {
      const { data } = await api.post("/admin/ai/product-copy", { name: f.name, model_no: f.model, brand: f.brand, category: f.category, specs: f.specs.filter((s) => s.key && s.value), notes: f.overview, model });
      onApply(data);
      toast.success("AI copy added. Please review it before saving.");
    } catch (e) { toast.error(formatApiError(e)); } finally { setBusy(false); }
  };
  return (
    <div data-testid="editor-ai-copy" className="sm:col-span-2 flex flex-wrap items-center gap-3 rounded-2xl border border-[#f5821f]/30 bg-[#f5821f]/5 p-3">
      <button type="button" onClick={run} disabled={busy} data-testid="editor-ai-copy-button" className="inline-flex items-center gap-2 rounded-full bg-[#f5821f] px-4 py-2 text-xs font-bold text-white disabled:opacity-60">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}{busy ? "Writing…" : "Write description with AI"}
      </button>
      <ModelPicker value={model} onChange={setModel} testid="editor-ai-model" />
      <span className="text-[11px] text-slate-400">Uses only the name, model, specs and overview you entered. Review before saving.</span>
    </div>
  );
};
