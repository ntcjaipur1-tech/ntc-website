import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ChevronDown } from "lucide-react";
import { api, fileUrl } from "@/lib/api";

const SHORT = { "energy-power-meters": "Meters", "process-controllers": "Controllers", "power-quality": "Power Quality", "current-transformers": "CTs", "apfc-controllers": "APFC", "industrial-lighting": "Lighting" };
const MAX_ITEMS = 8;
const typeLink = (cat, t) => `/products?category=${cat}&product_type=${encodeURIComponent(t)}`;
const tid = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
const norm = (w) => w.toLowerCase().replace(/s$/, "");
const shortLabel = (label, heading) => {
  const hw = new Set(heading.split(/\s+/).map(norm));
  const words = label.split(/\s+/);
  while (words.length > 1 && hw.has(norm(words[words.length - 1]))) words.pop();
  return words.join(" ");
};

const useMenu = (slug) => useQuery({ queryKey: ["cat-menu", slug], queryFn: () => api.get(`/categories/${slug}/menu`).then((r) => r.data), enabled: !!slug, staleTime: 300000 });

const balance = (groups, n) => {
  const cols = Array.from({ length: n }, () => ({ h: 0, groups: [] }));
  groups.forEach((g) => {
    const c = cols.reduce((a, b) => (b.h < a.h ? b : a));
    c.groups.push(g);
    c.h += 2 + Math.min(g.items.length, MAX_ITEMS) + (g.items.length > MAX_ITEMS ? 1 : 0);
  });
  return cols.filter((c) => c.groups.length);
};

const Group = ({ cat, g }) => (
  <div data-testid={`mega-group-${tid(g.type)}`} className="mb-6 last:mb-0">
    <Link to={typeLink(cat.slug, g.type)} data-testid={`mega-heading-${tid(g.type)}`} className="block text-[17px] font-bold leading-snug text-[#0f172a] hover:text-[#0f4fb0] transition-colors">{g.type}</Link>
    <ul className="mt-2.5 space-y-[7px]">
      {g.items.slice(0, MAX_ITEMS).map((it) => (
        <li key={it.slug}>
          <Link to={`/products/${it.slug}`} data-testid={`mega-item-${it.slug}`} className="group/item inline-flex items-baseline gap-1.5 text-[15px] leading-snug text-[#334155] transition-colors hover:text-[#0f4fb0]">
            <span className="transition-transform duration-200 group-hover/item:translate-x-0.5">{shortLabel(it.label, g.type)}</span>
            {it.models > 1 && <span className="font-mono text-[10px] text-slate-400">{it.models}</span>}
          </Link>
        </li>
      ))}
      {g.items.length > MAX_ITEMS && (
        <li><Link to={typeLink(cat.slug, g.type)} data-testid={`mega-more-${tid(g.type)}`} className="inline-flex items-center gap-1 text-[14px] font-semibold text-[#0f4fb0] hover:underline">View all {g.items.length} <ArrowRight className="h-3.5 w-3.5" /></Link></li>
      )}
    </ul>
  </div>
);

const MegaPanel = ({ cat, onEnter, onLeave }) => {
  const { data: groups = [] } = useMenu(cat.slug);
  const [wide, setWide] = useState(typeof window !== "undefined" ? window.innerWidth >= 1280 : true);
  useEffect(() => { const on = () => setWide(window.innerWidth >= 1280); window.addEventListener("resize", on); return () => window.removeEventListener("resize", on); }, []);
  const cols = balance(groups, wide ? 5 : 4);
  const img = cat.image || groups.flatMap((g) => g.items).find((i) => i.image)?.image;
  return (
    <div data-testid={`category-mega-${cat.slug}`} onMouseEnter={onEnter} onMouseLeave={onLeave} className="absolute inset-x-0 top-full hidden md:block border-t border-slate-200 bg-white shadow-[0_24px_50px_rgba(15,23,42,0.18)] animate-in fade-in-0 slide-in-from-top-1 duration-200">
      <div className="flex max-h-[calc(100vh-190px)] overflow-y-auto">
        <div className="flex flex-1 min-w-0 py-6">
          {cols.length ? cols.map((c, i) => (
            <div key={i} data-testid={`mega-column-${i}`} className="flex-1 min-w-0 border-l border-slate-200 first:border-l-0 px-5 xl:px-6">
              {c.groups.map((g) => <Group key={g.type} cat={cat} g={g} />)}
            </div>
          )) : <div className="px-6 text-sm text-slate-400">Loading…</div>}
        </div>
        <div className="hidden lg:flex w-[230px] xl:w-[260px] shrink-0 flex-col py-6 pr-6">
          {img && <div className="flex aspect-[4/3] items-center justify-center rounded-l-2xl rounded-r-md border border-slate-200 bg-gradient-to-b from-white to-slate-50 p-4"><img src={fileUrl(img)} alt={cat.name} data-testid="mega-image" className="max-h-full max-w-full object-contain" /></div>}
          <div className="mt-4 text-[13px] text-slate-500 line-clamp-3">{cat.description}</div>
          <Link to={`/products?category=${cat.slug}`} data-testid={`mega-view-all-${cat.slug}`} className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-[#0f172a] hover:text-[#0f4fb0]">View all {cat.product_count} {cat.name} <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </div>
    </div>
  );
};

const MobilePanel = ({ cat }) => {
  const { data: groups = [] } = useMenu(cat.slug);
  const [openType, setOpenType] = useState(null);
  return (
    <div data-testid={`category-mobile-${cat.slug}`} className="md:hidden border-t border-slate-200 bg-white max-h-[65vh] overflow-y-auto">
      <Link to={`/products?category=${cat.slug}`} data-testid={`mobile-mega-view-all-${cat.slug}`} className="flex items-center justify-between px-5 py-3.5 text-[15px] font-bold text-[#0f172a] border-b border-slate-100">All {cat.name} <ArrowRight className="h-4 w-4" /></Link>
      {groups.map((g) => {
        const on = openType === g.type;
        return (
          <div key={g.type} className="border-b border-slate-100">
            <button type="button" onClick={() => setOpenType(on ? null : g.type)} data-testid={`mobile-mega-toggle-${tid(g.type)}`} className="flex w-full items-center justify-between px-5 py-3.5 text-left text-[15px] font-semibold text-[#0f172a]">
              {g.type}<span className="flex items-center gap-2 text-xs text-slate-400">{g.series}<ChevronDown className={`h-4 w-4 transition-transform ${on ? "rotate-180" : ""}`} /></span>
            </button>
            {on && (
              <ul className="pb-3 pl-8 pr-5 space-y-2.5">
                {g.items.map((it) => <li key={it.slug}><Link to={`/products/${it.slug}`} data-testid={`mobile-mega-item-${it.slug}`} className="text-[14px] text-[#334155]">{shortLabel(it.label, g.type)}</Link></li>)}
                <li><Link to={typeLink(cat.slug, g.type)} className="text-[13px] font-semibold text-[#0f4fb0]">View all {g.type}</Link></li>
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
};

export const CategoryBar = () => {
  const { data: cats = [] } = useQuery({ queryKey: ["categories"], queryFn: () => api.get("/categories").then((r) => r.data) });
  const [open, setOpen] = useState(null);
  const [timer, setTimer] = useState(null);
  const list = cats.filter((c) => c.product_count > 0);
  const enter = (slug) => { clearTimeout(timer); setOpen(slug); };
  const leave = () => setTimer(setTimeout(() => setOpen(null), 150));
  const touchRef = useRef(false);
  const onClick = (e, slug) => { if (touchRef.current || window.innerWidth < 768) { e.preventDefault(); setOpen((o) => (o === slug ? null : slug)); } };
  const active = list.find((c) => c.slug === open);
  if (!list.length) return null;
  return (
    <div data-testid="home-category-bar" className="relative border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-2 sm:px-6">
        <div className="flex overflow-x-auto scrollbar-thin [justify-content:safe_center]">
          {list.map((c) => (
            <Link key={c.slug} to={`/products?category=${c.slug}`} data-testid={`category-bar-${c.slug}`}
              onPointerEnter={(e) => e.pointerType === "mouse" && window.innerWidth >= 768 && enter(c.slug)} onPointerLeave={(e) => e.pointerType === "mouse" && window.innerWidth >= 768 && leave()}
              onPointerDown={(e) => { touchRef.current = e.pointerType !== "mouse"; }} onClick={(e) => onClick(e, c.slug)}
              className={`relative shrink-0 whitespace-nowrap px-3 lg:px-3.5 py-3 text-[14.5px] font-semibold transition-colors ${open === c.slug ? "bg-[#0f172a] text-white" : "text-[#0f172a] hover:bg-slate-100"}`}>
              {SHORT[c.slug] || c.name}
            </Link>
          ))}
        </div>
      </div>
      {active && <MegaPanel cat={active} onEnter={() => enter(active.slug)} onLeave={leave} />}
      {active && <MobilePanel cat={active} />}
    </div>
  );
};
