import { createContext, useContext, useState, useCallback, useRef } from "react";
import { api } from "@/lib/api";

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const checked = useRef(false);

  const ensure = useCallback(() => {
    if (checked.current) return;
    checked.current = true;
    api.get("/auth/me").then((r) => setUser(r.data)).catch(() => setUser(false));
  }, []);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    localStorage.setItem("ntc_token", data.access_token);
    checked.current = true;
    setUser(data);
    return data;
  }, []);

  const logout = useCallback(async () => {
    await api.post("/auth/logout").catch(() => {});
    localStorage.removeItem("ntc_token");
    setUser(false);
  }, []);

  const adopt = useCallback((data) => {
    localStorage.setItem("ntc_token", data.access_token);
    checked.current = true;
    setUser(data);
  }, []);

  return <AuthCtx.Provider value={{ user, login, logout, ensure, adopt }}>{children}</AuthCtx.Provider>;
}

export const useAuth = () => useContext(AuthCtx);
