import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Loader2, Lock } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { formatApiError } from "@/lib/api";
import { Logo } from "@/components/site/Logo";
import { GoogleButton } from "@/components/site/GoogleButton";
import { googleSignIn } from "@/lib/customer";

export default function AdminLogin() {
  const { user, login, ensure } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { ensure(); }, [ensure]);
  if (user) return <Navigate to="/admin" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr("");
    try { await login(email, password); nav("/admin"); } catch (e2) { setErr(formatApiError(e2)); }
    setBusy(false);
  };

  return (
    <div data-testid="admin-login-page" className="relative flex min-h-screen items-center justify-center px-5 noise">
      <div className="absolute inset-0 grid-bg opacity-50" />
      <div className="absolute left-1/4 top-1/4 h-72 w-72 rounded-full bg-[color:var(--ntc-mauve)]/20 blur-3xl" />
      <div className="absolute right-1/4 bottom-1/4 h-72 w-72 rounded-full bg-[color:var(--ntc-royal)]/25 blur-3xl" />
      <form onSubmit={submit} className="relative w-full max-w-md glass rounded-3xl p-8 sm:p-10">
        <Logo />
        <h1 className="mt-10 text-3xl font-semibold text-white">Admin console</h1>
        <p className="mt-2 text-sm text-[color:var(--ntc-muted)]">Sign in to manage products, quotations and leads.</p>
        <label className="mt-8 block"><span className="mb-1.5 block text-xs text-slate-300">Email</span>
          <input data-testid="login-email-input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input-dark" /></label>
        <label className="mt-4 block"><span className="mb-1.5 block text-xs text-slate-300">Password</span>
          <input data-testid="login-password-input" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="input-dark" /></label>
        {err && <p data-testid="login-error" className="mt-4 text-sm text-red-400">{err}</p>}
        <button data-testid="login-submit-button" disabled={busy} className="btn-primary mt-8 w-full">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}Sign in</button>
        <div className="my-6 flex items-center gap-3 text-xs text-slate-500"><span className="h-px flex-1 bg-white/10" />or<span className="h-px flex-1 bg-white/10" /></div>
        <GoogleButton testid="admin-google-signin" label="Sign in with Google" onClick={() => googleSignIn("/admin")} />
        <p className="mt-3 text-center text-xs text-slate-500">Google sign-in works only for the NTC company account.</p>
      </form>
    </div>
  );
}
