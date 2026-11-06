import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ArrowUpRight, Send, ShieldCheck, MapPin, Layers } from "lucide-react";
import { api, fileUrl, waLink, productWaText } from "@/lib/api";
import { WhatsAppIcon } from "./Bits";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

import { HeroProductSlider } from "./HeroProductSlider";

const FACTORY_BG = "https://images.unsplash.com/photo-1717386255773-1e3037c81788?crop=entropy&cs=srgb&fm=jpg&q=80&w=2000";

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
              <Link to={`/products/${product.slug}`} data-testid="cube-preview-details" className="inline-flex items-center gap-2 rounded-full bg-[#0a2a66] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0f4fb0] transition-colors">View Product Details <ArrowRight className="h-4 w-4" /></Link>
              <Link to={`/quote?product=${product.slug}`} data-testid="cube-preview-quote" className="inline-flex items-center gap-2 rounded-full bg-[#f5821f] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#e06f0c] transition-colors"><Send className="h-4 w-4" />Request Quote</Link>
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
    <h1 data-testid="hero-headline" aria-label={words.join(" ")} className="font-display text-4xl sm:text-5xl lg:text-6xl xl:text-[4.25rem] font-semibold tracking-tight leading-[1.04] text-white">
      {words.map((w, i) => (
        <motion.span key={w} aria-hidden="true" initial={{ opacity: 0, y: 32 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.12, duration: 0.75, ease: [0.2, 0.7, 0.2, 1] }}
          className={`inline-block mr-[0.24em] ${i >= 3 ? "text-[#f5821f]" : ""}`}>{w}{" "}</motion.span>
      ))}
    </h1>
  );
};

export const HeroShowcase = ({ cats }) => {
  const [sel, setSel] = useState(null);
  const { data: items = [] } = useQuery({ queryKey: ["hero-products"], queryFn: () => api.get("/products/hero").then((r) => r.data) });
  const { data: allTotal } = useQuery({ queryKey: ["catalogue-total"], queryFn: () => api.get("/products", { params: { limit: 1 } }).then((r) => r.data.total) });
  return (
    <section data-testid="home-hero" className="relative overflow-hidden bg-[#0a1a3a] pt-[168px] md:pt-[204px] lg:pt-[162px]">
      <img src={FACTORY_BG} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover opacity-25" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#0a1a3a] via-[#0a1a3a]/90 to-[#0a1a3a]/60" />
      <div className="absolute inset-0 opacity-40 [background-image:linear-gradient(rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.04)_1px,transparent_1px)] [background-size:48px_48px]" />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center pb-14 lg:pb-20">
        <div className="min-w-0 lg:col-span-6 order-2 lg:order-1">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#f5821f]/40 bg-white/5 px-4 py-1.5 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.12em] sm:tracking-[0.2em] whitespace-nowrap text-[#f5a25a] backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-[#f5821f] animate-pulse" />NTC · Industrial Automation · Jaipur
          </motion.div>
          <Headline />
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }} className="mt-6 max-w-xl text-base md:text-lg text-slate-300 leading-relaxed">
            NTC – Nityananda Trading Company supplies PLCs, VFDs, HMIs, sensors, protection relays, APFC controllers, timers, energy meters and industrial LED lighting from Selec, Atsel, Multispan, Trinity, FortuneArrt and SICK — backed by application support for plants, OEMs and panel builders across India.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.05 }} className="mt-9 flex flex-wrap gap-3">
            <Link to="/products" data-testid="hero-explore-products-button" className="inline-flex items-center gap-2 rounded-full bg-[#f5821f] px-7 py-3.5 text-sm font-bold text-white shadow-[0_12px_30px_rgba(245,130,31,0.35)] transition-[transform,background-color] hover:-translate-y-0.5 hover:bg-[#e06f0c]">Explore Our Products <ArrowRight className="h-4 w-4" /></Link>
            <Link to="/contact" data-testid="hero-contact-team-button" className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/5 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur transition-[transform,border-color] hover:-translate-y-0.5 hover:border-white">Contact Our Team <ArrowUpRight className="h-4 w-4" /></Link>
          </motion.div>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.25 }} className="mt-10 grid grid-cols-3 gap-3 max-w-lg">
            {[[Layers, `${allTotal ?? "—"}`, "Catalogue products"], [ShieldCheck, "6", "Trusted brands"], [MapPin, "Jaipur", "Serving India"]].map(([I, v, l]) => (
              <div key={l} className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur"><I className="h-4 w-4 text-[#f5821f]" /><div className="mt-2 font-display text-lg font-bold text-white">{v}</div><div className="text-[11px] text-slate-400">{l}</div></div>
            ))}
          </motion.div>
        </div>
        <motion.div initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4, duration: 0.8 }} className="min-w-0 lg:col-span-6 order-1 lg:order-2 lg:self-start">
          <HeroProductSlider items={items} onOpen={setSel} />
        </motion.div>
      </div>
      <div className="relative border-t border-white/10 bg-[#071330] overflow-hidden">
        <div className="flex w-max marquee gap-12 py-3.5 font-mono text-xs uppercase tracking-[0.25em] text-slate-300">
          {[0, 1].flatMap((k) => cats.filter((c) => c.product_count > 0).map((c) => <span key={`${k}-${c.slug}`} className="flex items-center gap-12">{c.name}<span className="text-[#f5821f]">◆</span></span>))}
        </div>
      </div>
      <ProductPreview product={sel} onClose={() => setSel(null)} />
    </section>
  );
};
