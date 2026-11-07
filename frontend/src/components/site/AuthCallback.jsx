import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { Loader2, AlertCircle } from "lucide-react";
import { api, formatApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCustomer } from "@/lib/customer";

export const AuthCallback = () => {
  const { hash } = useLocation();
  const nav = useNavigate();
  const { adopt } = useAuth();
  const { setCustomer } = useCustomer();
  const done = useRef(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    const sid = new URLSearchParams(hash.slice(1)).get("session_id");
    window.history.replaceState(null, "", window.location.pathname);
    api.post("/auth/google/session", { session_id: sid }).then(({ data }) => {
      if (data.kind === "admin") { adopt(data); nav("/admin", { replace: true }); return; }
      setCustomer(data);
      const next = sessionStorage.getItem("ntc_after_login") || "/account";
      sessionStorage.removeItem("ntc_after_login");
      nav(next.startsWith("/") && !next.startsWith("//") ? next : "/account", { replace: true });
    }).catch((e) => { setCustomer(false); setErr(formatApiError(e)); });
  }, [hash, nav, adopt, setCustomer]);
  return (
    <div data-testid="auth-callback" className="flex min-h-screen items-center justify-center px-5">
      {err ? (
        <div data-testid="auth-callback-error" className="max-w-md rounded-3xl border border-white/10 bg-white/[0.04] p-8 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-amber-300" />
          <p className="mt-3 text-white">{err}</p>
          <Link to="/account" className="btn-primary mt-6 inline-flex">Try again</Link>
        </div>
      ) : <Loader2 className="h-7 w-7 animate-spin text-slate-400" />}
    </div>
  );
};
