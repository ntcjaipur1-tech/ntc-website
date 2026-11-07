import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, ImagePlus, Loader2, Trash2, Wand2, Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { api, fileUrl, formatApiError } from "@/lib/api";
import { AdminTitle } from "./AdminLayout";

const PRESETS = [["banner", "Marketing banner", "e.g. Automation products for Rajasthan industries, PLC panel close-up"], ["industry", "Industry image", "e.g. Textile mill with motor drives and control panels"], ["product", "Missing product photo", "Optional extra details about the look"]];

const Gallery = ({ items, onChange }) => {
  const del = async (img) => { if (!window.confirm("Delete this image?")) return; try { await api.delete(`/admin/ai/images/${img.id}`); onChange(); } catch (e) { toast.error(formatApiError(e)); } };
  const apply = async (img) => {
    if (!window.confirm("Add this AI image as the product's main photo? It is an AI illustration, not a real photo of the product.")) return;
    try { await api.post(`/admin/ai/images/${img.id}/apply`); toast.success("Added to the product"); onChange(); } catch (e) { toast.error(formatApiError(e)); }
  };
  if (!items.length) return <div data-testid="ai-gallery-empty" className="rounded-2xl border border-dashed border-white/10 p-10 text-center text-sm text-slate-400">Generated images will appear here.</div>;
  return (
    <div data-testid="ai-gallery" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((img) => (
        <figure key={img.id} data-testid={`ai-image-${img.id}`} className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
          <img src={fileUrl(img.path)} alt={img.prompt} className="aspect-video w-full bg-white object-contain" loading="lazy" />
          <figcaption className="space-y-3 p-4">
            <div className="flex items-center gap-2 text-[11px]"><span className="rounded-full bg-white/10 px-2 py-0.5 capitalize text-slate-300">{img.preset}</span>{img.product_slug && <span className="truncate text-slate-400">{img.product_slug}</span>}{img.applied && <span className="ml-auto text-emerald-300">Added to product</span>}</div>
            <p className="line-clamp-2 text-xs text-slate-300">{img.prompt}</p>
            <div className="flex flex-wrap gap-2">
              <a href={fileUrl(img.path)} download target="_blank" rel="noreferrer" data-testid={`ai-image-download-${img.id}`} className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1.5 text-xs text-white"><Download className="h-3.5 w-3.5" />Download</a>
              <button onClick={() => navigator.clipboard.writeText(fileUrl(img.path)).then(() => toast.success("Image link copied"))} className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1.5 text-xs text-white"><Copy className="h-3.5 w-3.5" />Link</button>
              {img.product_slug && !img.applied && <button onClick={() => apply(img)} data-testid={`ai-image-apply-${img.id}`} className="inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-3 py-1.5 text-xs font-semibold text-white"><Check className="h-3.5 w-3.5" />Use as product photo</button>}
              <button onClick={() => del(img)} data-testid={`ai-image-delete-${img.id}`} className="ml-auto inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs text-red-300 hover:bg-red-500/10"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          </figcaption>
        </figure>
      ))}
    </div>
  );
};

export default function AdminAiStudio() {
  const qc = useQueryClient();
  const [preset, setPreset] = useState("banner");
  const [prompt, setPrompt] = useState("");
  const [slug, setSlug] = useState("");
  const [busy, setBusy] = useState(false);
  const { data: items = [] } = useQuery({ queryKey: ["ai-images"], queryFn: () => api.get("/admin/ai/images").then((r) => r.data) });
  const { data: missing = [] } = useQuery({ queryKey: ["missing-photos"], queryFn: () => api.get("/admin/products-missing-photos").then((r) => r.data), enabled: preset === "product" });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["ai-images"] }); qc.invalidateQueries({ queryKey: ["missing-photos"] }); };
  const gen = async (e) => {
    e.preventDefault();
    if (preset === "product" && !slug) return toast.error("Choose the product that needs a photo");
    const text = prompt.trim() || (preset === "product" ? "realistic product photo" : "");
    if (text.length < 5) return toast.error("Describe the image in a few words");
    setBusy(true);
    try { await api.post("/admin/ai/images", { prompt: text, preset, product_slug: preset === "product" ? slug : null }, { timeout: 130000 }); toast.success("Image ready"); refresh(); } catch (err) { toast.error(formatApiError(err)); } finally { setBusy(false); }
  };
  const hint = PRESETS.find((p) => p[0] === preset)[2];
  return (
    <div data-testid="admin-ai-studio">
      <AdminTitle title="AI Image Studio" text="Create marketing banners, industry images and stand-in photos for products that have none. Images are made with Gemini (Nano Banana)." />
      <form onSubmit={gen} className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 sm:p-6">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map(([k, l]) => <button key={k} type="button" onClick={() => setPreset(k)} data-testid={`ai-preset-${k}`} className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${preset === k ? "bg-[#f5821f] text-white" : "border border-white/15 text-slate-200 hover:border-white/40"}`}>{l}</button>)}
        </div>
        {preset === "product" && (
          <div className="mt-4">
            <select value={slug} onChange={(e) => setSlug(e.target.value)} data-testid="ai-product-select" className="input-dark"><option value="">{missing.length ? `Choose a product without photo (${missing.length})` : "All products already have photos"}</option>{missing.map((p) => <option key={p.slug} value={p.slug}>{p.name} — {p.brand_name}</option>)}</select>
            <p className="mt-2 text-xs text-amber-300/80">AI pictures are illustrations from the product specs, not real photos. Replace them with real photos when you have them.</p>
          </div>
        )}
        <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={3} maxLength={1200} placeholder={hint} data-testid="ai-prompt-input" className="input-dark mt-4 resize-none" />
        <button type="submit" disabled={busy} data-testid="ai-generate-button" className="btn-primary mt-4">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}{busy ? "Creating image… (up to a minute)" : "Generate image"}</button>
      </form>
      <h3 className="mt-10 mb-4 flex items-center gap-2 text-lg font-semibold text-white"><ImagePlus className="h-5 w-5 text-[#f5a25a]" />Generated images</h3>
      <Gallery items={items} onChange={refresh} />
    </div>
  );
}
