import { createContext, useContext, useEffect, useState } from "react";
import { toast } from "sonner";
import { DEFAULT_WA_TEXT } from "@/lib/api";

const SiteCtx = createContext(null);

export function SiteProvider({ children }) {
  const [compare, setCompare] = useState(() => {
    try { return JSON.parse(localStorage.getItem("ntc_compare") || "[]"); } catch { return []; }
  });
  const [waText, setWaText] = useState(DEFAULT_WA_TEXT);

  useEffect(() => { localStorage.setItem("ntc_compare", JSON.stringify(compare)); }, [compare]);

  const toggleCompare = (p) => {
    const exists = compare.some((x) => x.slug === p.slug);
    if (!exists && compare.length >= 4) { toast.error("You can compare up to 4 products"); return; }
    setCompare((list) => (exists ? list.filter((x) => x.slug !== p.slug) : [...list, { slug: p.slug, name: p.name, image: p.images?.[0] || "" }]));
  };
  const inCompare = (slug) => compare.some((x) => x.slug === slug);
  const clearCompare = () => setCompare([]);

  return (
    <SiteCtx.Provider value={{ compare, toggleCompare, inCompare, clearCompare, waText, setWaText }}>
      {children}
    </SiteCtx.Provider>
  );
}

export const useSite = () => useContext(SiteCtx);
