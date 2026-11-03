import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, Check, X } from "lucide-react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { ICONS, iconFor } from "@/lib/content";
import { AdminTitle } from "./AdminLayout";

const Editor = ({ kind, item, onDone }) => {
  const [f, setF] = useState(item || { name: "", description: "", icon: "box", order: 99 });
  const save = async () => {
    if (!f.name.trim()) return toast.error("Name is required");
    const body = kind === "categories" ? { name: f.name, description: f.description || "", icon: f.icon || "box", order: Number(f.order) || 0, image: f.image || "" } : { name: f.name, description: f.description || "", logo: f.logo || "" };
    try { item?.id ? await api.put(`/admin/${kind}/${item.id}`, body) : await api.post(`/admin/${kind}`, body); toast.success("Saved"); onDone(true); } catch (e) { toast.error(formatApiError(e)); }
  };
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[color:var(--ntc-sky)]/30 bg-[#0a1430] p-3">
      <input data-testid={`${kind}-name-input`} className="input-dark flex-1 min-w-[140px]" placeholder="Name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      <input data-testid={`${kind}-description-input`} className="input-dark flex-[2] min-w-[180px]" placeholder="Description" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
      {kind === "categories" && <select className="input-dark !w-auto" value={f.icon} onChange={(e) => setF({ ...f, icon: e.target.value })}>{Object.keys(ICONS).map((k) => <option key={k}>{k}</option>)}</select>}
      <button data-testid={`${kind}-save-button`} onClick={save} className="rounded-lg bg-[color:var(--ntc-sky)] p-2.5 text-[#04101f]"><Check className="h-4 w-4" /></button>
      <button onClick={() => onDone(false)} className="rounded-lg p-2.5 text-slate-400 hover:bg-white/5"><X className="h-4 w-4" /></button>
    </div>
  );
};

const Panel = ({ kind, title, items, refresh }) => {
  const [edit, setEdit] = useState(null);
  const remove = async (it) => {
    if (!window.confirm(`Delete ${it.name}?`)) return;
    try { await api.delete(`/admin/${kind}/${it.id}`); toast.success("Deleted"); refresh(); } catch (e) { toast.error(formatApiError(e)); }
  };
  const done = (changed) => { setEdit(null); if (changed) refresh(); };
  return (
    <div data-testid={`admin-${kind}-panel`} className="rounded-2xl glass p-6">
      <div className="mb-5 flex items-center justify-between"><h3 className="font-semibold text-white">{title} <span className="font-mono text-xs text-slate-500">({items.length})</span></h3>
        <button data-testid={`admin-add-${kind}-button`} onClick={() => setEdit("new")} className="inline-flex items-center gap-1.5 text-sm text-[color:var(--ntc-sky)]"><Plus className="h-4 w-4" />Add</button></div>
      <div className="space-y-2">
        {edit === "new" && <Editor kind={kind} onDone={done} />}
        {items.map((it) => edit?.id === it.id ? <Editor key={it.id} kind={kind} item={it} onDone={done} /> : (
          <div key={it.id} data-testid={`admin-${kind}-row-${it.slug}`} className="flex items-center gap-3 rounded-xl bg-white/[0.02] px-4 py-3">
            {kind === "categories" && (() => { const I = iconFor(it.icon); return <I className="h-4 w-4 text-[color:var(--ntc-sky)]" />; })()}
            <div className="flex-1 min-w-0"><div className="text-sm text-white">{it.name}</div>{it.description && <div className="truncate text-xs text-slate-500">{it.description}</div>}</div>
            <span className="font-mono text-xs text-slate-500">{it.product_count}</span>
            <button data-testid={`admin-edit-${kind}-${it.slug}`} onClick={() => setEdit(it)} className="rounded-lg p-2 text-slate-300 hover:bg-white/5"><Pencil className="h-4 w-4" /></button>
            <button data-testid={`admin-delete-${kind}-${it.slug}`} onClick={() => remove(it)} className="rounded-lg p-2 text-red-400 hover:bg-red-500/10"><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
        {!items.length && edit !== "new" && <p className="text-sm text-slate-500">None yet.</p>}
      </div>
    </div>
  );
};

export default function AdminCatalog() {
  const qc = useQueryClient();
  const { data: cats = [] } = useQuery({ queryKey: ["categories"], queryFn: () => api.get("/categories").then((r) => r.data) });
  const { data: brands = [] } = useQuery({ queryKey: ["brands"], queryFn: () => api.get("/brands").then((r) => r.data) });
  const refresh = () => qc.invalidateQueries();
  return (
    <div data-testid="admin-catalog-page">
      <AdminTitle title="Categories & Brands" text="Organise how products are grouped and filtered in the catalogue." />
      <div className="grid xl:grid-cols-2 gap-6">
        <Panel kind="categories" title="Categories" items={cats} refresh={refresh} />
        <Panel kind="brands" title="Brands" items={brands} refresh={refresh} />
      </div>
    </div>
  );
}
