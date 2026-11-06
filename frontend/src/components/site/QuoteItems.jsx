import { Link } from "react-router-dom";
import { Plus, Trash2, Package } from "lucide-react";
import { fileUrl, waLink } from "@/lib/api";
import { WhatsAppIcon } from "./Bits";

export const waListText = (rows) =>
  `Hello NTC, I would like a quotation for these products:\n${rows.map((r, i) => `${i + 1}. ${r.product}${r.brand_model ? ` (${r.brand_model})` : ""} - Qty: ${r.quantity || "-"}`).join("\n")}\n\nPlease share price and availability.`;

export const emptyItem = () => ({ key: Math.random().toString(36).slice(2), product: "", product_slug: "", brand_model: "", quantity: "", image: "" });

export const ItemsEditor = ({ items, setItems, onRemove, testPrefix, compact }) => {
  const listed = items.filter((i) => i.product.trim());
  const upd = (i, k) => (e) => setItems(items.map((it, j) => (j === i ? { ...it, [k]: e.target.value } : it)));
  const remove = (i) => { onRemove?.(items[i]); const next = items.filter((_, j) => j !== i); setItems(next.length ? next : [emptyItem()]); };
  return (
    <div data-testid={`${testPrefix}-items`} className={compact ? "" : "sm:col-span-2"}>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-medium text-slate-300">Products {items.length > 1 && <span className="text-slate-500">({items.length})</span>}</span>
        {!compact && <Link to="/products" className="text-xs text-[color:var(--ntc-sky)] hover:underline">Browse catalogue</Link>}
      </div>
      <div className="space-y-2.5">
        {items.map((it, i) => (
          <div key={it.key} data-testid={`${testPrefix}-item-${i}`} className={`grid gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-2.5 ${compact ? "grid-cols-[1fr_70px_32px]" : "grid-cols-[40px_1fr_64px_32px] sm:grid-cols-[44px_1.6fr_1.2fr_90px_36px]"} items-center`}>
            {!compact && (
              <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg bg-white">
                {it.image ? <img src={fileUrl(it.image)} alt="" className="h-full w-full object-contain" /> : <Package className="h-4 w-4 text-slate-400" />}
              </span>
            )}
            <input data-testid={`${testPrefix}-item-product-${i}`} className="input-dark !py-2" value={it.product} onChange={upd(i, "product")} placeholder="Product, e.g. VFD, PLC" />
            {!compact && <input data-testid={`${testPrefix}-item-brand-${i}`} className="input-dark !py-2 order-last col-start-2 col-span-3 sm:order-none sm:col-start-auto sm:col-span-1" value={it.brand_model} onChange={upd(i, "brand_model")} placeholder="Brand / model" />}
            <input data-testid={`${testPrefix}-item-qty-${i}`} className="input-dark !py-2" value={it.quantity} onChange={upd(i, "quantity")} placeholder="Qty" />
            <button type="button" onClick={() => remove(i)} data-testid={`${testPrefix}-item-remove-${i}`} aria-label="Remove product" className={`flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-red-500/15 hover:text-red-300`}><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
      </div>
      {items.length < 30 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setItems([...items, emptyItem()])} data-testid={`${testPrefix}-add-item`} className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-white/20 px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-[#f5821f] hover:text-white">
            <Plus className="h-3.5 w-3.5" />Add another product
          </button>
          {listed.length > 0 && (
            <a href={waLink(waListText(listed))} target="_blank" rel="noreferrer" data-testid={`${testPrefix}-share-whatsapp`} className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-4 py-2 text-xs font-semibold text-white transition-[transform,background-color] hover:-translate-y-0.5 hover:bg-[#1ebe5a]">
              <WhatsAppIcon className="h-3.5 w-3.5" />Send list on WhatsApp
            </a>
          )}
        </div>
      )}
    </div>
  );
};
