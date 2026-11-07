import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, FileText, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api, fileUrl, formatApiError } from "@/lib/api";
import { AdminTitle } from "./AdminLayout";
import { FileUpload } from "./FileUpload";

const CATS = ["Brochures", "Price lists", "Certificates", "Drawings", "Manuals", "General"];
const size = (b) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

export default function AdminDocuments() {
  const qc = useQueryClient();
  const [meta, setMeta] = useState({ title: "", category: "Brochures", notes: "" });
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const { data: docs = [] } = useQuery({ queryKey: ["documents"], queryFn: () => api.get("/admin/documents").then((r) => r.data) });
  const onUploaded = async (f) => {
    try {
      await api.post("/admin/documents", { ...meta, title: meta.title.trim() || f.filename.replace(/\.[^.]+$/, ""), path: f.path, filename: f.filename, size: f.size });
      toast.success("Document saved"); setMeta({ ...meta, title: "", notes: "" }); qc.invalidateQueries({ queryKey: ["documents"] });
    } catch (e) { toast.error(formatApiError(e)); }
  };
  const del = async (d) => { if (!window.confirm(`Delete "${d.title}"?`)) return; try { await api.delete(`/admin/documents/${d.id}`); qc.invalidateQueries({ queryKey: ["documents"] }); } catch (e) { toast.error(formatApiError(e)); } };
  const shown = docs.filter((d) => (!cat || d.category === cat) && (!q || `${d.title} ${d.filename} ${d.notes}`.toLowerCase().includes(q.toLowerCase())));
  return (
    <div data-testid="admin-documents">
      <AdminTitle title="Document Library" text="Files for the NTC team: brochures, price lists, certificates and drawings. Not listed anywhere on the public website." />
      <div className="grid gap-3 rounded-3xl border border-white/10 bg-white/[0.03] p-5 sm:grid-cols-[1.4fr_1fr_1.4fr_auto] sm:items-end">
        <input value={meta.title} onChange={(e) => setMeta({ ...meta, title: e.target.value })} placeholder="Title (optional)" data-testid="doc-title-input" className="input-dark" />
        <select value={meta.category} onChange={(e) => setMeta({ ...meta, category: e.target.value })} data-testid="doc-category-select" className="input-dark">{CATS.map((c) => <option key={c}>{c}</option>)}</select>
        <input value={meta.notes} onChange={(e) => setMeta({ ...meta, notes: e.target.value })} placeholder="Notes (optional)" data-testid="doc-notes-input" className="input-dark" />
        <FileUpload kind="document" label="Upload file" onUploaded={onUploaded} multiple testid="doc-upload" accept=".pdf,.zip,.dwg,.step,.stp,.xlsx,.xls,.docx,.doc,.pptx,.csv,.txt,.jpg,.jpeg,.png" />
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search documents" data-testid="doc-search-input" className="input-dark !pl-9" /></div>
        <select value={cat} onChange={(e) => setCat(e.target.value)} data-testid="doc-filter-category" className="input-dark !w-auto"><option value="">All categories</option>{CATS.map((c) => <option key={c}>{c}</option>)}</select>
      </div>
      <div data-testid="doc-list" className="mt-4 divide-y divide-white/5 overflow-hidden rounded-2xl border border-white/10">
        {shown.length ? shown.map((d) => (
          <div key={d.id} data-testid={`doc-row-${d.id}`} className="flex flex-wrap items-center gap-3 bg-white/[0.02] px-4 py-3">
            <FileText className="h-5 w-5 shrink-0 text-[#f5a25a]" />
            <div className="min-w-0 flex-1"><div className="truncate text-sm font-medium text-white">{d.title}</div><div className="truncate text-xs text-slate-500">{d.category} · {d.filename} · {size(d.size)} · {new Date(d.created_at).toLocaleDateString("en-IN")}{d.notes ? ` · ${d.notes}` : ""}</div></div>
            <a href={fileUrl(d.path)} target="_blank" rel="noreferrer" data-testid={`doc-download-${d.id}`} className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1.5 text-xs text-white"><Download className="h-3.5 w-3.5" />Open</a>
            <button onClick={() => del(d)} data-testid={`doc-delete-${d.id}`} className="rounded-full p-2 text-red-300 hover:bg-red-500/10"><Trash2 className="h-4 w-4" /></button>
          </div>
        )) : <div data-testid="doc-empty" className="p-10 text-center text-sm text-slate-400">{docs.length ? "No documents match." : "No documents yet. Upload your first brochure or price list above."}</div>}
      </div>
    </div>
  );
}
