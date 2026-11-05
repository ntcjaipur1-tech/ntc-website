import { lazy, Suspense, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ArrowUpRight, MousePointerClick, Send, ShieldCheck, MapPin, Layers } from "lucide-react";
import { api, fileUrl, waLink, productWaText } from "@/lib/api";
import { WhatsAppIcon } from "./Bits";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

const ShowcaseCube = lazy(() => import("@/components/three/ShowcaseCube"));

export const ProductPreview = ({ product, onClose }) => (
  <Dialog open={!!product} onOpenChange={(o) => !o && onClose()}>
    <DialogContent data-testid="cube-product-preview" className="max-w-3xl bg-white text-slate-900 border-slate-200 p-0 overflow-hidden [&>button]:text-slate-500">
      {product && (
        <div className="grid md:grid-cols-2">
          <div className="relative flex items-center justify-center bg-gradient-to-b from-white to-[#eef2f8] p-8 min-h-[280px] border-b md:border-b-0 md:border-r border-slate-200">
            <img src={fileUrl(product.images?.[0])} alt={product.name} className="max-h-[320px] w-full object-contain" />
            <span className="absolute left-5 top-5 rounded-full bg-[#0a2a66] px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-[#62c4ec]">{product.brand_name}</span>
          </div>
          <div className="p-7 md:p-8 flex flex-col">
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#0f4fb0]">{product.category_name}</span>
            <DialogTitle data-testid="cube-preview-name" className="mt-2 font-display text-2xl font-semibold text-[#0a2a66] leading-tight">{product.name}</DialogTitle>
            <div data-testid="cube-preview-model" className="mt-1 font-mono text-sm text-slate-500">Model: {product.model}</div>
            <p data-testid="cube-preview-description" className="mt-4 text-sm text-slate-600 leading-relaxed">{product.short_description}</p>
            <dl className="mt-5 divide-y divide-slate-100 border-y border-slate-100">
              {(product.specs || []).slice(0, 3).map((s) => (
                <div key={s.key} className="flex justify-between gap-4 py-2 text-xs"><dt className="text-slate-500">{s.key}</dt><dd className="text-right font-medium text-slate-800">{s.value}</dd></div>
              ))}
            </dl>
            <div className="mt-auto pt-6 flex flex-wrap gap-2.5">
              <Link to={`/products/${product.slug}`} data-testid="cube-preview-details" className="inline-flex items-center gap-2 rounded-full bg-[#0a2a66] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0f4fb0] transition-colors">Full details <ArrowRight className="h-4 w-4" /></Link>
              <Link to={`/quote?product=${product.slug}`} data-testid="cube-preview-quote" className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-5 py-2.5 text-sm font-semibold text-[#0a2a66] hover:border-[#0f4fb0] transition-colors"><Send className="h-4 w-4" />Quote</Link>
              <a href={waLink(productWaText(product))} target="_blank" rel="noreferrer" data-testid="cube-preview-whatsapp" className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#25D366] text-white"><WhatsAppIcon className="h-5 w-5" /></a>
            </div>
          </div>
        </div>
      )}
    </DialogContent>
  </Dialog>
);

const Headline = () => {
  const words = ["Powering", "Industries", "with", "Intelligent", "Automation."];
  return (
    <h1 data-testid="hero-headline" aria-label={words.join(" ")} className="font-display text-4xl sm:text-5xl lg:text-6xl xl:text-[4.25rem] font-semibold tracking-tight leading-[1.04] text-[#0a2a66]">
      {words.map((w, i) => (
        <motion.span key={w} aria-hidden="true" initial={{ opacity: 0, y: 32 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.12, duration: 0.75, ease: [0.2, 0.7, 0.2, 1] }}
          className={`inline-block mr-[0.24em] ${i >= 3 ? "bg-gradient-to-r from-[#a866ac] via-[#0f4fb0] to-[#3fb3e6] bg-clip-text text-transparent" : ""}`}>{w}{" "}</motion.span>
      ))}
    </h1>
  );
};

export const HeroShowcase = ({ cats }) => {
  const [sel, setSel] = useState(null);
  const { data } = useQuery({ queryKey: ["showcase"], queryFn: () => api.get("/products", { params: { showcase: true, sort: "showcase", limit: 12 } }).then((r) => r.data) });
  const items = data?.items || [];
  const { data: allTotal } = useQuery({ queryKey: ["catalogue-total"], queryFn: () => api.get("/products", { params: { limit: 1 } }).then((r) => r.data.total) });
  return (
    <section data-testid="home-hero" className="relative overflow-hidden bg-gradient-to-br from-white via-[#f4f6fc] to-[#e8e5f2] pt-[140px] md:pt-[166px]">
      <div className="absolute inset-0 opacity-70 [background-image:linear-gradient(rgba(10,42,102,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(10,42,102,0.05)_1px,transparent_1px)] [background-size:48px_48px]" />
      <div className="absolute right-[-10%] top-[10%] h-[520px] w-[520px] rounded-full bg-[#a866ac]/12 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center pb-12 lg:pb-16">
        <div className="min-w-0 lg:col-span-6 order-2 lg:order-1">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#0f4fb0]/20 bg-white/80 px-4 py-1.5 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.12em] sm:tracking-[0.2em] whitespace-nowrap text-[#0f4fb0] shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-[#0f4fb0] animate-pulse" />NTC · Industrial Automation · Jaipur
          </motion.div>
          <Headline />
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }} className="mt-6 max-w-xl text-base md:text-lg text-slate-600 leading-relaxed">
            NTC – Nityananda Trading Company supplies PLCs, VFDs, HMIs, sensors, protection relays, APFC controllers, timers and energy meters from Selec, Atsel, Multispan and Trinity — backed by application support for plants, OEMs and panel builders across India.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.05 }} className="mt-9 flex flex-wrap gap-3">
            <Link to="/products" data-testid="hero-explore-products-button" className="inline-flex items-center gap-2 rounded-full bg-[#0a2a66] px-7 py-3.5 text-sm font-semibold text-white shadow-[0_12px_30px_rgba(10,42,102,0.25)] transition-[transform,background-color] hover:-translate-y-0.5 hover:bg-[#0f4fb0]">Explore Our Products <ArrowRight className="h-4 w-4" /></Link>
            <Link to="/contact" data-testid="hero-contact-team-button" className="inline-flex items-center gap-2 rounded-full border border-[#0a2a66]/20 bg-white px-7 py-3.5 text-sm font-semibold text-[#0a2a66] transition-[transform,border-color] hover:-translate-y-0.5 hover:border-[#0f4fb0]">Contact Our Team <ArrowUpRight className="h-4 w-4" /></Link>
          </motion.div>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.25 }} className="mt-10 grid grid-cols-3 gap-3 max-w-lg">
            {[[Layers, `${allTotal ?? "—"}`, "Catalogue products"], [ShieldCheck, "4", "Trusted brands"], [MapPin, "Jaipur", "Serving India"]].map(([I, v, l]) => (
              <div key={l} className="rounded-xl border border-slate-200 bg-white/80 px-4 py-3 shadow-sm"><I className="h-4 w-4 text-[#0f4fb0]" /><div className="mt-2 font-display text-lg font-semibold text-[#0a2a66]">{v}</div><div className="text-[11px] text-slate-500">{l}</div></div>
            ))}
          </motion.div>
        </div>
        <div className="min-w-0 lg:col-span-6 order-1 lg:order-2">
          <div className="relative h-[320px] sm:h-[460px] lg:h-[560px]">
            {items.length > 0 && <Suspense fallback={null}><ShowcaseCube products={items} onSelect={setSel} /></Suspense>}
            <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-full bg-white/90 border border-slate-200 px-4 py-1.5 text-[11px] text-slate-600 shadow-sm whitespace-nowrap"><MousePointerClick className="h-3.5 w-3.5 text-[#0f4fb0]" />Drag to rotate · Tap a face to preview</div>
          </div>
          <div className="mt-4 flex gap-2 overflow-x-auto scrollbar-thin pb-1 [justify-content:safe_center]">
            {items.map((p) => (
              <button key={p.slug} data-testid={`showcase-chip-${p.slug}`} onClick={() => setSel(p)} className="shrink-0 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs text-slate-700 hover:border-[#0f4fb0] hover:text-[#0f4fb0] transition-colors">{p.category_name.replace(/s$/, "")} · {p.model.split(" ")[0]}</button>
            ))}
          </div>
        </div>
      </div>
      <div className="relative border-t border-[#0a2a66] bg-[#0a2a66] overflow-hidden">
        <div className="flex w-max marquee gap-12 py-3.5 font-mono text-xs uppercase tracking-[0.25em] text-slate-300">
          {[0, 1].flatMap((k) => cats.filter((c) => c.product_count > 0).map((c) => <span key={`${k}-${c.slug}`} className="flex items-center gap-12">{c.name}<span className="text-[#62c4ec]">◆</span></span>))}
        </div>
      </div>
      <ProductPreview product={sel} onClose={() => setSel(null)} />
    </section>
  );
};
