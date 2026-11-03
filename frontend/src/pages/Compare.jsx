import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { GitCompare, X } from "lucide-react";
import { api, fileUrl } from "@/lib/api";
import { useSite } from "@/lib/site";
import { PageHero, EmptyState } from "@/components/site/Bits";

export default function Compare() {
  const { compare, toggleCompare, clearCompare } = useSite();
  const slugs = compare.map((c) => c.slug).join(",");
  const { data: items = [] } = useQuery({ queryKey: ["compare", slugs], queryFn: () => api.get("/products/compare", { params: { slugs } }).then((r) => r.data), enabled: !!slugs });
  const keys = [...new Set(items.flatMap((p) => (p.specs || []).map((s) => s.key)))];
  const val = (p, k) => p.specs?.find((s) => s.key === k)?.value || "—";

  return (
    <div data-testid="compare-page">
      <PageHero eyebrow="Product comparison" title="Compare side by side" text="Add up to four products from the catalogue to compare brand, model and specifications." />
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        {!items.length ? (
          <EmptyState testid="compare-empty" icon={GitCompare} title="Nothing to compare yet" text="Use the Compare button on any product card or product page.">
            <Link to="/products" className="btn-primary">Browse catalogue</Link>
          </EmptyState>
        ) : (
          <>
            <div className="mb-4 flex justify-end"><button data-testid="compare-clear-button" onClick={clearCompare} className="text-sm text-slate-400 hover:text-white">Clear all</button></div>
            <div className="overflow-x-auto scrollbar-thin rounded-2xl border border-white/10">
              <table data-testid="compare-table" className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="bg-white/[0.03]">
                    <th className="w-48 p-5 text-left font-mono text-xs uppercase tracking-widest text-slate-400">Product</th>
                    {items.map((p) => (
                      <th key={p.slug} className="p-5 text-left align-top">
                        <div className="relative">
                          <button data-testid={`compare-remove-${p.slug}`} onClick={() => toggleCompare(p)} className="absolute right-0 top-0 text-slate-500 hover:text-white"><X className="h-4 w-4" /></button>
                          <div className="h-24 w-24 rounded-xl bg-[#0a1430] flex items-center justify-center overflow-hidden">{p.images?.[0] ? <img src={fileUrl(p.images[0])} alt="" className="h-full w-full object-contain" /> : <GitCompare className="h-6 w-6 text-slate-600" />}</div>
                          <Link to={`/products/${p.slug}`} className="mt-3 block font-display text-base text-white hover:text-[color:var(--ntc-sky)]">{p.name}</Link>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[["Brand", (p) => p.brand_name || "—"], ["Model", (p) => p.model || "—"], ["Category", (p) => p.category_name], ["Availability", (p) => (p.in_stock ? "Available" : "On request")]].map(([l, fn]) => (
                    <tr key={l} className="border-t border-white/5"><td className="p-5 text-slate-400">{l}</td>{items.map((p) => <td key={p.slug} className="p-5 text-white">{fn(p)}</td>)}</tr>
                  ))}
                  {keys.map((k) => (
                    <tr key={k} className="border-t border-white/5"><td className="p-5 text-slate-400">{k}</td>{items.map((p) => <td key={p.slug} className="p-5 font-mono text-slate-200">{val(p, k)}</td>)}</tr>
                  ))}
                  <tr className="border-t border-white/5"><td className="p-5" />{items.map((p) => <td key={p.slug} className="p-5"><Link to={`/quote?product=${p.slug}`} className="btn-primary !py-2 !px-4">Quote</Link></td>)}</tr>
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
