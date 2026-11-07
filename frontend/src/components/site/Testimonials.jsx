import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Quote, ShieldCheck } from "lucide-react";
import { api } from "@/lib/api";
import { SectionHeading } from "@/components/site/Bits";
import { Stars } from "@/components/site/StarRating";

const usePerPage = () => {
  const get = () => (window.innerWidth >= 1024 ? 3 : window.innerWidth >= 768 ? 2 : 1);
  const [n, setN] = useState(get);
  useEffect(() => { const on = () => setN(get()); window.addEventListener("resize", on); return () => window.removeEventListener("resize", on); }, []);
  return n;
};

const TCard = ({ t }) => (
  <article data-testid={`testimonial-${t.id}`} className="relative flex h-full flex-col rounded-3xl bg-white p-7 text-[#0f172a] shadow-[0_20px_45px_rgba(2,8,23,0.35)]">
    <Quote className="absolute right-6 top-6 h-10 w-10 text-[#f5821f]/15" />
    <Stars value={t.overall} testid={`testimonial-stars-${t.id}`} />
    <p className="mt-4 flex-1 text-[15px] leading-relaxed text-slate-700 line-clamp-6">“{t.comment}”</p>
    <div className="mt-6 flex items-center gap-3 border-t border-slate-100 pt-5">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0a1a3a] font-bold text-white">{t.name.trim()[0]?.toUpperCase()}</span>
      <div className="min-w-0">
        <div className="truncate font-semibold">{t.name}</div>
        <div className="truncate text-sm text-slate-500">{t.company || (t.product ? `Enquired: ${t.product}` : "NTC customer")}</div>
      </div>
      {t.verified && <span className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700"><ShieldCheck className="h-3.5 w-3.5" />Verified</span>}
    </div>
  </article>
);

export const Testimonials = () => {
  const { data: list = [] } = useQuery({ queryKey: ["testimonials"], queryFn: () => api.get("/testimonials").then((r) => r.data) });
  const per = usePerPage();
  const [page, setPage] = useState(0);
  const [paused, setPaused] = useState(false);
  const pages = Math.max(1, Math.ceil(list.length / per));
  useEffect(() => { if (page >= pages) setPage(0); }, [pages, page]);
  useEffect(() => {
    if (paused || pages < 2) return;
    const t = setInterval(() => setPage((p) => (p + 1) % pages), 7000);
    return () => clearInterval(t);
  }, [paused, pages]);
  if (!list.length) return null;
  const avg = list.reduce((a, t) => a + t.overall, 0) / list.length;
  const shown = list.slice(page * per, page * per + per);
  const go = (d) => setPage((p) => (p + d + pages) % pages);
  return (
    <section data-testid="home-testimonials" className="relative overflow-hidden py-20 md:py-28" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="absolute inset-0 bg-[#071330]" />
      <div className="absolute -left-40 bottom-0 h-[380px] w-[380px] rounded-full bg-[#1e5bd8]/15 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading eyebrow="Customer voices" title={<>What our customers <span className="text-[#f5821f]">say</span></>} />
          <div data-testid="testimonials-average" className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-5 py-3">
            <span className="text-3xl font-bold text-white">{avg.toFixed(1)}</span>
            <span><Stars value={avg} /><span className="block text-xs text-slate-400">from {list.length} verified review{list.length > 1 ? "s" : ""}</span></span>
          </div>
        </div>
        <div className="relative mt-12 min-h-[300px]">
          <AnimatePresence mode="wait">
            <motion.div key={`${page}-${per}`} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.45, ease: "easeOut" }}
              drag={pages > 1 ? "x" : false} dragConstraints={{ left: 0, right: 0 }} onDragEnd={(_, i) => { if (i.offset.x < -60) go(1); else if (i.offset.x > 60) go(-1); }}
              className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {shown.map((t) => <TCard key={t.id} t={t} />)}
            </motion.div>
          </AnimatePresence>
        </div>
        {pages > 1 && (
          <div className="mt-8 flex items-center gap-4">
            <button onClick={() => go(-1)} data-testid="testimonials-prev" aria-label="Previous reviews" className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 text-white transition-colors hover:border-[#f5821f] hover:bg-[#f5821f]"><ChevronLeft className="h-5 w-5" /></button>
            <button onClick={() => go(1)} data-testid="testimonials-next" aria-label="Next reviews" className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 text-white transition-colors hover:border-[#f5821f] hover:bg-[#f5821f]"><ChevronRight className="h-5 w-5" /></button>
            <div className="flex gap-1.5">
              {Array.from({ length: pages }).map((_, i) => <button key={i} onClick={() => setPage(i)} data-testid={`testimonials-dot-${i}`} aria-label={`Reviews page ${i + 1}`} className={`h-2 rounded-full transition-[width,background-color] ${i === page ? "w-7 bg-[#f5821f]" : "w-2 bg-white/25"}`} />)}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
