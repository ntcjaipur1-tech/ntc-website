import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, RotateCcw, Search, X, Repeat } from "lucide-react";
import { toast } from "sonner";
import { api, fileUrl, formatApiError } from "@/lib/api";
import { AdminTitle } from "./AdminLayout";

const Picker = ({ cat, current, onPick, onClose }) => {
  const [q, setQ] = useState("");
  const { data, isLoading } = useQuery({ queryKey: ["admin-showcase-cat", cat.slug], queryFn: () => api.get("/products", { params: { category: cat.slug, sort: "name", limit: 1000 } }).then((r) => r.data.items) });
  const list = (data || []).filter((p) => p.images?.length && `${p.name} ${p.model} ${p.brand_name}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div data-testid={`showcase-picker-${cat.slug}`} className="mt-4 rounded-xl border border-[color:var(--ntc-sky)]/30 bg-[#0c1d4a] p-4">
      <div className="flex items-center gap-2">
        <div className="relative flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input data-testid={`showcase-search-${cat.slug}`} autoFocus className="input-dark !pl-9" placeholder="Search name, model or brand" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <button data-testid={`showcase-picker-close-${cat.slug}`} onClick={onClose} className="rounded-lg p-2.5 text-slate-400 hover:bg-white/5"><X className="h-4 w-4" /></button>
      </div>
      <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-80 overflow-y-auto scrollbar-thin pr-1">
        {isLoading && <p className="text-sm text-slate-500">Loading…</p>}
        {!isLoading && !list.length && <p className="text-sm text-slate-500">No products with images match.</p>}
        {list.map((p) => (
          <button key={p.slug} data-testid={`showcase-option-${p.slug}`} onClick={() => onPick(p.slug)}
            className={`relative flex flex-col items-center gap-2 rounded-lg border p-2 text-left transition-colors ${p.slug === current ? "border-[#f5821f] bg-[#f5821f]/10" : "border-white/10 hover:border-[color:var(--ntc-sky)]/50"}`}>
            <div className="flex h-20 w-full items-center justify-center rounded bg-white"><img src={fileUrl(p.images[0])} alt="" className="max-h-[72px] max-w-[90%] object-contain" /></div>
            <div className="w-full"><div className="line-clamp-1 text-xs text-white">{p.name}</div><div className="font-mono text-[10px] text-slate-500">{p.brand_name} · {p.model}</div></div>
            {p.slug === current && <Check className="absolute right-2 top-2 h-4 w-4 text-[#f5821f]" />}
          </button>
        ))}
      </div>
    </div>
  );
};

const Row = ({ cat, hero, refresh }) => {
  const [open, setOpen] = useState(false);
  const save = async (slug) => {
    try { await api.put("/admin/hero-pick", { category: cat.slug, slug }); toast.success(slug ? "Showcase updated" : "Reset to automatic"); setOpen(false); refresh(); }
    catch (e) { toast.error(formatApiError(e)); }
  };
  return (
    <div data-testid={`showcase-row-${cat.slug}`} className="rounded-2xl glass p-4 sm:p-5">
      <div className="flex items-center gap-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-white">{hero?.images?.[0] ? <img src={fileUrl(hero.images[0])} alt="" className="max-h-14 max-w-[90%] object-contain" /> : <span className="text-[10px] text-slate-400">None</span>}</div>
        <div className="flex-1 min-w-0">
          <div className="font-mono text-[10px] uppercase tracking-widest text-[#f5821f]">{cat.name}</div>
          <div data-testid={`showcase-current-${cat.slug}`} className="truncate text-sm font-medium text-white">{hero ? hero.name : "No product with an image yet"}</div>
          {hero && <div className="font-mono text-[11px] text-slate-500">{hero.brand_name} · {hero.model} · {hero.hero_pick ? "Chosen by you" : "Automatic"}</div>}
        </div>
        <div className="flex shrink-0 gap-1">
          {hero?.hero_pick && <button data-testid={`showcase-reset-${cat.slug}`} onClick={() => save(null)} title="Reset to automatic" className="rounded-lg p-2.5 text-slate-400 hover:bg-white/5"><RotateCcw className="h-4 w-4" /></button>}
          <button data-testid={`showcase-change-${cat.slug}`} onClick={() => setOpen(!open)} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-sm text-[color:var(--ntc-sky)] hover:bg-white/5"><Repeat className="h-4 w-4" />Change</button>
        </div>
      </div>
      {open && <Picker cat={cat} current={hero?.slug} onPick={save} onClose={() => setOpen(false)} />}
    </div>
  );
};

export default function AdminShowcase() {
  const qc = useQueryClient();
  const { data: cats = [] } = useQuery({ queryKey: ["categories"], queryFn: () => api.get("/categories").then((r) => r.data) });
  const { data: heroes = [] } = useQuery({ queryKey: ["hero-products"], queryFn: () => api.get("/products/hero").then((r) => r.data) });
  const refresh = () => qc.invalidateQueries({ queryKey: ["hero-products"] });
  const byCat = Object.fromEntries(heroes.map((h) => [h.category, h]));
  return (
    <div data-testid="admin-showcase-page">
      <AdminTitle title="Homepage Showcase" text="Choose which product appears for each category in the homepage slider. Only products with an image can be shown." />
      <div className="grid xl:grid-cols-2 gap-4 items-start">
        {cats.filter((c) => c.product_count > 0).map((c) => <Row key={c.slug} cat={c} hero={byCat[c.slug]} refresh={refresh} />)}
      </div>
    </div>
  );
}
