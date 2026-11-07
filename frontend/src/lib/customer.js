import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api";

const CustomerCtx = createContext(null);

// REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
export const googleSignIn = (afterPath) => {
  sessionStorage.setItem("ntc_after_login", afterPath);
  const redirectUrl = window.location.origin + "/account";
  window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
};

export function CustomerProvider({ children }) {
  const [customer, setCustomer] = useState(null);
  const refresh = useCallback(() => api.get("/customer/me").then((r) => setCustomer(r.data)).catch(() => setCustomer(false)), []);
  useEffect(() => {
    // Returning from Google: AuthCallback exchanges the session first.
    if (window.location.hash?.includes("session_id=")) return;
    refresh();
  }, [refresh]);
  const signOut = useCallback(async () => { await api.post("/customer/logout").catch(() => {}); setCustomer(false); }, []);
  return <CustomerCtx.Provider value={{ customer, setCustomer, refresh, signOut }}>{children}</CustomerCtx.Provider>;
}

export const useCustomer = () => useContext(CustomerCtx);
