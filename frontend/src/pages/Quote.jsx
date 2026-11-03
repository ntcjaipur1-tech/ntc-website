import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Phone, Mail, Clock } from "lucide-react";
import { api, CONTACT, waLink, productWaText } from "@/lib/api";
import { PageHero, WhatsAppIcon } from "@/components/site/Bits";
import { QuoteForm } from "@/components/site/QuoteForm";

export const WhatsAppCard = ({ text, testid }) => (
  <a href={waLink(text)} target="_blank" rel="noreferrer" data-testid={testid} className="group flex items-center gap-4 rounded-2xl border border-[#25D366]/40 bg-[#25D366]/[0.07] p-6 transition-colors hover:bg-[#25D366]/15">
    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white transition-transform group-hover:scale-110"><WhatsAppIcon className="h-7 w-7" /></span>
    <span><span className="block font-display text-lg font-semibold text-white">Inquire directly on WhatsApp</span><span className="block text-sm text-slate-300">Chat with NTC at {CONTACT.phone} — fastest response.</span></span>
  </a>
);

export default function Quote() {
  const [params] = useSearchParams();
  const slug = params.get("product");
  const { data: product, isLoading } = useQuery({ queryKey: ["product", slug], queryFn: () => api.get(`/products/${slug}`).then((r) => r.data), enabled: !!slug });

  return (
    <div data-testid="quote-page">
      <PageHero eyebrow="B2B quotations" title="Request a quotation" text="Share your product, quantity and technical requirements. Your request is saved securely and the NTC team responds with pricing and availability." />
      <div className="mx-auto max-w-7xl px-5 sm:px-8 grid lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 glass rounded-3xl p-6 sm:p-10">
          {slug && isLoading ? null : <QuoteForm key={product?.slug || "none"} product={product} source="quote_page" testPrefix="quote" />}
        </div>
        <aside className="lg:col-span-4 space-y-5">
          <WhatsAppCard testid="quote-whatsapp-card" text={product ? productWaText(product) : undefined} />
          <div className="glass rounded-2xl p-6 space-y-4 text-sm">
            <a href={`tel:+${CONTACT.phoneRaw}`} className="flex items-center gap-3 text-slate-200 hover:text-white"><Phone className="h-4 w-4 text-[color:var(--ntc-sky)]" />{CONTACT.phone}</a>
            <a href={`mailto:${CONTACT.email}`} className="flex items-center gap-3 text-slate-200 hover:text-white break-all"><Mail className="h-4 w-4 text-[color:var(--ntc-sky)]" />{CONTACT.email}</a>
            <div className="flex items-center gap-3 text-slate-400"><Clock className="h-4 w-4 text-[color:var(--ntc-sky)]" />Mon – Sat, 10:00 – 19:00 IST</div>
          </div>
        </aside>
      </div>
    </div>
  );
}
