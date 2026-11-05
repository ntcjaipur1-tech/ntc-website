import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { api, fileUrl } from "@/lib/api";
import { displayName } from "@/lib/content";

const SHORT = { "energy-power-meters": "Meters", "process-controllers": "Controllers", "power-quality": "Power Quality", "current-transformers": "CTs", "apfc-controllers": "APFC", "industrial-lighting": "Lighting" };

const MegaPanel = ({ cat, onEnter, onLeave }) => {
  const { data } = useQuery({ queryKey: ["mega", cat.slug], queryFn: () => api.get("/products", { params: { category: cat.slug, limit: 6, sort: "brand", group: true } }).then((r) => r.data) });
  return (
    <div data-testid={`category-mega-${cat.slug}`} onMouseEnter={onEnter} onMouseLeave={onLeave} className="absolute inset-x-0 top-full hidden md:block border-t border-slate-200 bg-white shadow-[0_24px_50px_rgba(10,42,102,0.15)]">
      <div className="mx-auto max-w-7xl px-8 py-6 grid grid-cols-12 gap-8">
        <div className="col-span-3">
          <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#0f4fb0]">{cat.product_count} products</div>
          <div className="mt-2 font-display text-xl font-semibold text-[#0a2a66]">{cat.name}</div>
          <p className="mt-2 text-sm text-slate-500 line-clamp-3">{cat.description}</p>
          <Link to={`/products?category=${cat.slug}`} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0a2a66] hover:text-[#0f4fb0]">View all <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <div className="col-span-9 grid grid-cols-3 gap-3">
          {(data?.items || []).map((p) => (
            <Link key={p.slug} to={`/products/${p.slug}`} className="flex items-center gap-3 rounded-xl border border-slate-100 p-2.5 hover:border-[#0f4fb0]/40 hover:bg-[#f4f7fb] transition-colors">
              <span className="relative h-12 w-12 shrink-0 rounded-lg bg-white border border-slate-100 overflow-hidden">{p.images?.[0] && <img src={fileUrl(p.images[0])} alt="" className="absolute inset-0 h-full w-full object-contain p-1" />}</span>
              <span className="min-w-0"><span className="block truncate text-sm font-medium text-[#0a2a66]">{displayName(p)}</span><span className="block truncate font-mono text-[11px] text-slate-500">{p.brand_name} · {p.variant_count > 1 ? `${p.variant_count} models` : p.model}</span></span>
            </Link>
          ))}
        </div>
      </div>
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
  const active = list.find((c) => c.slug === open);
  if (!list.length) return null;
  return (
    <div data-testid="home-category-bar" className="relative border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-2 sm:px-6">
        <div className="flex gap-1 overflow-x-auto scrollbar-thin [justify-content:safe_center]">
          {list.map((c) => (
            <Link key={c.slug} to={`/products?category=${c.slug}`} data-testid={`category-bar-${c.slug}`}
              onMouseEnter={() => enter(c.slug)} onMouseLeave={leave}
              className={`group relative shrink-0 whitespace-nowrap px-2.5 lg:px-3 py-3 text-[14.5px] font-semibold transition-colors ${open === c.slug ? "text-[#0f4fb0]" : "text-[#0f172a] hover:text-[#0f4fb0]"}`}>
              {SHORT[c.slug] || c.name}
              <span className={`absolute inset-x-2.5 lg:inset-x-3 bottom-0 h-[2px] origin-left bg-[#0f4fb0] transition-transform duration-300 ${open === c.slug ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"}`} />
            </Link>
          ))}
        </div>
      </div>
      {active && <MegaPanel cat={active} onEnter={() => enter(active.slug)} onLeave={leave} />}
    </div>
  );
};
