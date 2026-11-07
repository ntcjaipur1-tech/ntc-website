import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Loader2, Send, Star } from "lucide-react";
import { toast } from "sonner";
import { api, formatApiError, waLink } from "@/lib/api";
import { useSite } from "@/lib/site";
import { useCustomer } from "@/lib/customer";
import { WhatsAppIcon } from "./Bits";
import { ItemsEditor, emptyItem } from "./QuoteItems";

const EMPTY = { name: "", company: "", phone: "", email: "", location: "", technical_requirements: "", message: "" };

const Field = ({ label, children, className = "" }) => (
  <label className={`block ${className}`}>
    <span className="mb-1.5 block text-xs font-medium text-slate-300">{label}</span>
    {children}
  </label>
);

export const QuoteForm = ({ product, compact = false, source = "quote_form", testPrefix = "quote", onDone }) => {
  const { basket, removeFromBasket, clearBasket } = useSite();
  const { customer } = useCustomer();
  const [f, setF] = useState({ ...EMPTY, name: customer?.name || "", email: customer?.email || "" });
  useEffect(() => {
    if (customer) setF((x) => ({ ...x, name: x.name || customer.name || "", email: x.email || customer.email || "" }));
  }, [customer]);
  const initItems = () => {
    const rows = basket.map((b) => ({ ...emptyItem(), product: b.name, product_slug: b.slug, brand_model: b.brand_model, quantity: b.quantity || "1", image: b.image, fromBasket: true }));
    if (product && !rows.some((r) => r.product_slug === product.slug)) rows.unshift({ ...emptyItem(), product: product.name, product_slug: product.slug, brand_model: [product.brand_name, product.model].filter(Boolean).join(" / "), quantity: "1", image: product.images?.[0] || "" });
    return rows.length ? rows : [emptyItem()];
  };
  const [items, setItems] = useState(initItems);
  useEffect(() => {
    if (done) return;
    setItems((prev) => {
      const slugs = new Set(basket.map((b) => b.slug));
      const kept = prev.filter((r) => !r.fromBasket || slugs.has(r.product_slug));
      const have = new Set(kept.map((r) => r.product_slug));
      const added = basket.filter((b) => !have.has(b.slug)).map((b) => ({ ...emptyItem(), product: b.name, product_slug: b.slug, brand_model: b.brand_model, quantity: b.quantity || "1", image: b.image, fromBasket: true }));
      const next = [...kept.filter((r) => r.product.trim() || r.product_slug || !added.length), ...added];
      return kept.length === prev.length && !added.length ? prev : next.length ? next : [emptyItem()];
    });
  }, [basket]); // eslint-disable-line react-hooks/exhaustive-deps
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const clean = items.filter((i) => i.product.trim()).map(({ product: pr, product_slug, brand_model, quantity }) => ({ product: pr.trim(), product_slug, brand_model, quantity }));
      const { data } = await api.post("/inquiries", { ...f, items: clean, product_slug: product?.slug || "", source });
      setDone({ ...data, count: clean.length, first: clean[0] });
      clearBasket();
      toast.success(`Inquiry ${data.ref} received. Our team will contact you shortly.`);
      onDone?.(data);
    } catch (err) {
      toast.error(formatApiError(err));
    }
    setBusy(false);
  };

  if (done) {
    const text = `Hello NTC, I just submitted quotation request ${done.ref} for ${done.count > 1 ? `${done.count} products` : done.first?.product || "your products"}${done.count === 1 && done.first?.quantity ? ` (Qty: ${done.first.quantity})` : ""}. Name: ${f.name}${f.company ? `, ${f.company}` : ""}.`;
    return (
      <div ref={(el) => el && el.getBoundingClientRect().top < 80 && el.scrollIntoView({ behavior: "smooth", block: "center" })} data-testid={`${testPrefix}-success`} className="rounded-2xl border border-emerald-400/30 bg-emerald-400/5 p-6">
        <CheckCircle2 className="h-8 w-8 text-emerald-400" />
        <h3 className="mt-3 text-lg font-semibold text-white">Thank you, {f.name.trim()}!</h3>
        <p className="mt-1 text-sm text-slate-300">Your request <span data-testid={`${testPrefix}-ref`} className="font-mono text-[color:var(--ntc-sky)]">{done.ref}</span> has been saved{done.count > 1 ? ` with ${done.count} products` : ""}. A confirmation email is on its way to <span data-testid={`${testPrefix}-confirm-email`} className="text-white">{f.email}</span>, and the NTC team will get back to you with a quotation.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <a href={waLink(text)} target="_blank" rel="noreferrer" data-testid={`${testPrefix}-success-whatsapp`} className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1fbe5b] transition-colors"><WhatsAppIcon className="h-4 w-4" />Follow up on WhatsApp</a>
          <button data-testid={`${testPrefix}-new-button`} onClick={() => { setDone(null); setF({ ...EMPTY }); setItems([emptyItem()]); }} className="btn-ghost !py-2.5">New request</button>
        </div>
        {done.feedback_token && (
          <div data-testid={`${testPrefix}-feedback-invite`} className="mt-5 flex flex-col gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:flex-row sm:items-center sm:justify-between">
            <span className="flex items-center gap-2 text-sm text-slate-300"><Star className="h-4 w-4 shrink-0 fill-[#f5a623] text-[#f5a623]" />How was your enquiry experience? Optional, takes 1 minute.</span>
            <Link to={`/feedback/${done.feedback_token}`} data-testid={`${testPrefix}-feedback-link`} className="shrink-0 text-sm font-semibold text-[#f5a25a] hover:underline">Rate your experience →</Link>
          </div>
        )}
      </div>
    );
  }

  const cols = compact ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2";
  return (
    <form data-testid={`${testPrefix}-form`} onSubmit={submit} className={`grid gap-4 ${cols}`}>
      <Field label="Full name *"><input required minLength={2} data-testid={`${testPrefix}-name-input`} className="input-dark" value={f.name} onChange={set("name")} placeholder="Your name" /></Field>
      <Field label="Company"><input data-testid={`${testPrefix}-company-input`} className="input-dark" value={f.company} onChange={set("company")} placeholder="Company name" /></Field>
      <Field label="Phone *"><input required minLength={6} data-testid={`${testPrefix}-phone-input`} className="input-dark" value={f.phone} onChange={set("phone")} placeholder="+91" /></Field>
      <Field label="Email *"><input required type="email" data-testid={`${testPrefix}-email-input`} className="input-dark" value={f.email} onChange={set("email")} placeholder="you@company.com" /></Field>
      <Field label="Location / City"><input data-testid={`${testPrefix}-location-input`} className="input-dark" value={f.location} onChange={set("location")} placeholder="City, State" /></Field>
      <ItemsEditor items={items} setItems={setItems} onRemove={(it) => it.product_slug && removeFromBasket(it.product_slug)} testPrefix={testPrefix} compact={compact} />
      <Field label="Technical requirements" className={compact ? "" : "sm:col-span-2"}><textarea rows={compact ? 2 : 3} data-testid={`${testPrefix}-tech-input`} className="input-dark resize-none" value={f.technical_requirements} onChange={set("technical_requirements")} placeholder="Voltage, kW rating, I/O count, communication protocol…" /></Field>
      <Field label="Message" className={compact ? "" : "sm:col-span-2"}><textarea rows={compact ? 2 : 3} data-testid={`${testPrefix}-message-input`} className="input-dark resize-none" value={f.message} onChange={set("message")} placeholder="Anything else we should know" /></Field>
      <div className={`flex flex-wrap items-center gap-3 ${compact ? "" : "sm:col-span-2"}`}>
        <button type="submit" disabled={busy} data-testid={`${testPrefix}-submit-button`} className="btn-primary disabled:opacity-60">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Submit quotation request
        </button>
        {!compact && <span className="text-xs text-[color:var(--ntc-muted)]">We usually respond within one business day.</span>}
      </div>
    </form>
  );
};
