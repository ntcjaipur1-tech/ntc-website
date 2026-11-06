import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ModelSelector } from "@/components/site/ModelSelector";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, FileDown, GitCompare, Check, Send, Download, PackageCheck, Loader2, ListPlus } from "lucide-react";
import { api, fileUrl, waLink, productWaText, trackView } from "@/lib/api";
import { useSite } from "@/lib/site";
import { shapeFor } from "@/lib/content";
import { ProductViewer } from "@/components/three/ProductViewer";
import { ProductCard } from "@/components/site/ProductCard";
import { QuoteForm } from "@/components/site/QuoteForm";
import { WhatsAppIcon, EmptyState } from "@/components/site/Bits";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const List = ({ items, testid }) => items?.length ? (
  <ul data-testid={testid} className="grid sm:grid-cols-2 gap-3">
    {items.map((x, i) => <li key={i} className="flex gap-3 rounded-xl border border-white/5 bg-white/[0.02] px-4 py-3 text-sm text-slate-200"><Check className="h-4 w-4 mt-0.5 shrink-0 text-[color:var(--ntc-sky)]" />{x}</li>)}
  </ul>
) : <p className="text-sm text-slate-500">Not listed yet. Contact NTC for details.</p>;

export default function ProductDetail() {
  const { slug } = useParams();
  const { setWaText, toggleCompare, inCompare, addToBasket, removeFromBasket, inBasket } = useSite();
  const [quoteOpen, setQuoteOpen] = useState(false);
  const { data: p, isLoading, isError } = useQuery({ queryKey: ["product", slug], queryFn: () => api.get(`/products/${slug}`).then((r) => r.data) });
  const { data: related = [] } = useQuery({ queryKey: ["related", slug], queryFn: () => api.get(`/products/${slug}/related`).then((r) => r.data), enabled: !!p });

  useEffect(() => {
    if (!p) return;
    setWaText(productWaText(p));
    trackView(`/products/${slug}`, slug);
    document.title = `${p.name}${p.model ? ` ${p.model}` : ""} | NTC Jaipur`;
    return () => setWaText(undefined);
  }, [p, slug, setWaText]);

  if (isLoading) return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-[color:var(--ntc-sky)]" /></div>;
  if (isError || !p) return <div className="mx-auto max-w-3xl px-5 pt-40"><EmptyState testid="product-not-found" title="Product not found" text="This product may have been removed."><Link to="/products" className="btn-primary">Back to catalogue</Link></EmptyState></div>;

  const downloads = [...(p.datasheet ? [{ label: "Product datasheet (PDF)", path: p.datasheet }] : []), ...(p.downloads || [])];
  const active = inCompare(p.slug);

  return (
    <div data-testid="product-detail-page" className="pt-40 md:pt-44 lg:pt-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <nav className="mb-8 flex flex-wrap items-center gap-1.5 font-mono text-xs text-slate-400">
          <Link to="/products" className="hover:text-white">Catalogue</Link><ChevronRight className="h-3 w-3" />
          <Link to={`/products?category=${p.category}`} className="hover:text-white">{p.category_name}</Link><ChevronRight className="h-3 w-3" />
          <span className="text-slate-200 truncate">{p.name}</span>
        </nav>
        <div className="grid lg:grid-cols-2 gap-10 lg:gap-14 items-start">
          <div className="lg:sticky lg:top-28"><ProductViewer product={p} shape={shapeFor(p)} /></div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {p.brand_name && <span data-testid="product-brand" className="rounded-full bg-[color:var(--ntc-royal)]/20 border border-[color:var(--ntc-royal)]/50 px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-[#9fbcff]">{p.brand_name}</span>}
              <span className="rounded-full border border-white/10 px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-slate-300">{p.category_name}</span>
              <span className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] ${p.in_stock ? "text-emerald-300 bg-emerald-400/10" : "text-amber-300 bg-amber-400/10"}`}><PackageCheck className="h-3.5 w-3.5" />{p.in_stock ? "Available" : "On request"}</span>
            </div>
            <h1 data-testid="product-name" className="mt-5 text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-white leading-tight">{p.name}</h1>
            {p.model && <div data-testid="product-model" className="mt-3 font-mono text-sm text-[color:var(--ntc-sky)]">Model: {p.model}</div>}
            <ModelSelector slug={p.slug} />
            {p.short_description && <p className="mt-6 text-base text-slate-300 leading-relaxed">{p.short_description}</p>}

            <div className="mt-8 flex flex-wrap gap-3">
              <button data-testid="product-request-quote-button" onClick={() => setQuoteOpen(true)} className="btn-primary"><Send className="h-4 w-4" />Request Quote</button>
              <button data-testid="product-add-to-quote-button" onClick={() => (inBasket(p.slug) ? removeFromBasket(p.slug) : addToBasket(p))} className={`inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold border transition-colors ${inBasket(p.slug) ? "border-[#f5821f] bg-[#f5821f]/10 text-[#f5a25a]" : "border-[#f5821f]/50 text-white hover:bg-[#f5821f]/10"}`}>{inBasket(p.slug) ? <Check className="h-4 w-4" /> : <ListPlus className="h-4 w-4" />}{inBasket(p.slug) ? "In quote list" : "Add to quote list"}</button>
              <a data-testid="product-whatsapp-button" href={waLink(productWaText(p))} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-6 py-3 text-sm font-semibold text-white transition-[transform,background-color] hover:bg-[#1fbe5b] hover:-translate-y-0.5"><WhatsAppIcon className="h-4 w-4" />WhatsApp</a>
              {p.datasheet && <a data-testid="product-datasheet-button" href={fileUrl(p.datasheet)} target="_blank" rel="noreferrer" className="btn-ghost"><FileDown className="h-4 w-4" />Datasheet</a>}
              <button data-testid="product-compare-button" onClick={() => toggleCompare(p)} className={`inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm border transition-colors ${active ? "border-[color:var(--ntc-sky)] text-[color:var(--ntc-sky)]" : "border-white/10 text-slate-300 hover:border-white/30"}`}>{active ? <Check className="h-4 w-4" /> : <GitCompare className="h-4 w-4" />}{active ? "In compare" : "Compare"}</button>
            </div>

            {p.specs?.length > 0 && (
              <div className="mt-10 grid grid-cols-2 gap-3">
                {p.specs.slice(0, 4).map((s) => (
                  <div key={s.key} className="rounded-xl glass px-4 py-3.5"><div className="text-[11px] uppercase tracking-wider text-slate-400">{s.key}</div><div className="mt-1 font-mono text-sm text-white">{s.value}</div></div>
                ))}
              </div>
            )}

            <Tabs defaultValue="overview" className="mt-12">
              <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 bg-white/[0.03] border border-white/5 p-1 rounded-xl">
                {["overview", "specifications", "features", "applications", "downloads", "faqs"].map((t) => (
                  <TabsTrigger key={t} value={t} data-testid={`product-tab-${t}`} className="capitalize rounded-lg data-[state=active]:bg-[color:var(--ntc-sky)] data-[state=active]:text-[#061334]">{t === "faqs" ? "FAQs" : t}</TabsTrigger>
                ))}
              </TabsList>
              <TabsContent value="overview" className="mt-6"><p data-testid="product-overview" className="whitespace-pre-line text-sm leading-relaxed text-slate-300">{p.overview || "Overview not added yet. Contact NTC for full product information."}</p></TabsContent>
              <TabsContent value="specifications" className="mt-6">
                {p.specs?.length ? (
                  <div data-testid="product-specs-table" className="overflow-hidden rounded-xl border border-white/10">
                    {p.specs.map((s, i) => (
                      <div key={i} className={`grid grid-cols-5 gap-4 px-5 py-3 text-sm ${i % 2 ? "bg-white/[0.02]" : ""}`}><span className="col-span-2 text-slate-400">{s.key}</span><span className="col-span-3 font-mono text-white">{s.value}</span></div>
                    ))}
                  </div>
                ) : <p className="text-sm text-slate-500">Specifications not listed yet. Contact NTC for the datasheet.</p>}
              </TabsContent>
              <TabsContent value="features" className="mt-6"><List items={p.features} testid="product-features" /></TabsContent>
              <TabsContent value="applications" className="mt-6"><List items={p.applications} testid="product-applications" /></TabsContent>
              <TabsContent value="downloads" className="mt-6">
                {downloads.length ? downloads.map((d, i) => (
                  <a key={i} data-testid={`product-download-${i}`} href={fileUrl(d.path)} target="_blank" rel="noreferrer" className="mb-3 flex items-center justify-between rounded-xl border border-white/10 px-5 py-4 text-sm text-slate-200 hover:border-[color:var(--ntc-sky)]/50 transition-colors">{d.label}<Download className="h-4 w-4 text-[color:var(--ntc-sky)]" /></a>
                )) : <p className="text-sm text-slate-500">No downloads yet. Request the datasheet via WhatsApp.</p>}
              </TabsContent>
              <TabsContent value="faqs" className="mt-6">
                {p.faqs?.length ? (
                  <Accordion type="single" collapsible data-testid="product-faqs">
                    {p.faqs.map((f, i) => (
                      <AccordionItem key={i} value={`f${i}`} className="border-white/10"><AccordionTrigger className="text-left text-white">{f.q}</AccordionTrigger><AccordionContent className="text-slate-300">{f.a}</AccordionContent></AccordionItem>
                    ))}
                  </Accordion>
                ) : <p className="text-sm text-slate-500">No FAQs yet. Ask NTC Assist or our team.</p>}
              </TabsContent>
            </Tabs>
          </div>
        </div>

        {related.length > 0 && (
          <section data-testid="related-products" className="mt-28">
            <div className="eyebrow mb-4">Related products</div>
            <h2 className="text-2xl sm:text-3xl font-semibold text-white">You may also need</h2>
            <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">{related.map((r) => <ProductCard key={r.slug} product={r} />)}</div>
          </section>
        )}
      </div>

      <Dialog open={quoteOpen} onOpenChange={setQuoteOpen}>
        <DialogContent data-testid="product-quote-dialog" className="max-w-2xl bg-[#081738] border-[rgba(98,196,236,0.2)] max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="text-white">Request quote · {p.name}</DialogTitle></DialogHeader>
          <QuoteForm product={p} source="product_page" testPrefix="product-quote" />
        </DialogContent>
      </Dialog>
    </div>
  );
}
