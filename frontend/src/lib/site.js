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

  const [basket, setBasket] = useState(() => {
    try { return JSON.parse(localStorage.getItem("ntc_quote") || "[]"); } catch { return []; }
  });
  useEffect(() => { localStorage.setItem("ntc_quote", JSON.stringify(basket)); }, [basket]);
  const addToBasket = (p, quantity = "1") => {
    if (basket.some((x) => x.slug === p.slug)) { toast.info("Already in your quote list"); return; }
    if (basket.length >= 30) { toast.error("Your quote list can hold up to 30 products"); return; }
    setBasket((l) => [...l, { slug: p.slug, name: p.name, brand_model: [p.brand_name, p.model].filter(Boolean).join(" / "), image: p.images?.[0] || "", quantity }]);
    toast.success("Added to your quote list");
  };
  const removeFromBasket = (slug) => setBasket((l) => l.filter((x) => x.slug !== slug));
  const inBasket = (slug) => basket.some((x) => x.slug === slug);
  const clearBasket = () => setBasket([]);

  return (
    <SiteCtx.Provider value={{ compare, toggleCompare, inCompare, clearCompare, waText, setWaText, basket, addToBasket, removeFromBasket, inBasket, clearBasket }}>
      {children}
    </SiteCtx.Provider>
  );
}

export const useSite = () => useContext(SiteCtx);
