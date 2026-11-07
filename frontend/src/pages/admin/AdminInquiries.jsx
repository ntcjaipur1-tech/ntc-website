import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Search, Phone, Mail, Trash2, Star, Copy, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { WhatsAppIcon } from "@/components/site/Bits";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { AdminTitle } from "./AdminLayout";
import { ModelPicker } from "@/components/site/AiTools";

const AiReply = ({ inq }) => {
  const [model, setModel] = useState("chatgpt");
  const [tone, setTone] = useState("professional");
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState(null);
  const run = async () => {
    setBusy(true);
    try { const { data } = await api.post(`/admin/inquiries/${inq.id}/ai-reply`, { model, tone }); setDraft(data); } catch (e) { toast.error(formatApiError(e)); } finally { setBusy(false); }
  };
  const mailto = draft && `mailto:${inq.email}?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.body)}`;
  return (
    <div data-testid="inquiry-ai-reply" className="rounded-xl border border-[#f5821f]/25 bg-[#f5821f]/5 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-sm font-semibold text-white"><Sparkles className="h-4 w-4 text-[#f5a25a]" />AI reply draft</span>
        <ModelPicker value={model} onChange={setModel} testid="inquiry-ai-model" />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <select value={tone} onChange={(e) => setTone(e.target.value)} data-testid="inquiry-ai-tone" className="input-dark !w-auto !py-1.5 text-xs"><option value="professional">Professional</option><option value="friendly">Friendly</option><option value="brief">Brief</option></select>
        <button onClick={run} disabled={busy} data-testid="inquiry-ai-draft-button" className="inline-flex items-center gap-1.5 rounded-full bg-[#f5821f] px-4 py-1.5 text-xs font-bold text-white disabled:opacity-60">{busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}{draft ? "Redraft" : "Draft reply"}</button>
      </div>
      {draft && (
        <div className="mt-3 space-y-2">
          <input data-testid="inquiry-ai-subject" className="input-dark !py-2 text-sm" value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} />
          <textarea data-testid="inquiry-ai-body" rows={10} className="input-dark text-sm leading-relaxed" value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} />
          <p className="text-[11px] text-amber-300/80">Check the draft and fill in prices, delivery times or any [placeholders] before sending.</p>
          <div className="flex flex-wrap gap-2">
            <a href={mailto} data-testid="inquiry-ai-send-email" className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 text-xs text-white"><Mail className="h-3.5 w-3.5" />Open in email</a>
            <button onClick={() => navigator.clipboard.writeText(`${draft.subject}\n\n${draft.body}`).then(() => toast.success("Reply copied"))} data-testid="inquiry-ai-copy" className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 text-xs text-white"><Copy className="h-3.5 w-3.5" />Copy</button>
          </div>
        </div>
      )}
    </div>
  );
};

const STATUSES = ["new", "contacted", "quoted", "won", "lost"];
const COLORS = { new: "bg-amber-400/15 text-amber-300", contacted: "bg-sky-400/15 text-sky-300", quoted: "bg-violet-400/15 text-violet-300", won: "bg-emerald-400/15 text-emerald-300", lost: "bg-slate-400/15 text-slate-400" };
const fmt = (d) => new Date(d).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
const waTo = (phone, text) => `https://wa.me/${(phone || "").replace(/\D/g, "").replace(/^0/, "").replace(/^(\d{10})$/, "91$1")}?text=${encodeURIComponent(text)}`;

const FeedbackRequest = ({ inq, onUpdated }) => {
  const [busy, setBusy] = useState(false);
  const link = async () => (await api.get(`/admin/inquiries/${inq.id}/feedback-link`)).data.token;
  const url = (t) => `${window.location.origin}/feedback/${t}`;
  const viaWa = async () => {
    const w = window.open("", "_blank");
    try {
      const t = await link();
      w.location.href = waTo(inq.phone, `Hello ${inq.name}, thank you for your enquiry ${inq.ref} with NTC – Nityananda Trading Company. We would love to hear about your experience. It takes less than a minute: ${url(t)}`);
    } catch (e) { w.close(); toast.error(formatApiError(e)); }
  };
  const viaEmail = async () => {
    setBusy(true);
    try { await api.post(`/admin/inquiries/${inq.id}/feedback-request`, { origin: window.location.origin }); toast.success(`Feedback request emailed to ${inq.email}`); onUpdated({ ...inq, feedback_requested_at: new Date().toISOString() }); } catch (e) { toast.error(formatApiError(e)); } finally { setBusy(false); }
  };
  const copy = async () => { try { await navigator.clipboard.writeText(url(await link())); toast.success("Feedback link copied"); } catch (e) { toast.error(formatApiError(e)); } };
  const sentAt = inq.feedback_requested_at || (inq.feedback_auto_sent_at !== "sending" && inq.feedback_auto_sent_at);
  return (
    <div data-testid="inquiry-feedback-request" className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-white"><Star className="h-4 w-4 text-[#f5a623]" />Customer feedback</div>
      {inq.feedback_at ? <p data-testid="inquiry-feedback-received" className="mt-1.5 text-xs text-emerald-300">Feedback received {fmt(inq.feedback_at)} — see Customer Feedback.</p> : (
        <>
          <p className="mt-1.5 text-xs text-slate-400">{sentAt ? `Request sent ${fmt(sentAt)}.` : "No request sent yet. One is emailed automatically 3 days after the enquiry."}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={viaWa} data-testid="inquiry-feedback-whatsapp" className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-3.5 py-1.5 text-xs font-semibold text-white"><WhatsAppIcon className="h-3.5 w-3.5" />Ask on WhatsApp</button>
            <button onClick={viaEmail} disabled={busy} data-testid="inquiry-feedback-email" className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 text-xs text-white disabled:opacity-50">{busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Mail className="h-3.5 w-3.5" />}Email request</button>
            <button onClick={copy} data-testid="inquiry-feedback-copy" className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 text-xs text-white"><Copy className="h-3.5 w-3.5" />Copy link</button>
          </div>
        </>
      )}
    </div>
  );
};

const Detail = ({ inq, onUpdated, onClose }) => {
  const [notes, setNotes] = useState(inq.notes || "");
  const update = async (body) => {
    try { const { data } = await api.patch(`/admin/inquiries/${inq.id}`, body); onUpdated(data); toast.success("Updated"); } catch (e) { toast.error(formatApiError(e)); }
  };
  const del = async () => {
    if (!window.confirm("Delete this inquiry?")) return;
    try { await api.delete(`/admin/inquiries/${inq.id}`); toast.success("Inquiry deleted"); onClose(true); } catch (e) { toast.error(formatApiError(e)); }
  };
  const rows = [["Company", inq.company], ["Phone", inq.phone], ["Email", inq.email], ["Location", inq.location], ["Product", inq.product], ["Brand / Model", inq.brand_model], ["Quantity", inq.quantity], ["Technical requirements", inq.technical_requirements], ["Message", inq.message], ["Source", inq.source?.replace(/_/g, " ")], ["Received", fmt(inq.created_at)], ["Email alert", inq.owner_email && `${inq.owner_email === "sent" ? "Sent" : "Failed — retrying"} · ${fmt(inq.owner_email_at)}`]];
  return (
    <div data-testid="inquiry-detail" className="space-y-6">
      <div><div className="font-mono text-xs text-[color:var(--ntc-sky)]">{inq.ref}</div><h3 className="mt-1 text-xl font-semibold text-white">{inq.name}</h3></div>
      <div className="flex flex-wrap gap-2">
        <a data-testid="inquiry-whatsapp-customer" href={waTo(inq.phone, `Hello ${inq.name}, this is NTC – Nityananda Trading Company regarding your inquiry ${inq.ref} for ${inq.product || "automation products"}.`)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-2 text-xs font-semibold text-white"><WhatsAppIcon className="h-4 w-4" />WhatsApp</a>
        <a data-testid="inquiry-email-customer" href={`mailto:${inq.email}?subject=${encodeURIComponent(`NTC quotation ${inq.ref}`)}`} className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-xs text-white"><Mail className="h-4 w-4" />Email</a>
        <a href={`tel:${inq.phone}`} className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-xs text-white"><Phone className="h-4 w-4" />Call</a>
      </div>
      <FeedbackRequest inq={inq} onUpdated={onUpdated} />
      <AiReply inq={inq} />
      {inq.items?.length > 0 && (
        <div data-testid="inquiry-items">
          <span className="mb-2 block text-xs text-slate-400">Products requested ({inq.items.length})</span>
          <div className="overflow-hidden rounded-xl border border-white/10">
            {inq.items.map((it, i) => (
              <div key={i} data-testid={`inquiry-item-${i}`} className="flex items-start justify-between gap-3 border-b border-white/5 px-4 py-2.5 text-sm last:border-0">
                <div className="min-w-0">{it.product_slug ? <a href={`/products/${it.product_slug}`} target="_blank" rel="noreferrer" className="text-white hover:text-[color:var(--ntc-sky)]">{it.product}</a> : <span className="text-white">{it.product}</span>}<div className="text-xs text-slate-500">{it.brand_model}</div></div>
                <span className="shrink-0 font-mono text-xs text-slate-300">Qty {it.quantity || "—"}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      <div>
        <span className="mb-2 block text-xs text-slate-400">Status</span>
        <div className="flex flex-wrap gap-2">{STATUSES.map((s) => <button key={s} data-testid={`inquiry-status-${s}`} onClick={() => update({ status: s })} className={`rounded-full px-3 py-1.5 text-xs capitalize ${inq.status === s ? "ring-1 ring-[color:var(--ntc-sky)] " + COLORS[s] : "bg-white/5 text-slate-400"}`}>{s}</button>)}</div>
      </div>
      <dl className="space-y-3 text-sm">{rows.map(([k, v]) => <div key={k}><dt className="text-xs text-slate-500">{k}</dt><dd className="mt-0.5 whitespace-pre-line text-slate-200 break-words">{v || "—"}</dd></div>)}</dl>
      <div>
        <span className="mb-2 block text-xs text-slate-400">Internal notes</span>
        <textarea data-testid="inquiry-notes-input" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} className="input-dark" placeholder="Follow-up notes, quoted price, next action…" />
        <div className="mt-3 flex justify-between"><button data-testid="inquiry-delete-button" onClick={del} className="inline-flex items-center gap-1.5 text-xs text-red-400"><Trash2 className="h-3.5 w-3.5" />Delete</button><button data-testid="inquiry-save-notes" onClick={() => update({ notes })} className="btn-primary !py-2 !px-4">Save notes</button></div>
      </div>
    </div>
  );
};

export default function AdminInquiries() {
  const qc = useQueryClient();
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(null);
  const { data = [] } = useQuery({ queryKey: ["admin-inquiries", status, q], queryFn: () => api.get("/admin/inquiries", { params: { status: status || undefined, q: q || undefined } }).then((r) => r.data) });

  return (
    <div data-testid="admin-inquiries-page">
      <AdminTitle title="Quotations & Inquiries" text="Track every quotation request from first contact to order." />
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 glass rounded-xl px-4 flex-1 min-w-[220px] max-w-md"><Search className="h-4 w-4 text-slate-400" /><input data-testid="inquiries-search-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, company, phone, ref…" className="flex-1 bg-transparent py-2.5 text-sm text-white outline-none" /></div>
        <div className="flex flex-wrap gap-1.5">{["", ...STATUSES].map((s) => <button key={s || "all"} data-testid={`inquiries-filter-${s || "all"}`} onClick={() => setStatus(s)} className={`rounded-full px-3 py-1.5 text-xs capitalize ${status === s ? "bg-[color:var(--ntc-sky)] text-[#061334]" : "bg-white/5 text-slate-300"}`}>{s || "All"}</button>)}</div>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[820px] text-sm">
          <thead className="bg-white/[0.03] text-left text-xs uppercase tracking-wider text-slate-400"><tr><th className="p-4">Ref</th><th className="p-4">Customer</th><th className="p-4">Product</th><th className="p-4">Qty</th><th className="p-4">Received</th><th className="p-4">Status</th></tr></thead>
          <tbody>
            {data.map((i) => (
              <tr key={i.id} data-testid={`inquiry-row-${i.ref}`} onClick={() => setSel(i)} className="cursor-pointer border-t border-white/5 hover:bg-white/[0.03]">
                <td className="p-4 font-mono text-xs text-[color:var(--ntc-sky)]">{i.ref}</td>
                <td className="p-4"><div className="text-white">{i.name}</div><div className="text-xs text-slate-500">{i.company || i.email}</div></td>
                <td className="p-4 text-slate-300">{i.product || "—"}<div className="text-xs text-slate-500">{i.brand_model}</div></td>
                <td className="p-4 text-slate-300">{i.quantity || "—"}</td>
                <td className="p-4 text-xs text-slate-400">{fmt(i.created_at)}</td>
                <td className="p-4"><span className={`rounded-full px-2.5 py-1 text-xs capitalize ${COLORS[i.status]}`}>{i.status}</span></td>
              </tr>
            ))}
            {!data.length && <tr><td colSpan={6} className="p-10 text-center text-slate-500">No inquiries found.</td></tr>}
          </tbody>
        </table>
      </div>
      <Sheet open={!!sel} onOpenChange={(o) => !o && setSel(null)}>
        <SheetContent className="w-full sm:max-w-lg bg-[#061334] border-white/10 overflow-y-auto">
          <SheetTitle className="sr-only">Inquiry detail</SheetTitle>
          {sel && <Detail key={sel.id} inq={sel} onUpdated={(d) => { setSel(d); qc.invalidateQueries({ queryKey: ["admin-inquiries"] }); }} onClose={() => { setSel(null); qc.invalidateQueries({ queryKey: ["admin-inquiries"] }); }} />}
        </SheetContent>
      </Sheet>
    </div>
  );
}
