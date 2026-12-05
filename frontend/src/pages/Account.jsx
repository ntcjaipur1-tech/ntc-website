import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { FileText, Loader2, LogOut, Package, Send, ShieldCheck, Star, CheckCircle2 } from "lucide-react";
import { api, formatApiError } from "@/lib/api";
import { useCustomer, googleSignIn } from "@/lib/customer";
import { PageHero } from "@/components/site/Bits";
import { GoogleButton } from "@/components/site/GoogleButton";

const STATUS = { new: ["Received", "bg-sky-400/15 text-sky-300"], contacted: ["In discussion", "bg-amber-400/15 text-amber-300"], quoted: ["Quotation sent", "bg-violet-400/15 text-violet-300"], won: ["Order confirmed", "bg-emerald-400/15 text-emerald-300"], lost: ["Closed", "bg-slate-400/15 text-slate-300"], closed: ["Closed", "bg-slate-400/15 text-slate-300"] };
const fmt = (d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

const Input = (props) => <input {...props} className="input-dark" />;

const PasswordForms = () => {
  const { setCustomer } = useCustomer();
  const [mode, setMode] = useState("login");
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const go = (m) => { setMode(m); setMsg(""); };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg("");
    try {
      if (mode === "forgot") { await api.post("/customer/forgot-password", { email: f.email, origin: window.location.origin }); setMsg("If an account exists for this email, a reset link has been sent."); }
      else { const { data } = await api.post(mode === "login" ? "/customer/login" : "/customer/register", mode === "login" ? { email: f.email, password: f.password } : { ...f, origin: window.location.origin }); setCustomer(data); toast.success(mode === "login" ? "Signed in" : "Account created"); }
    } catch (err) { toast.error(formatApiError(err)); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} data-testid={`account-${mode}-form`} className="space-y-3 text-left">
      {mode === "register" && <Input data-testid="account-name-input" required minLength={2} maxLength={80} placeholder="Full name" value={f.name} onChange={set("name")} />}
      <Input data-testid="account-email-input" type="email" required placeholder="Email address" value={f.email} onChange={set("email")} />
      {mode !== "forgot" && <Input data-testid="account-password-input" type="password" required minLength={mode === "register" ? 8 : 1} placeholder={mode === "register" ? "Password (min 8 characters)" : "Password"} value={f.password} onChange={set("password")} />}
      {msg && <p data-testid="account-forgot-message" className="text-xs text-emerald-300">{msg}</p>}
      <button type="submit" disabled={busy} data-testid="account-submit-button" className="btn-primary w-full justify-center">{busy && <Loader2 className="h-4 w-4 animate-spin" />}{mode === "login" ? "Sign in" : mode === "register" ? "Create account" : "Send reset link"}</button>
      <div className="flex flex-wrap justify-between gap-2 text-xs">
        {mode !== "login" ? <button type="button" onClick={() => go("login")} data-testid="account-mode-login" className="text-[color:var(--ntc-sky)] hover:underline">Have an account? Sign in</button>
          : <button type="button" onClick={() => go("register")} data-testid="account-mode-register" className="text-[color:var(--ntc-sky)] hover:underline">New here? Create account</button>}
        {mode === "login" && <button type="button" onClick={() => go("forgot")} data-testid="account-mode-forgot" className="text-slate-400 hover:text-white">Forgot password?</button>}
      </div>
    </form>
  );
};

export function VerifyEmail() {
  const [params] = useSearchParams();
  const nav = useNavigate();
  const { setCustomer } = useCustomer();
  const [err, setErr] = useState("");
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    api.post("/customer/verify-email", { token: params.get("token") || "" }).then(({ data }) => { setCustomer(data); toast.success("Email confirmed"); nav("/account", { replace: true }); }).catch((e) => setErr(formatApiError(e)));
  }, [params, nav, setCustomer]);
  return (
    <div data-testid="verify-email-page" className="flex min-h-[70vh] items-center justify-center px-5 pt-32">
      {err ? <div data-testid="verify-email-error" className="max-w-md rounded-3xl border border-white/10 bg-white/[0.04] p-8 text-center"><p className="text-white">{err}</p><Link to="/account" className="btn-primary mt-6 inline-flex">Go to my account</Link></div> : <Loader2 className="h-7 w-7 animate-spin text-slate-400" />}
    </div>
  );
}

export function ResetPassword() {
  const [params] = useSearchParams();
  const nav = useNavigate();
  const { setCustomer } = useCustomer();
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try { const { data } = await api.post("/customer/reset-password", { token: params.get("token") || "", password: pw }); setCustomer(data); toast.success("Password updated"); nav("/account"); } catch (err) { toast.error(formatApiError(err)); } finally { setBusy(false); }
  };
  return (
    <div data-testid="reset-password-page">
      <PageHero eyebrow="My account" title="Set a new password" text="Choose a new password for your NTC account." />
      <section className="relative -mt-10 px-5 pb-24 sm:px-8">
        <form onSubmit={submit} className="mx-auto max-w-md space-y-4 rounded-3xl border border-white/10 bg-white/[0.04] p-8">
          <Input data-testid="reset-password-input" type="password" required minLength={8} placeholder="New password (min 8 characters)" value={pw} onChange={(e) => setPw(e.target.value)} />
          <button type="submit" disabled={busy} data-testid="reset-password-submit" className="btn-primary w-full justify-center">{busy && <Loader2 className="h-4 w-4 animate-spin" />}Save new password</button>
        </form>
      </section>
    </div>
  );
}

const SignInCard = () => (
  <div data-testid="account-signin" className="mx-auto max-w-md rounded-3xl border border-white/10 bg-white/[0.04] p-8 text-center backdrop-blur sm:p-10">
    <ShieldCheck className="mx-auto h-9 w-9 text-[#f5a25a]" />
    <h2 className="mt-4 text-2xl font-semibold text-white">Sign in to your NTC account</h2>
    <p className="mt-2 text-sm text-slate-400">See all your quotation requests, their status and reference numbers in one place. Use the same email you enquire with.</p>
    <div className="mt-8"><GoogleButton testid="account-google-signin" onClick={() => googleSignIn("/account")} /></div>
    <div className="my-6 flex items-center gap-3 text-xs text-slate-500"><span className="h-px flex-1 bg-white/10" />or with email<span className="h-px flex-1 bg-white/10" /></div>
    <PasswordForms />
    <p className="mt-6 text-xs text-slate-500">You don't need an account to request a quote.</p>
  </div>
);

const InquiryCard = ({ q }) => {
  const [label, cls] = STATUS[q.status] || [q.status, "bg-white/10 text-slate-300"];
  const items = q.items?.length ? q.items : [{ product: q.product, brand_model: q.brand_model, quantity: q.quantity }];
  return (
    <div data-testid={`account-inquiry-${q.ref}`} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition-colors hover:border-white/20">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3"><span className="font-mono text-sm text-white">{q.ref}</span><span className="text-xs text-slate-500">{fmt(q.created_at)}</span></div>
        <span data-testid={`account-inquiry-status-${q.ref}`} className={`rounded-full px-3 py-1 text-xs font-medium ${cls}`}>{label}</span>
      </div>
      <ul className="mt-4 space-y-1.5">
        {items.filter((i) => i.product).map((i, k) => (
          <li key={k} className="flex items-start justify-between gap-3 text-sm"><span className="flex items-start gap-2 text-slate-200"><Package className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />{i.product}{i.brand_model && <span className="text-slate-500"> · {i.brand_model}</span>}</span>{i.quantity && <span className="shrink-0 font-mono text-xs text-slate-400">Qty {i.quantity}</span>}</li>
        ))}
        {!items.some((i) => i.product) && <li className="text-sm text-slate-400">General enquiry</li>}
      </ul>
      {q.feedback_token && (
        <div className="mt-4 border-t border-white/5 pt-3 text-xs">
          {q.feedback_at ? <span className="inline-flex items-center gap-1.5 text-emerald-300"><CheckCircle2 className="h-3.5 w-3.5" />Thanks for your feedback</span>
            : <Link to={`/feedback/${q.feedback_token}`} data-testid={`account-feedback-${q.ref}`} className="inline-flex items-center gap-1.5 font-semibold text-[#f5a25a] hover:underline"><Star className="h-3.5 w-3.5" />Rate this enquiry</Link>}
        </div>
      )}
    </div>
  );
};

export default function Account() {
  const { customer, signOut } = useCustomer();
  const { data: rows, isLoading, error } = useQuery({ queryKey: ["my-inquiries", customer?.user_id, customer?.email_verified], queryFn: () => api.get("/customer/inquiries").then((r) => r.data), enabled: !!customer && customer.email_verified !== false, retry: false });
  const needsVerify = customer && customer.email_verified === false;
  const resend = async () => { try { await api.post("/customer/resend-verification", { origin: window.location.origin }); toast.success(`Confirmation email sent to ${customer.email}`); } catch (e) { toast.error(formatApiError(e)); } };
  let body;
  if (customer === null) body = <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>;
  else if (!customer) body = <SignInCard />;
  else body = (
    <div className="mx-auto max-w-4xl">
      <div data-testid="account-profile" className="flex flex-wrap items-center gap-4 rounded-3xl border border-white/10 bg-white/[0.04] p-6">
        {customer.picture ? <img src={customer.picture} alt="" referrerPolicy="no-referrer" className="h-14 w-14 rounded-full" /> : <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#1e5bd8] text-xl font-bold text-white">{customer.name?.[0]}</span>}
        <div className="min-w-0 flex-1 basis-[calc(100%-4.5rem)] sm:basis-auto"><div data-testid="account-name" className="text-lg font-semibold text-white">{customer.name}</div><div data-testid="account-email" className="break-all text-sm text-slate-400">{customer.email}</div></div>
        <div className="flex w-full gap-2 sm:w-auto">
        <Link to="/quote" data-testid="account-new-quote" className="btn-primary !py-2.5"><Send className="h-4 w-4" />New quote</Link>
        <button onClick={signOut} data-testid="account-signout" className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2.5 text-sm text-slate-200 hover:border-white/40"><LogOut className="h-4 w-4" />Sign out</button>
        </div>
      </div>
      {needsVerify && (
        <div data-testid="account-verify-banner" className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-100">
          <span>Please confirm your email — we sent a link to <b>{customer.email}</b>. Your quotation requests appear here once confirmed.</span>
          <button onClick={resend} data-testid="account-verify-resend" className="rounded-full border border-amber-300/40 px-4 py-1.5 text-xs font-semibold text-amber-100 hover:bg-amber-300/10">Resend email</button>
        </div>
      )}
      <h2 className="mt-10 flex items-center gap-2 text-lg font-semibold text-white"><FileText className="h-5 w-5 text-[#f5a25a]" />My quotation requests</h2>
      <div data-testid="account-inquiries" className="mt-4 space-y-3">
        {needsVerify || error ? <div className="rounded-2xl border border-dashed border-white/10 p-10 text-center text-sm text-slate-400">{needsVerify ? "Confirm your email to see your quotation requests." : formatApiError(error)}</div>
          : isLoading ? <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
          : rows?.length ? rows.map((q) => <InquiryCard key={q.ref} q={q} />)
          : <div data-testid="account-no-inquiries" className="rounded-2xl border border-dashed border-white/10 p-10 text-center text-sm text-slate-400">No quotation requests for {customer.email} yet. <Link to="/products" className="text-[color:var(--ntc-sky)] underline">Browse products</Link> to start one.</div>}
      </div>
    </div>
  );
  return (
    <div data-testid="account-page">
      <PageHero eyebrow="My account" title={customer ? `Welcome, ${customer.name?.split(" ")[0] || "back"}` : "Your NTC account"} text="Track your quotation requests with NTC – Nityananda Trading Company." />
      <section className="relative -mt-10 px-5 pb-24 sm:px-8">{body}</section>
    </div>
  );
}
