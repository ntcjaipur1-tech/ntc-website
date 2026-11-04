import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, Search, ExternalLink, Star } from "lucide-react";
import { toast } from "sonner";
import { api, fileUrl, formatApiError } from "@/lib/api";
import { AdminTitle } from "./AdminLayout";
import { ProductEditor } from "./ProductEditor";

export default function AdminProducts() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState(null);
  const { data } = useQuery({ queryKey: ["admin-products", q], queryFn: () => api.get("/products", { params: { q: q || undefined, limit: 1000 } }).then((r) => r.data) });
  const { data: cats = [] } = useQuery({ queryKey: ["categories"], queryFn: () => api.get("/categories").then((r) => r.data) });
  const { data: brands = [] } = useQuery({ queryKey: ["brands"], queryFn: () => api.get("/brands").then((r) => r.data) });
  const refresh = () => qc.invalidateQueries();

  const remove = async (p) => {
    if (!window.confirm(`Delete ${p.name}?`)) return;
    try { await api.delete(`/admin/products/${p.id}`); toast.success("Deleted"); refresh(); } catch (e) { toast.error(formatApiError(e)); }
  };

  return (
    <div data-testid="admin-products-page">
      <AdminTitle title="Products" text={`${data?.total ?? 0} products in catalogue`}>
        <button data-testid="admin-add-product-button" onClick={() => setEdit("new")} className="btn-primary !py-2.5"><Plus className="h-4 w-4" />Add product</button>
      </AdminTitle>
      <div className="mb-5 flex items-center gap-2 glass rounded-xl px-4 max-w-md"><Search className="h-4 w-4 text-slate-400" /><input data-testid="admin-products-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" className="flex-1 bg-transparent py-2.5 text-sm text-white outline-none" /></div>
      <div className="overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-white/[0.03] text-left text-xs uppercase tracking-wider text-slate-400"><tr><th className="p-4">Product</th><th className="p-4">Brand</th><th className="p-4">Category</th><th className="p-4">Assets</th><th className="p-4 text-right">Actions</th></tr></thead>
          <tbody>
            {(data?.items || []).map((p) => (
              <tr key={p.id} data-testid={`admin-product-row-${p.slug}`} className="border-t border-white/5">
                <td className="p-4"><div className="flex items-center gap-3"><div className="h-11 w-11 shrink-0 rounded-lg bg-[#0a1430] overflow-hidden">{p.images?.[0] && <img src={fileUrl(p.images[0])} alt="" className="h-full w-full object-contain" />}</div><div><div className="flex items-center gap-1.5 text-white">{p.name}{p.featured && <Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400" />}</div><div className="font-mono text-xs text-slate-500">{p.model}</div></div></div></td>
                <td className="p-4 text-slate-300">{p.brand_name || "—"}</td>
                <td className="p-4 text-slate-300">{p.category_name}</td>
                <td className="p-4 font-mono text-xs text-slate-400">{p.images?.length || 0} img · {p.model_3d ? "GLB" : "3D auto"} · {p.datasheet ? "PDF" : "no PDF"}</td>
                <td className="p-4"><div className="flex justify-end gap-1">
                  <Link to={`/products/${p.slug}`} target="_blank" className="rounded-lg p-2 text-slate-400 hover:bg-white/5"><ExternalLink className="h-4 w-4" /></Link>
                  <button data-testid={`admin-edit-product-${p.slug}`} onClick={() => setEdit(p)} className="rounded-lg p-2 text-slate-300 hover:bg-white/5"><Pencil className="h-4 w-4" /></button>
                  <button data-testid={`admin-delete-product-${p.slug}`} onClick={() => remove(p)} className="rounded-lg p-2 text-red-400 hover:bg-red-500/10"><Trash2 className="h-4 w-4" /></button>
                </div></td>
              </tr>
            ))}
            {!data?.items?.length && <tr><td colSpan={5} className="p-10 text-center text-slate-500">No products yet. Click "Add product" to create your first one.</td></tr>}
          </tbody>
        </table>
      </div>
      {edit && <ProductEditor key={edit === "new" ? "new" : edit.id} open onOpenChange={(o) => !o && setEdit(null)} product={edit === "new" ? null : edit} cats={cats} brands={brands} onSaved={() => { setEdit(null); refresh(); }} />}
    </div>
  );
}
