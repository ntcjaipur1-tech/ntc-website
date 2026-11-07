import { useState } from "react";
import { Plus, Trash2, X, Loader2, FileText, Box } from "lucide-react";
import { toast } from "sonner";
import { api, fileUrl, formatApiError } from "@/lib/api";
import { VIEWER_SHAPES } from "@/lib/content";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { FileUpload } from "./FileUpload";
import { AiCopyButton } from "@/components/site/AiTools";

const EMPTY = { name: "", model: "", brand: "", category: "", short_description: "", overview: "", specs: [], features: [], applications: [], faqs: [], images: [], model_3d: "", viewer_shape: "auto", datasheet: "", downloads: [], featured: false, in_stock: true, showcase: false, showcase_order: 99 };

const L = ({ label, children, className = "" }) => <label className={`block ${className}`}><span className="mb-1.5 block text-xs text-slate-400">{label}</span>{children}</label>;

const Rows = ({ rows, fields, onChange, addLabel, testid }) => (
  <div className="space-y-2">
    {rows.map((r, i) => (
      <div key={i} className="flex gap-2">
        {fields.map(([k, ph, wide]) => (
          <input key={k} data-testid={`${testid}-${k}-${i}`} placeholder={ph} value={r[k]} onChange={(e) => onChange(rows.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))} className={`input-dark ${wide ? "flex-[2]" : "flex-1"}`} />
        ))}
        <button type="button" onClick={() => onChange(rows.filter((_, j) => j !== i))} className="px-2 text-slate-500 hover:text-red-400"><Trash2 className="h-4 w-4" /></button>
      </div>
    ))}
    <button type="button" data-testid={`${testid}-add`} onClick={() => onChange([...rows, Object.fromEntries(fields.map(([k]) => [k, ""]))])} className="inline-flex items-center gap-1.5 text-xs text-[color:var(--ntc-sky)]"><Plus className="h-3.5 w-3.5" />{addLabel}</button>
  </div>
);

export const ProductEditor = ({ open, onOpenChange, product, cats, brands, onSaved }) => {
  const [f, setF] = useState(() => (product ? { ...EMPTY, ...product } : { ...EMPTY }));
  const [lines, setLines] = useState({ features: (product?.features || []).join("\n"), applications: (product?.applications || []).join("\n") });
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));

  const save = async (e) => {
    e.preventDefault();
    if (!f.category) return toast.error("Choose a category");
    setBusy(true);
    const toList = (s) => s.split("\n").map((x) => x.trim()).filter(Boolean);
    const body = {
      ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, f[k]])),
      features: toList(lines.features), applications: toList(lines.applications),
      specs: f.specs.filter((s) => s.key && s.value), faqs: f.faqs.filter((q) => q.q && q.a), downloads: f.downloads.filter((d) => d.path),
    };
    try {
      const { data } = product ? await api.put(`/admin/products/${product.id}`, body) : await api.post("/admin/products", body);
      toast.success(product ? "Product updated" : "Product created");
      onSaved(data);
    } catch (err) { toast.error(formatApiError(err)); }
    setBusy(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid="product-editor-dialog" className="max-w-4xl bg-[#081738] border-[rgba(98,196,236,0.2)] max-h-[92vh] overflow-y-auto">
        <DialogHeader><DialogTitle className="text-white">{product ? "Edit product" : "Add product"}</DialogTitle></DialogHeader>
        <form onSubmit={save} className="space-y-8">
          <section className="grid sm:grid-cols-2 gap-4">
            <L label="Product name *"><input required data-testid="editor-name-input" className="input-dark" value={f.name} onChange={(e) => set("name", e.target.value)} /></L>
            <L label="Model / part number"><input data-testid="editor-model-input" className="input-dark" value={f.model} onChange={(e) => set("model", e.target.value)} /></L>
            <L label="Category *"><select data-testid="editor-category-select" className="input-dark" value={f.category} onChange={(e) => set("category", e.target.value)}><option value="">Select…</option>{cats.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></L>
            <L label="Brand"><select data-testid="editor-brand-select" className="input-dark" value={f.brand} onChange={(e) => set("brand", e.target.value)}><option value="">—</option>{brands.map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}</select></L>
            <L label="Short description" className="sm:col-span-2"><input data-testid="editor-short-input" className="input-dark" value={f.short_description} onChange={(e) => set("short_description", e.target.value)} /></L>
            <AiCopyButton f={f} onApply={(d) => { setF((x) => ({ ...x, short_description: d.short_description || x.short_description, overview: d.overview || x.overview, faqs: d.faqs?.length ? d.faqs : x.faqs })); setLines((l) => ({ features: d.features?.length ? d.features.join("\n") : l.features, applications: d.applications?.length ? d.applications.join("\n") : l.applications })); }} />
            <L label="Overview" className="sm:col-span-2"><textarea rows={4} data-testid="editor-overview-input" className="input-dark" value={f.overview} onChange={(e) => set("overview", e.target.value)} /></L>
            <div className="flex flex-wrap items-center gap-6 sm:col-span-2">
              <label className="flex items-center gap-2 text-sm text-slate-300"><Switch data-testid="editor-featured-switch" checked={f.featured} onCheckedChange={(v) => set("featured", v)} />Featured on homepage</label>
              <label className="flex items-center gap-2 text-sm text-slate-300"><Switch data-testid="editor-stock-switch" checked={f.in_stock} onCheckedChange={(v) => set("in_stock", v)} />Available</label>
              <label className="flex items-center gap-2 text-sm text-slate-300"><Switch data-testid="editor-showcase-switch" checked={f.showcase} onCheckedChange={(v) => set("showcase", v)} />Homepage priority</label>
              {f.showcase && <input type="number" data-testid="editor-showcase-order" title="Cube order" className="input-dark !w-20" value={f.showcase_order} onChange={(e) => set("showcase_order", Number(e.target.value) || 0)} />}
            </div>
          </section>

          <section><h4 className="eyebrow mb-3">Specifications</h4><Rows testid="editor-spec" rows={f.specs} fields={[["key", "e.g. Input voltage"], ["value", "e.g. 24 V DC", true]]} onChange={(v) => set("specs", v)} addLabel="Add specification" /></section>

          <section className="grid sm:grid-cols-2 gap-4">
            <L label="Features (one per line)"><textarea rows={4} data-testid="editor-features-input" className="input-dark" value={lines.features} onChange={(e) => setLines({ ...lines, features: e.target.value })} /></L>
            <L label="Applications (one per line)"><textarea rows={4} data-testid="editor-applications-input" className="input-dark" value={lines.applications} onChange={(e) => setLines({ ...lines, applications: e.target.value })} /></L>
          </section>

          <section><h4 className="eyebrow mb-3">FAQs</h4><Rows testid="editor-faq" rows={f.faqs} fields={[["q", "Question"], ["a", "Answer", true]]} onChange={(v) => set("faqs", v)} addLabel="Add FAQ" /></section>

          <section>
            <h4 className="eyebrow mb-3">Images</h4>
            <div className="flex flex-wrap gap-3">
              {f.images.map((im) => (
                <div key={im} className="relative h-24 w-24 rounded-lg border border-white/10 bg-[#061334]">
                  <img src={fileUrl(im)} alt="" className="h-full w-full object-contain" />
                  <button type="button" onClick={() => set("images", f.images.filter((x) => x !== im))} className="absolute -right-2 -top-2 rounded-full bg-red-500 p-1"><X className="h-3 w-3" /></button>
                </div>
              ))}
              <FileUpload testid="editor-image-upload" kind="image" accept="image/png,image/jpeg,image/webp" multiple label="Upload images" onUploaded={(d) => setF((x) => ({ ...x, images: [...x.images, d.path] }))} />
            </div>
          </section>

          <section className="grid sm:grid-cols-2 gap-6">
            <div>
              <h4 className="eyebrow mb-3">3D model</h4>
              <p className="mb-3 text-xs text-slate-500">Upload a licensed .glb model. Without one, a representative 3D model is shown.</p>
              {f.model_3d ? <div className="mb-3 flex items-center gap-2 text-sm text-slate-200"><Box className="h-4 w-4 text-[color:var(--ntc-sky)]" />GLB uploaded<button type="button" onClick={() => set("model_3d", "")} className="text-red-400 text-xs">Remove</button></div> : null}
              <FileUpload testid="editor-model-upload" kind="model" accept=".glb,.gltf" label="Upload .glb model" onUploaded={(d) => set("model_3d", d.path)} />
              <L label="Representative 3D shape" className="mt-4"><select data-testid="editor-shape-select" className="input-dark" value={f.viewer_shape} onChange={(e) => set("viewer_shape", e.target.value)}>{VIEWER_SHAPES.map((s) => <option key={s} value={s}>{s === "auto" ? "Auto (by category)" : s.toUpperCase()}</option>)}</select></L>
            </div>
            <div>
              <h4 className="eyebrow mb-3">Datasheet & downloads</h4>
              {f.datasheet ? <div className="mb-3 flex items-center gap-2 text-sm text-slate-200"><FileText className="h-4 w-4 text-[color:var(--ntc-sky)]" /><a href={fileUrl(f.datasheet)} target="_blank" rel="noreferrer" className="underline">Datasheet PDF</a><button type="button" onClick={() => set("datasheet", "")} className="text-red-400 text-xs">Remove</button></div> : null}
              <FileUpload testid="editor-datasheet-upload" kind="datasheet" accept="application/pdf" label="Upload datasheet PDF" onUploaded={(d) => set("datasheet", d.path)} />
              <div className="mt-4 space-y-2">
                {f.downloads.map((d, i) => (
                  <div key={d.path} className="flex gap-2"><input className="input-dark" value={d.label} onChange={(e) => set("downloads", f.downloads.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} /><button type="button" onClick={() => set("downloads", f.downloads.filter((_, j) => j !== i))} className="px-2 text-slate-500 hover:text-red-400"><Trash2 className="h-4 w-4" /></button></div>
                ))}
                <FileUpload testid="editor-download-upload" kind="download" accept=".pdf,.zip,.dwg,.step,.stp,.xlsx,.docx,.csv,.txt" label="Add download file" onUploaded={(d) => setF((x) => ({ ...x, downloads: [...x.downloads, { label: d.filename, path: d.path }] }))} />
              </div>
            </div>
          </section>

          <div className="flex justify-end gap-3 border-t border-white/5 pt-6">
            <button type="button" onClick={() => onOpenChange(false)} className="btn-ghost">Cancel</button>
            <button data-testid="editor-save-button" disabled={busy} className="btn-primary">{busy && <Loader2 className="h-4 w-4 animate-spin" />}Save product</button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
