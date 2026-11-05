import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight, Send, Expand } from "lucide-react";
import { fileUrl } from "@/lib/api";

const INTERVAL = 5000;

const Slide = ({ p, dir, onOpen }) => (
  <motion.div key={p.slug} custom={dir} initial={{ opacity: 0, x: dir * 60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -60 }}
    transition={{ duration: 0.6, ease: [0.2, 0.7, 0.2, 1] }} className="absolute inset-0 flex flex-col">
    <button type="button" onClick={() => onOpen(p)} data-testid="hero-slide-image-button" aria-label={`Preview ${p.name}`}
      className="group relative flex-1 min-h-0 flex items-center justify-center rounded-2xl bg-gradient-to-b from-white to-[#e9eef7] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)] overflow-hidden">
      <motion.img src={fileUrl(p.images[0])} alt={p.name} data-testid="hero-slide-image" initial={{ scale: 0.92 }} animate={{ scale: 1.02 }} transition={{ duration: INTERVAL / 1000, ease: "linear" }}
        className="max-h-[88%] max-w-[82%] object-contain drop-shadow-[0_24px_28px_rgba(10,26,58,0.28)] transition-transform duration-500 group-hover:scale-105" />
      <span className="absolute left-4 top-4 rounded-full bg-[#0a1a3a] px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-white">{p.brand_name}</span>
      <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-white/90 border border-slate-200 px-2.5 py-1 text-[10px] text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity"><Expand className="h-3 w-3" />Preview</span>
    </button>
    <div data-testid="hero-slide-info" className="relative -mt-10 mx-3 sm:mx-6 rounded-xl bg-white p-5 sm:p-6 shadow-[0_20px_40px_-12px_rgba(0,0,0,0.45)] border-l-4 border-[#f5821f]">
      <div className="flex items-center justify-between gap-3 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.18em]">
        <span data-testid="hero-slide-category" className="text-[#f5821f] font-semibold truncate">{p.category_name}</span>
        <span data-testid="hero-slide-brand" className="text-slate-500 shrink-0">{p.brand_name}</span>
      </div>
      <h3 data-testid="hero-slide-name" className="mt-2 font-display text-lg sm:text-xl font-bold text-[#0a1a3a] leading-snug line-clamp-1">{p.name}</h3>
      <div data-testid="hero-slide-model" className="font-mono text-xs text-slate-500">Model: {p.model}</div>
      <p data-testid="hero-slide-description" className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-2">{p.short_description}</p>
      <div className="mt-4 flex flex-wrap gap-2.5">
        <Link to={`/quote?product=${p.slug}`} data-testid="hero-slide-quote-button" className="inline-flex items-center gap-2 rounded-full bg-[#f5821f] px-5 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(245,130,31,0.35)] transition-[transform,background-color] hover:-translate-y-0.5 hover:bg-[#e06f0c]"><Send className="h-4 w-4" />Request Quote</Link>
        <Link to={`/products/${p.slug}`} data-testid="hero-slide-details-link" className="inline-flex items-center gap-2 rounded-full border border-[#0a1a3a]/20 px-5 py-2.5 text-sm font-semibold text-[#0a1a3a] transition-colors hover:border-[#f5821f] hover:text-[#f5821f]">View Product Details <ArrowRight className="h-4 w-4" /></Link>
      </div>
    </div>
  </motion.div>
);

export const HeroProductSlider = ({ items, onOpen }) => {
  const [[i, dir], setState] = useState([0, 1]);
  const [paused, setPaused] = useState(false);
  const touch = useRef(null);
  const n = items.length;
  const go = useCallback((d) => setState(([k]) => [(k + d + n) % n, d]), [n]);
  const jump = (k) => setState(([cur]) => [k, k >= cur ? 1 : -1]);
  const onTouchStart = (e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; };
  const onTouchEnd = (e) => {
    if (!touch.current) return;
    const dx = e.changedTouches[0].clientX - touch.current.x, dy = e.changedTouches[0].clientY - touch.current.y;
    touch.current = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
  };

  useEffect(() => {
    if (paused || n < 2) return;
    const t = setTimeout(() => go(1), INTERVAL);
    return () => clearTimeout(t);
  }, [i, paused, n, go]);

  if (!n) return <div className="h-[520px] sm:h-[600px] rounded-2xl bg-white/5 animate-pulse" />;
  const p = items[i];
  return (
    <div data-testid="hero-product-slider" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} className="relative">
      <div className="relative h-[520px] sm:h-[600px]" data-testid="hero-slider-track" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} style={{ touchAction: "pan-y" }}>
        <AnimatePresence initial={false} custom={dir} mode="popLayout"><Slide key={p.slug} p={p} dir={dir} onOpen={onOpen} /></AnimatePresence>
      </div>
      <div className="mt-5 flex flex-row-reverse sm:flex-row items-center justify-between gap-3 sm:gap-4">
        <div className="flex min-w-0 items-center gap-1 sm:gap-1.5 overflow-x-auto scrollbar-thin py-1">
          {items.map((x, k) => (
            <button key={x.slug} onClick={() => jump(k)} data-testid={`hero-slider-dot-${k}`} aria-label={`Show ${x.name}`}
              className={`h-1.5 shrink-0 rounded-full transition-[width,background-color] duration-300 ${k === i ? "w-6 sm:w-8 bg-[#f5821f]" : "w-1.5 sm:w-2.5 bg-white/30 hover:bg-white/60"}`} />
          ))}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span data-testid="hero-slider-counter" className="font-mono text-xs text-slate-300 mr-1">{String(i + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}</span>
          <button onClick={() => go(-1)} data-testid="hero-slider-prev" aria-label="Previous product" className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur transition-colors hover:bg-[#f5821f] hover:border-[#f5821f]"><ChevronLeft className="h-5 w-5" /></button>
          <button onClick={() => go(1)} data-testid="hero-slider-next" aria-label="Next product" className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur transition-colors hover:bg-[#f5821f] hover:border-[#f5821f]"><ChevronRight className="h-5 w-5" /></button>
        </div>
      </div>
    </div>
  );
};
