import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, X, Trash2, Download, ShieldCheck, Lock, Loader2, MessageSquareText, CalendarDays } from "lucide-react";
import { format } from "date-fns";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { Stars } from "@/components/site/StarRating";
import { AdminTitle } from "./AdminLayout";

const STATUS_CLS = { pending: "bg-amber-400/15 text-amber-300", approved: "bg-emerald-400/15 text-emerald-300", rejected: "bg-slate-400/15 text-slate-400" };
const fmt = (d) => new Date(d).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
const EMPTY = { status: "", rating: "", product: "", date_from: "", date_to: "" };
const iso = (d) => format(d, "yyyy-MM-dd");

const DateFilter = ({ value, onChange, label, testid, min }) => {
  const [open, setOpen] = useState(false);
  const minD = min ? new Date(`${min}T00:00`) : null;
  return (
  <Popover open={open} onOpenChange={setOpen}>
    <PopoverTrigger asChild>
      <button type="button" data-testid={testid} className="input-dark flex items-center justify-between text-left">
        <span className={value ? "text-white" : "text-slate-500"}>{value ? format(new Date(`${value}T00:00`), "dd MMM yyyy") : label}</span>
        {value ? <X className="h-4 w-4 text-slate-400 hover:text-white" onClick={(e) => { e.stopPropagation(); onChange(""); }} /> : <CalendarDays className="h-4 w-4 text-slate-500" />}
      </button>
    </PopoverTrigger>
    <PopoverContent className="w-auto p-0" align="start">
      <Calendar mode="single" selected={value ? new Date(`${value}T00:00`) : undefined} onSelect={(d) => { onChange(d ? iso(d) : ""); setOpen(false); }} disabled={minD ? [{ after: new Date() }, { before: minD }] : { after: new Date() }} initialFocus />
    </PopoverContent>
  </Popover>
  );
};

const StatCard = ({ label, value, testid, stars }) => (
  <div data-testid={testid} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
    <div className="text-xs text-slate-400">{label}</div>
    <div className="mt-2 flex items-center gap-2"><span className="text-2xl font-semibold text-white">{value ?? "—"}</span>{stars && value ? <Stars value={value} size="h-3.5 w-3.5" /> : null}</div>
  </div>
);

const Row = ({ fb, onChange, onDelete }) => {
  const [busy, setBusy] = useState("");
  const act = async (status) => {
    setBusy(status);
    try { const { data } = await api.patch(`/admin/feedback/${fb.id}`, { status }); onChange(data); toast.success(status === "approved" ? "Published on the website" : status === "rejected" ? "Rejected — hidden from website" : "Moved back to pending"); } catch (e) { toast.error(formatApiError(e)); } finally { setBusy(""); }
  };
  const del = async () => {
    if (!window.confirm(`Delete feedback from ${fb.name}? This cannot be undone.`)) return;
    try { await api.delete(`/admin/feedback/${fb.id}`); onDelete(fb.id); toast.success("Feedback deleted"); } catch (e) { toast.error(formatApiError(e)); }
  };
  return (
    <div data-testid={`feedback-row-${fb.id}`} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-white">{fb.name}</span>
            {fb.company && <span className="text-sm text-slate-400">· {fb.company}</span>}
            <span data-testid={`feedback-status-${fb.id}`} className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${STATUS_CLS[fb.status]}`}>{fb.status}</span>
            {fb.consent_publish ? <span className="inline-flex items-center gap-1 rounded-full bg-sky-400/10 px-2.5 py-0.5 text-[11px] text-sky-300"><ShieldCheck className="h-3 w-3" />Consent to publish</span>
              : <span className="inline-flex items-center gap-1 rounded-full bg-white/5 px-2.5 py-0.5 text-[11px] text-slate-400"><Lock className="h-3 w-3" />Private — no consent</span>}
          </div>
          <div className="mt-1 text-xs text-slate-500">{fmt(fb.created_at)} · Enquiry {fb.ref} · {fb.email}{fb.phone ? ` · ${fb.phone}` : ""}</div>
        </div>
        <div className="flex items-center gap-2"><Stars value={fb.overall} /><span className="text-sm font-semibold text-white">{fb.overall}/5</span></div>
      </div>
      {fb.product && <div className="mt-3 text-xs text-slate-400">Product: <span className="text-slate-200">{fb.product}</span></div>}
      <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-200">{fb.comment}</p>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400">
        {[["Product quality", fb.quality], ["Response time", fb.response], ["Support", fb.support]].map(([l, v]) => <span key={l} className="inline-flex items-center gap-2">{l}<Stars value={v} size="h-3 w-3" /></span>)}
      </div>
      <div className="mt-5 flex flex-wrap gap-2 border-t border-white/5 pt-4">
        {fb.status !== "approved" && (
          <button onClick={() => act("approved")} disabled={!fb.consent_publish || !!busy} title={fb.consent_publish ? "" : "Customer did not allow publishing"} data-testid={`feedback-approve-${fb.id}`} className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/90 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40">
            {busy === "approved" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}Approve & publish
          </button>
        )}
        {fb.status !== "rejected" && (
          <button onClick={() => act("rejected")} disabled={!!busy} data-testid={`feedback-reject-${fb.id}`} className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-white/40"><X className="h-3.5 w-3.5" />{fb.status === "approved" ? "Unpublish" : "Reject"}</button>
        )}
        <button onClick={del} data-testid={`feedback-delete-${fb.id}`} className="ml-auto inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs text-red-300 transition-colors hover:bg-red-500/10"><Trash2 className="h-3.5 w-3.5" />Delete</button>
      </div>
    </div>
  );
};

export default function AdminFeedback() {
  const qc = useQueryClient();
  const [flt, setFlt] = useState(EMPTY);
  const params = Object.fromEntries(Object.entries(flt).filter(([, v]) => v));
  const key = ["admin-feedback", params];
  const { data, isLoading } = useQuery({ queryKey: key, queryFn: () => api.get("/admin/feedback", { params }).then((r) => r.data) });
  const items = data?.items || [];
  const s = data?.stats || {};
  const set = (k) => (e) => setFlt({ ...flt, [k]: e.target.value });
  const patchList = (fn) => { qc.setQueryData(key, (d) => d && { ...d, items: fn(d.items) }); qc.invalidateQueries({ queryKey: ["admin-feedback"] }); qc.invalidateQueries({ queryKey: ["testimonials"] }); };
  const exportCsv = async () => {
    try {
      const r = await api.get("/admin/feedback-export", { params, responseType: "blob" });
      const url = URL.createObjectURL(r.data);
      const a = Object.assign(document.createElement("a"), { href: url, download: `ntc-feedback-${new Date().toISOString().slice(0, 10)}.csv` });
      a.click(); URL.revokeObjectURL(url);
    } catch (e) { toast.error(formatApiError(e)); }
  };
  return (
    <div data-testid="admin-feedback-page">
      <AdminTitle title="Customer Feedback" text="Review feedback from verified enquiries. Only approved feedback with customer consent appears on the homepage.">
        <button onClick={exportCsv} data-testid="feedback-export-button" className="inline-flex items-center gap-2 rounded-full border border-white/15 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:border-white/40"><Download className="h-4 w-4" />Export CSV</button>
      </AdminTitle>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        <StatCard label="Total feedback" value={s.n || 0} testid="feedback-stat-total" />
        <StatCard label="Awaiting review" value={s.pending || 0} testid="feedback-stat-pending" />
        <StatCard label="Average overall" value={s.overall} stars testid="feedback-stat-overall" />
        <StatCard label="Product quality" value={s.quality} testid="feedback-stat-quality" />
        <StatCard label="Response time" value={s.response} testid="feedback-stat-response" />
        <StatCard label="Customer support" value={s.support} testid="feedback-stat-support" />
      </div>
      <div data-testid="feedback-filters" className="mt-6 grid gap-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:grid-cols-2 lg:grid-cols-6">
        <select data-testid="feedback-filter-status" value={flt.status} onChange={set("status")} className="input-dark"><option value="">All statuses</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select>
        <select data-testid="feedback-filter-rating" value={flt.rating} onChange={set("rating")} className="input-dark"><option value="">All ratings</option>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{n > 1 ? "s" : ""}</option>)}</select>
        <input data-testid="feedback-filter-product" value={flt.product} onChange={set("product")} placeholder="Product" className="input-dark lg:col-span-2" />
        <DateFilter testid="feedback-filter-from" label="From date" value={flt.date_from} onChange={(v) => setFlt({ ...flt, date_from: v })} />
        <DateFilter testid="feedback-filter-to" label="To date" min={flt.date_from} value={flt.date_to} onChange={(v) => setFlt({ ...flt, date_to: v })} />
      </div>
      {Object.keys(params).length > 0 && <button onClick={() => setFlt(EMPTY)} data-testid="feedback-filter-clear" className="mt-3 text-xs text-[color:var(--ntc-sky)] hover:underline">Clear filters</button>}
      <div className="mt-6 space-y-4">
        {isLoading ? <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>
          : items.length ? items.map((fb) => <Row key={fb.id} fb={fb} onChange={(n) => patchList((l) => l.map((x) => (x.id === n.id ? n : x)))} onDelete={(id) => patchList((l) => l.filter((x) => x.id !== id))} />)
          : <div data-testid="feedback-empty" className="rounded-2xl border border-dashed border-white/10 p-12 text-center"><MessageSquareText className="mx-auto h-8 w-8 text-slate-500" /><p className="mt-3 text-sm text-slate-400">No feedback {Object.keys(params).length ? "matches these filters" : "yet. Send feedback requests from the Quotations page"}.</p></div>}
      </div>
    </div>
  );
}
