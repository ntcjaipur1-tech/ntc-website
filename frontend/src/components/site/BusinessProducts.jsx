import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ArrowUpRight, FileDown } from "lucide-react";
import { api, fileUrl } from "@/lib/api";
import { Reveal } from "./Bits";
import { displayName } from "@/lib/content";

const BusinessCard = ({ p }) => (
  <div data-testid={`biz-product-card-${p.slug}`} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-[#0f4fb0]/40 hover:shadow-[0_24px_50px_rgba(10,42,102,0.12)]">
    <Link to={`/products/${p.slug}`} className="relative block aspect-[4/3] bg-white border-b border-slate-100">
      <img src={fileUrl(p.images?.[0])} alt={p.name} loading="lazy" className="absolute inset-0 h-full w-full object-contain p-3 sm:p-6 transition-transform duration-500 group-hover:scale-105" />
      <span className="absolute left-4 top-4 rounded-md bg-[#0a2a66] px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-white">{p.brand_name}</span>
    </Link>
    <div className="flex flex-1 flex-col p-3.5 sm:p-5">
      <div className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#0f4fb0]">{p.category_name}</div>
      <Link to={`/products/${p.slug}`} className="mt-1.5 font-display text-[15px] sm:text-[17px] font-semibold leading-snug text-[#0a2a66] hover:text-[#0f4fb0] transition-colors">{displayName(p)}</Link>
      <div className="mt-1 flex items-center gap-2 font-mono text-xs text-slate-500"><span className="truncate">{p.model}</span>{p.variant_count > 1 && <span data-testid={`biz-variant-count-${p.slug}`} className="shrink-0 rounded bg-[#0f4fb0]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#0f4fb0]">{p.variant_count} models</span>}</div>
      <dl className="mt-4 hidden sm:block space-y-1.5 border-t border-slate-100 pt-3">
        {(p.specs || []).slice(0, 2).map((s) => (
          <div key={s.key} className="flex justify-between gap-3 text-[12px]"><dt className="text-slate-500 shrink-0">{s.key}</dt><dd className="text-right text-slate-800 line-clamp-1">{s.value}</dd></div>
        ))}
      </dl>
      <div className="mt-auto flex items-center justify-between pt-5">
        <Link to={`/products/${p.slug}`} data-testid={`biz-product-view-${p.slug}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0a2a66] group-hover:text-[#0f4fb0]">View details <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></Link>
        {p.datasheet && <a href={fileUrl(p.datasheet)} target="_blank" rel="noreferrer" title="Datasheet" className="rounded-full border border-slate-200 p-2 text-slate-500 hover:text-[#0f4fb0] hover:border-[#0f4fb0]"><FileDown className="h-4 w-4" /></a>}
      </div>
    </div>
  </div>
);

export const BusinessProducts = ({ cats }) => {
  const [tab, setTab] = useState("all");
  const { data } = useQuery({ queryKey: ["home-biz-products", tab], queryFn: () => api.get("/products", { params: tab === "all" ? { featured: true, limit: 8, sort: "brand", group: true } : { category: tab, limit: 8, sort: "brand", group: true } }).then((r) => r.data), placeholderData: (prev) => prev });
  const { data: brandList = [] } = useQuery({ queryKey: ["brands"], queryFn: () => api.get("/brands").then((r) => r.data) });
  const tabs = cats.filter((c) => c.product_count > 0);
  const list = data?.items || [];
  const brands = brandList.filter((b) => b.product_count > 0).map((b) => b.name);
  const totalAll = tabs.reduce((n, c) => n + c.product_count, 0);

  return (
    <section data-testid="home-products" className="bg-[#f4f6fa] text-slate-900 py-24 md:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8">
          <div className="max-w-2xl">
            <div className="mb-4 flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.22em] text-[#0f4fb0]"><span className="h-px w-8 bg-[#0f4fb0]" />Product portfolio</div>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-[#0a2a66] leading-[1.08]">Verified automation products from trusted brands</h2>
            <p className="mt-5 text-base md:text-lg text-slate-600 leading-relaxed">Every product, specification and datasheet below comes directly from manufacturer catalogues supplied by NTC.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {brands.map((b) => <span key={b} className="rounded-lg border border-slate-200 bg-white px-4 py-2 font-display text-sm font-semibold tracking-wide text-[#0a2a66] shadow-sm">{b}</span>)}
          </div>
        </div>
        <div className="mt-10 flex gap-2 overflow-x-auto scrollbar-thin pb-2">
          {[{ slug: "all", name: "All products" }, ...tabs].map((c) => (
            <button key={c.slug} data-testid={`biz-tab-${c.slug}`} onClick={() => setTab(c.slug)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm transition-colors ${tab === c.slug ? "bg-[#0a2a66] text-white" : "border border-slate-200 bg-white text-slate-600 hover:border-[#0f4fb0] hover:text-[#0f4fb0]"}`}>
              {c.name}{c.product_count ? <span className="ml-1.5 font-mono text-[11px] opacity-60">{c.product_count}</span> : null}
            </button>
          ))}
        </div>
        <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {list.map((p, i) => <Reveal key={p.slug} delay={(i % 4) * 0.06} className="h-full"><BusinessCard p={p} /></Reveal>)}
        </div>
        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-5">
          <p className="text-sm text-slate-600"><span className="font-semibold text-[#0a2a66]">{totalAll} products</span> across {tabs.length} categories · Request any model on quotation</p>
          <div className="flex gap-3">
            <Link to={tab === "all" ? "/products" : `/products?category=${tab}`} data-testid="biz-view-catalogue" className="inline-flex items-center gap-2 rounded-full bg-[#0a2a66] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0f4fb0] transition-colors">View full catalogue <ArrowRight className="h-4 w-4" /></Link>
            <Link to="/quote" className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-6 py-3 text-sm font-semibold text-[#0a2a66] hover:border-[#0f4fb0]">Request quote <ArrowUpRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </div>
    </section>
  );
};
