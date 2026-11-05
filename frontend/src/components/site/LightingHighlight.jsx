import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Flame, Lightbulb, Warehouse } from "lucide-react";
import { api } from "@/lib/api";
import { Reveal } from "@/components/site/Bits";
import { ProductCard } from "@/components/site/ProductCard";
import { LIGHT_TYPE_SLUG } from "@/components/site/LightTypeBar";

const TABS = [["Flameproof", Flame, "For hazardous areas — refineries, chemical, pharma and paint plants."], ["High Bay", Warehouse, "Bright, efficient lighting for factories, warehouses and tall sheds."]];
const link = (t) => `/products?category=industrial-lighting${t ? `&light_type=${encodeURIComponent(t)}` : ""}`;

export const LightingHighlight = () => {
  const [tab, setTab] = useState(TABS[0][0]);
  const { data: types = [] } = useQuery({ queryKey: ["light-types"], queryFn: () => api.get("/lighting/types").then((r) => r.data) });
  const { data } = useQuery({ queryKey: ["home-lighting", tab], queryFn: () => api.get("/products", { params: { category: "industrial-lighting", light_type: tab, group: true, sort: "name", limit: 8 } }).then((r) => r.data) });
  if (!types.length) return null;
  const blurb = TABS.find((t) => t[0] === tab)[2];
  return (
    <section data-testid="home-lighting-strip" className="relative overflow-hidden border-y border-white/5 bg-[#071330] py-20 md:py-24">
      <div className="absolute -right-40 -top-40 h-[420px] w-[420px] rounded-full bg-[#f5821f]/10 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-[#f5a25a]"><Lightbulb className="h-3.5 w-3.5" />FortuneArrt · Industrial lighting</span>
            <h2 className="mt-4 font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-tight">Industrial <span className="text-[#f5821f]">Lighting</span></h2>
            <p className="mt-4 text-base text-slate-300">Flameproof, high bay, well glass, cleanroom, panel and facade LED lights — {types.reduce((a, t) => a + t.models, 0)} models ready to quote.</p>
          </div>
          <Link to={link("")} data-testid="home-lighting-view-all" className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#f5821f] px-6 py-3 text-sm font-bold text-white transition-[transform,background-color] hover:-translate-y-0.5 hover:bg-[#e06f0c]">View all lighting <ArrowRight className="h-4 w-4" /></Link>
        </Reveal>
        <div className="mt-10 flex flex-wrap items-center gap-2">
          {TABS.map(([t, I]) => (
            <button key={t} onClick={() => setTab(t)} data-testid={`home-lighting-tab-${LIGHT_TYPE_SLUG(t)}`}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors ${tab === t ? "bg-white text-[#0a1a3a]" : "border border-white/15 text-slate-200 hover:border-white/40"}`}><I className="h-4 w-4" />{t} lights</button>
          ))}
          <span className="hidden md:inline ml-3 text-sm text-slate-400">{blurb}</span>
        </div>
        <div data-testid="home-lighting-grid" className="mt-8 -mx-5 px-5 sm:mx-0 sm:px-0 flex sm:grid snap-x snap-mandatory overflow-x-auto sm:overflow-visible sm:grid-cols-2 lg:grid-cols-4 gap-5 pb-2 scrollbar-thin">
          {(data?.items || []).filter((p) => /light/i.test(p.name)).slice(0, 4).map((p) => <div key={p.slug} className="w-[80%] shrink-0 snap-start sm:w-auto [&>*]:h-full"><ProductCard product={p} icon="lightbulb" /></div>)}
        </div>
        <div className="mt-8 flex flex-wrap gap-2">
          {types.map((t) => (
            <Link key={t.name} to={link(t.name)} data-testid={`home-lighting-type-${LIGHT_TYPE_SLUG(t.name)}`} className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-300 transition-colors hover:border-[#f5821f] hover:text-white">
              {t.name} <span className="ml-1 font-mono text-[11px] text-slate-500">{t.series}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};
