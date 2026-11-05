import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Layers, Search, Check } from "lucide-react";
import { api } from "@/lib/api";

export const ModelSelector = ({ slug }) => {
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const { data } = useQuery({ queryKey: ["variants", slug], queryFn: () => api.get(`/products/${slug}/variants`).then((r) => r.data) });
  const items = data?.items || [];
  if (items.length < 2) return null;
  const shown = items.filter((v) => !q || `${v.model} ${v.name}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div data-testid="model-selector" className="mt-7 rounded-2xl glass p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Layers className="h-4 w-4 text-[color:var(--ntc-sky)]" />
          <span className="font-display text-sm font-semibold text-white">{data.series_name}</span>
          <span data-testid="model-selector-count" className="rounded-full bg-[color:var(--ntc-sky)]/15 px-2 py-0.5 font-mono text-[11px] text-[color:var(--ntc-sky)]">{items.length} models</span>
        </div>
        {items.length > 8 && (
          <label className="flex items-center gap-2 rounded-full border border-white/10 bg-[#061334]/60 px-3 py-1.5">
            <Search className="h-3.5 w-3.5 text-slate-400" />
            <input data-testid="model-selector-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter models" className="w-32 bg-transparent text-xs text-white outline-none placeholder:text-slate-500" />
          </label>
        )}
      </div>
      <p className="mt-2 text-xs text-[color:var(--ntc-muted)]">Select a model to see its exact specifications and datasheet.</p>
      <div className="mt-4 flex max-h-44 flex-wrap gap-2 overflow-y-auto scrollbar-thin pr-1">
        {shown.map((v) => {
          const active = v.slug === slug;
          return (
            <button key={v.slug} type="button" data-testid={`model-option-${v.slug}`} onClick={() => !active && nav(`/products/${v.slug}`)} title={v.name}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ${active ? "border-[color:var(--ntc-sky)] bg-[color:var(--ntc-sky)] text-[#061334]" : "border-white/10 text-slate-200 hover:border-[color:var(--ntc-sky)]/60 hover:text-white"}`}>
              {active && <Check className="h-3 w-3" />}{v.model}
            </button>
          );
        })}
        {!shown.length && <span className="text-xs text-slate-500">No model matches “{q}”.</span>}
      </div>
    </div>
  );
};
