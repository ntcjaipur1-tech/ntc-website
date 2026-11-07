import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Loader2, Send, ShieldCheck, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { PageHero } from "@/components/site/Bits";
import { StarInput } from "@/components/site/StarRating";

const ASPECTS = [["quality", "Product quality"], ["response", "Response time"], ["support", "Customer support"]];

const Field = ({ label, children, className = "" }) => (
  <label className={`block ${className}`}><span className="mb-1.5 block text-xs font-medium text-slate-300">{label}</span>{children}</label>
);

const Card = ({ children, testid }) => <div data-testid={testid} className="mx-auto max-w-2xl rounded-3xl border border-white/10 bg-white/[0.04] p-6 sm:p-10 backdrop-blur">{children}</div>;

const FeedbackForm = ({ token, info, onDone }) => {
  const [f, setF] = useState({ name: info.name, company: info.company, email: info.email, phone: info.phone, product: info.products.join(", ").slice(0, 200), overall: 0, quality: 0, response: 0, support: 0, comment: "", consent_publish: false, website: "" });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    if (!f.overall || !f.quality || !f.response || !f.support) return toast.error("Please give a star rating for each question");
    if (f.comment.trim().length < 10) return toast.error("Please write a few words of feedback (at least 10 characters)");
    setBusy(true);
    try { await api.post(`/feedback/${token}`, { ...f, comment: f.comment.trim() }); onDone(f.name); } catch (err) { toast.error(formatApiError(err)); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} data-testid="feedback-form" className="space-y-7">
      <div>
        <div className="text-sm font-semibold text-white">Overall experience</div>
        <div className="mt-2"><StarInput big value={f.overall} onChange={(v) => setF({ ...f, overall: v })} testid="feedback-overall" /></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {ASPECTS.map(([k, l]) => (
          <div key={k} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="mb-2 text-xs font-medium text-slate-300">{l}</div>
            <StarInput value={f[k]} onChange={(v) => setF({ ...f, [k]: v })} testid={`feedback-${k}`} />
          </div>
        ))}
      </div>
      <Field label="Your feedback / suggestions *">
        <textarea data-testid="feedback-comment" required rows={4} maxLength={2000} className="input-dark resize-none" value={f.comment} onChange={set("comment")} placeholder="What did you like? What could we do better?" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Your name *"><input data-testid="feedback-name" required minLength={2} maxLength={80} className="input-dark" value={f.name} onChange={set("name")} /></Field>
        <Field label="Company name"><input data-testid="feedback-company" maxLength={120} className="input-dark" value={f.company} onChange={set("company")} /></Field>
        <Field label="Email address *"><input data-testid="feedback-email" type="email" required className="input-dark" value={f.email} onChange={set("email")} /></Field>
        <Field label="Mobile number (optional)"><input data-testid="feedback-phone" maxLength={20} className="input-dark" value={f.phone} onChange={set("phone")} /></Field>
        <Field label="Product enquired about" className="sm:col-span-2"><input data-testid="feedback-product" maxLength={200} className="input-dark" value={f.product} onChange={set("product")} /></Field>
      </div>
      <input tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" value={f.website} onChange={set("website")} name="website" />
      <label data-testid="feedback-consent" className="flex cursor-pointer items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <input type="checkbox" data-testid="feedback-consent-checkbox" checked={f.consent_publish} onChange={set("consent_publish")} className="mt-0.5 h-4 w-4 accent-[#f5821f]" />
        <span className="text-sm text-slate-300">I allow NTC to show my name, company and feedback on its website. <span className="text-slate-500">Optional. Your email and mobile number are never published.</span></span>
      </label>
      <button type="submit" disabled={busy} data-testid="feedback-submit" className="btn-primary w-full sm:w-auto justify-center">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}Submit feedback
      </button>
    </form>
  );
};

export default function Feedback() {
  const { token } = useParams();
  const [done, setDone] = useState("");
  const { data: info, isLoading, error } = useQuery({ queryKey: ["feedback", token], queryFn: () => api.get(`/feedback/${token}`).then((r) => r.data), retry: false });
  let body;
  if (isLoading) body = <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>;
  else if (error) body = <Card testid="feedback-invalid"><AlertCircle className="h-8 w-8 text-amber-300" /><h2 className="mt-3 text-xl font-semibold text-white">This feedback link is not valid</h2><p className="mt-2 text-sm text-slate-400">Please use the link from your NTC email or WhatsApp message, or <Link to="/contact" className="text-[color:var(--ntc-sky)] underline">contact us</Link>.</p></Card>;
  else if (done || info.submitted) body = (
    <Card testid="feedback-thank-you">
      <CheckCircle2 className="h-10 w-10 text-emerald-400" />
      <h2 className="mt-4 text-2xl font-semibold text-white">{done ? `Thank you, ${done}!` : "Feedback already received"}</h2>
      <p className="mt-2 text-slate-300">{done ? "Your feedback has reached the NTC team. It helps us serve you and other industries better." : "We have already received feedback for this enquiry. Thank you for taking the time!"}</p>
      <Link to="/products" data-testid="feedback-browse-products" className="btn-primary mt-6 inline-flex">Browse products</Link>
    </Card>
  );
  else body = (
    <Card>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm text-slate-400">Enquiry <span data-testid="feedback-ref" className="font-mono text-white">{info.ref}</span></div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/10 px-3 py-1 text-xs text-emerald-300"><ShieldCheck className="h-3.5 w-3.5" />Verified enquiry</span>
      </div>
      <FeedbackForm token={token} info={info} onDone={setDone} />
    </Card>
  );
  return (
    <div data-testid="feedback-page">
      <PageHero eyebrow="Customer feedback" title="How was your experience with NTC?" text="It takes less than a minute. Your ratings help us improve our products, response time and support." />
      <section className="relative -mt-10 pb-24 px-5 sm:px-8">{body}</section>
    </div>
  );
}
