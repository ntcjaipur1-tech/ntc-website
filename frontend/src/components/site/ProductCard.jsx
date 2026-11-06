import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, GitCompare, Check, ListPlus } from "lucide-react";
import { fileUrl } from "@/lib/api";
import { useSite } from "@/lib/site";
import { iconFor, displayName } from "@/lib/content";

export const ProductThumb = ({ product, icon = "box", className = "" }) => {
  const Icon = iconFor(icon);
  const [broken, setBroken] = useState(false);
  if (product.images?.[0] && !broken) return <img src={fileUrl(product.images[0])} alt={product.name} loading="lazy" onError={() => setBroken(true)} className={`absolute inset-0 h-full w-full object-contain p-6 transition-transform duration-500 group-hover:scale-105 ${className}`} />;
  return (
    <div className="absolute inset-0 flex items-center justify-center grid-bg bg-[#0c1d4a]">
      <div className="absolute h-28 w-28 rounded-full bg-[color:var(--ntc-sky)]/10 blur-2xl" />
      <Icon className="relative h-14 w-14 text-[color:var(--ntc-sky)]/80" strokeWidth={1.1} />
    </div>
  );
};

export const ProductCard = ({ product, icon }) => {
  const { toggleCompare, inCompare, addToBasket, removeFromBasket, inBasket } = useSite();
  const active = inCompare(product.slug);
  return (
    <div data-testid={`product-card-${product.slug}`} className="group relative flex flex-col rounded-2xl glass card-hover overflow-hidden">
      <Link to={`/products/${product.slug}`} className={`relative block aspect-[4/3] ${product.images?.[0] ? "bg-white" : "bg-gradient-to-b from-[#0f2356] to-[#0a1a44]"}`}>
        <ProductThumb product={product} icon={icon} />
        {product.featured && <span className="absolute left-4 top-4 rounded-full bg-[color:var(--ntc-mauve)]/20 border border-[color:var(--ntc-mauve)]/50 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-[#e3b8e8]">Featured</span>}
        <span className="absolute right-4 top-4 rounded-full bg-[#0a2a66]/85 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-[color:var(--ntc-sky)]">3D</span>
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <div className="font-mono text-[11px] uppercase tracking-widest text-[color:var(--ntc-sky)]">{product.brand_name || "—"} · {product.category_name}</div>
        <Link to={`/products/${product.slug}`} data-testid={`product-card-link-${product.slug}`} className="mt-2 font-display text-lg font-semibold text-white leading-snug hover:text-[color:var(--ntc-sky)] transition-colors">{displayName(product)}</Link>
        {product.model && <div className="mt-1 flex items-center gap-2 font-mono text-xs text-slate-400"><span className="truncate">{product.variant_count > 1 ? product.series_name : `Model: ${product.model}`}</span>{product.variant_count > 1 && <span data-testid={`product-card-variants-${product.slug}`} className="shrink-0 rounded-full bg-[color:var(--ntc-sky)]/15 px-2 py-0.5 text-[10px] font-semibold text-[color:var(--ntc-sky)]">{product.variant_count} models</span>}</div>}
        {product.short_description && <p className="mt-3 text-sm text-[color:var(--ntc-muted)] line-clamp-2">{product.short_description}</p>}
        <div className="mt-auto flex items-center justify-between pt-5">
          <button data-testid={`product-card-compare-${product.slug}`} onClick={() => toggleCompare(product)} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs transition-colors ${active ? "bg-[color:var(--ntc-sky)] text-[#061334]" : "border border-white/10 text-slate-300 hover:border-[color:var(--ntc-sky)]"}`}>
            {active ? <Check className="h-3.5 w-3.5" /> : <GitCompare className="h-3.5 w-3.5" />} {active ? "Added" : "Compare"}
          </button>
          <div className="flex items-center gap-1.5">
            <button data-testid={`product-card-quote-${product.slug}`} onClick={() => (inBasket(product.slug) ? removeFromBasket(product.slug) : addToBasket(product))} title={inBasket(product.slug) ? "In quote list" : "Add to quote list"} className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs transition-colors ${inBasket(product.slug) ? "bg-[#f5821f] text-white" : "border border-white/10 text-slate-300 hover:border-[#f5821f]"}`}>
              {inBasket(product.slug) ? <Check className="h-3.5 w-3.5" /> : <ListPlus className="h-3.5 w-3.5" />} Quote
            </button>
            <Link to={`/products/${product.slug}`} className="inline-flex items-center gap-1 px-1 text-sm text-white hover:text-[color:var(--ntc-sky)]">View <ArrowUpRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </div>
    </div>
  );
};
