import { useEffect, useMemo, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Search, SlidersHorizontal, X, PackageSearch } from "lucide-react";
import { api } from "@/lib/api";
import { PageHero, EmptyState } from "@/components/site/Bits";
import { ProductCard } from "@/components/site/ProductCard";
import { LightTypeBar } from "@/components/site/LightTypeBar";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";

const toggleIn = (csv, v) => {
  const s = new Set((csv || "").split(",").filter(Boolean));
  s.has(v) ? s.delete(v) : s.add(v);
  return [...s].join(",");
};

const FilterGroup = ({ title, children }) => (
  <div className="border-b border-white/5 pb-6 mb-6">
    <h4 className="eyebrow mb-4">{title}</h4>
    {children}
  </div>
);

const Filters = ({ params, setParam, cats, brands, facets }) => {
  const specs = params.getAll("spec");
  const setSpec = (key, value) => {
    const next = specs.filter((s) => !s.startsWith(`${key}:`));
    if (value) next.push(`${key}:${value}`);
    const p = new URLSearchParams(params);
    p.delete("spec");
    next.forEach((s) => p.append("spec", s));
    setParam(p);
  };
  const Check = ({ on, label, count, onClick, testid }) => (
    <button data-testid={testid} onClick={onClick} className="flex w-full items-center justify-between py-1.5 text-sm text-left group">
      <span className="flex items-center gap-2.5">
        <span className={`h-4 w-4 rounded border transition-colors ${on ? "bg-[color:var(--ntc-sky)] border-transparent" : "border-white/20 group-hover:border-[color:var(--ntc-sky)]"}`} />
        <span className={on ? "text-white" : "text-slate-300"}>{label}</span>
      </span>
      <span className="font-mono text-[11px] text-slate-500">{count}</span>
    </button>
  );
  return (
    <div data-testid="catalogue-filters">
      <FilterGroup title="Category">
        {cats.filter((c) => c.product_count > 0).map((c) => (
          <Check key={c.slug} testid={`filter-category-${c.slug}`} on={(params.get("category") || "").split(",").includes(c.slug)} label={c.name} count={c.product_count}
            onClick={() => { const p = new URLSearchParams(params); const v = toggleIn(p.get("category"), c.slug); v ? p.set("category", v) : p.delete("category"); setParam(p); }} />
        ))}
      </FilterGroup>
      <FilterGroup title="Brand">
        {brands.length ? brands.map((b) => (
          <Check key={b.slug} testid={`filter-brand-${b.slug}`} on={(params.get("brand") || "").split(",").includes(b.slug)} label={b.name} count={b.product_count}
            onClick={() => { const p = new URLSearchParams(params); const v = toggleIn(p.get("brand"), b.slug); v ? p.set("brand", v) : p.delete("brand"); setParam(p); }} />
        )) : <p className="text-xs text-slate-500">No brands added yet.</p>}
      </FilterGroup>
      <FilterGroup title="Specifications">
        {facets.length ? facets.map((f) => {
          const cur = specs.find((s) => s.startsWith(`${f.key}:`))?.slice(f.key.length + 1) || "";
          return (
            <label key={f.key} className="block mb-3">
              <span className="mb-1 block text-xs text-slate-400">{f.key}</span>
              <select data-testid={`filter-spec-${f.key.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`} value={cur} onChange={(e) => setSpec(f.key, e.target.value)} className="input-dark !py-2">
                <option value="">Any</option>
                {f.values.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </label>
          );
        }) : <p className="text-xs text-slate-500">Specification filters appear as products are added.</p>}
      </FilterGroup>
    </div>
  );
};

export default function Catalogue() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get("q") || "");
  const setParam = (p) => setParams(p, { replace: true });
  const key = params.toString();
  const { data: cats = [] } = useQuery({ queryKey: ["categories"], queryFn: () => api.get("/categories").then((r) => r.data) });
  const { data: brands = [] } = useQuery({ queryKey: ["brands"], queryFn: () => api.get("/brands").then((r) => r.data) });
  const { data: facets = [] } = useQuery({ queryKey: ["facets"], queryFn: () => api.get("/products/facets").then((r) => r.data) });
  const [limit, setLimit] = useState(36);
  const { data, isLoading } = useQuery({ queryKey: ["products", key, limit], queryFn: () => api.get(`/products?${key}${key ? "&" : ""}limit=${limit}&group=true`).then((r) => r.data), placeholderData: (prev) => prev });
  useEffect(() => setLimit(36), [key]);
  const iconMap = useMemo(() => Object.fromEntries(cats.map((c) => [c.slug, c.icon])), [cats]);
  const active = [...(params.get("category") || "").split(",").filter(Boolean).map((v) => ["category", v]), ...(params.get("light_type") || "").split(",").filter(Boolean).map((v) => ["light_type", v]), ...(params.get("product_type") ? [["product_type", params.get("product_type")]] : []), ...(params.get("brand") || "").split(",").filter(Boolean).map((v) => ["brand", v]), ...params.getAll("spec").map((v) => ["spec", v])];
  const catTitle = cats.find((c) => c.slug === params.get("category"));

  const submitSearch = (e) => { e.preventDefault(); const p = new URLSearchParams(params); q ? p.set("q", q) : p.delete("q"); setParam(p); };
  const removeChip = ([k, v]) => {
    const p = new URLSearchParams(params);
    if (k === "spec") { const rest = p.getAll("spec").filter((s) => s !== v); p.delete("spec"); rest.forEach((s) => p.append("spec", s)); }
    else { const nv = toggleIn(p.get(k), v); nv ? p.set(k, nv) : p.delete(k); }
    setParam(p);
  };
  const filterProps = { params, setParam, cats, brands, facets };

  return (
    <div data-testid="catalogue-page">
      <PageHero eyebrow="Product catalogue" title={catTitle ? catTitle.name : "Industrial automation catalogue"} text={catTitle?.description || "Search and filter PLCs, drives, HMIs, sensors, relays, pneumatics and more. Compare up to four products side by side."}>
        <form onSubmit={submitSearch} className="mt-10 flex max-w-2xl items-center gap-2 glass rounded-full p-1.5 pl-5">
          <Search className="h-5 w-5 text-[color:var(--ntc-sky)]" />
          <input data-testid="catalogue-search-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by product, model, brand or spec…" className="flex-1 bg-transparent py-2.5 text-sm text-white placeholder:text-slate-500 outline-none" />
          <button data-testid="catalogue-search-button" className="btn-primary !py-2.5 !px-5">Search</button>
        </form>
        <div data-testid="catalogue-category-pills" className="mt-6 -mb-10 md:-mb-16 -mx-5 sm:mx-0 flex gap-2 overflow-x-auto scrollbar-thin px-5 sm:px-0 pb-2">
          {[{ slug: "", name: "All products" }, ...cats.filter((c) => c.product_count > 0)].map((c) => {
            const on = (params.get("category") || "") === c.slug;
            return (
              <button key={c.slug || "all"} type="button" data-testid={`catalogue-pill-${c.slug || "all"}`}
                onClick={() => { const p = new URLSearchParams(params); c.slug ? p.set("category", c.slug) : p.delete("category"); p.delete("light_type"); p.delete("product_type"); setParam(p); }}
                className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-sm transition-colors ${on ? "border-transparent bg-[#f5821f] text-white font-semibold" : "border-white/15 bg-white/5 text-slate-200 hover:border-white/40 hover:text-white"}`}>
                {c.name}{c.slug && <span className={`ml-1.5 font-mono text-[11px] ${on ? "text-white/80" : "text-slate-500"}`}>{c.product_count}</span>}
              </button>
            );
          })}
        </div>
      </PageHero>
      <div className="mx-auto max-w-7xl px-5 sm:px-8 grid lg:grid-cols-12 gap-10">
        <aside className="hidden lg:block lg:col-span-3"><div className="sticky top-28 max-h-[calc(100vh-8rem)] overflow-y-auto scrollbar-thin pr-2"><Filters {...filterProps} /></div></aside>
        <div className="lg:col-span-9">
          {(params.get("category") || "").split(",").includes("industrial-lighting") && <LightTypeBar params={params} setParam={setParam} />}
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <Sheet>
              <SheetTrigger asChild><button data-testid="mobile-filters-button" className="lg:hidden btn-ghost !py-2 !px-4"><SlidersHorizontal className="h-4 w-4" />Filters</button></SheetTrigger>
              <SheetContent side="left" className="bg-[#061334] border-white/10 overflow-y-auto"><SheetTitle className="mb-6 text-white">Filters</SheetTitle><Filters {...filterProps} /></SheetContent>
            </Sheet>
            <span data-testid="catalogue-result-count" className="font-mono text-xs text-slate-400">{data?.total ?? 0} product series</span>
            {active.map((a) => (
              <button key={a.join(":")} data-testid={`active-filter-${a[1].toLowerCase().replace(/[^a-z0-9]+/g, "-")}`} onClick={() => removeChip(a)} className="flex items-center gap-1.5 rounded-full bg-[color:var(--ntc-sky)]/10 border border-[color:var(--ntc-sky)]/30 px-3 py-1 text-xs text-[color:var(--ntc-sky)]">
                {a[0] === "category" ? cats.find((c) => c.slug === a[1])?.name : a[0] === "brand" ? brands.find((b) => b.slug === a[1])?.name : a[1]}<X className="h-3 w-3" />
              </button>
            ))}
            {(active.length > 0 || params.get("q")) && <button data-testid="clear-filters-button" onClick={() => { setQ(""); setParam(new URLSearchParams()); }} className="text-xs text-slate-400 hover:text-white">Clear all</button>}
            <select data-testid="catalogue-sort-select" value={params.get("sort") || "newest"} onChange={(e) => { const p = new URLSearchParams(params); p.set("sort", e.target.value); setParam(p); }} className="ml-auto input-dark !w-auto !py-2 !rounded-full">
              <option value="newest">Newest</option><option value="name">Name A–Z</option><option value="brand">Brand</option>
            </select>
          </div>
          {isLoading ? (
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">{[...Array(6)].map((_, i) => <div key={i} className="h-80 rounded-2xl glass animate-pulse" />)}</div>
          ) : data?.items?.length ? (
            <>
              <div data-testid="catalogue-grid" className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">{data.items.map((p) => <ProductCard key={p.slug} product={p} icon={iconMap[p.category]} />)}</div>
              {data.items.length < data.total && (
                <div className="mt-10 flex justify-center"><button data-testid="catalogue-load-more" onClick={() => setLimit((l) => l + 36)} className="btn-ghost">Load more ({data.total - data.items.length} remaining)</button></div>
              )}
            </>
          ) : (
            <EmptyState testid="catalogue-empty" icon={PackageSearch} title={active.length || params.get("q") ? "No products match these filters" : "Catalogue coming soon"} text="Can't find what you need? NTC sources a much wider range than shown online. Send us your requirement.">
              <Link to="/quote" className="btn-primary">Request a quote</Link>
            </EmptyState>
          )}
        </div>
      </div>
    </div>
  );
}
