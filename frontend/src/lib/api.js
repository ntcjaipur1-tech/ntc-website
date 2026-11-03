import axios from "axios";

export const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export const api = axios.create({ baseURL: API, withCredentials: true });
api.interceptors.request.use((c) => {
  const t = localStorage.getItem("ntc_token");
  if (t) c.headers.Authorization = `Bearer ${t}`;
  return c;
});

export const fileUrl = (p) => (!p ? "" : p.startsWith("http") ? p : `${API}/files/${p}`);

export function formatApiError(e) {
  const detail = e?.response?.data?.detail;
  if (detail == null) return e?.message || "Something went wrong. Please try again.";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail))
    return detail.map((x) => (x && typeof x.msg === "string" ? `${(x.loc || []).slice(-1)[0] || ""}: ${x.msg}` : JSON.stringify(x))).join(" ");
  return detail.msg || String(detail);
}

export const CONTACT = {
  company: "NTC – Nityananda Trading Company",
  phone: "+91 96940 95993",
  phoneRaw: "919694095993",
  email: "ntcjaipur1@gmail.com",
  address: "Shop No-06, Sangam Colony, Sikar Road, Rd Number 14, near MRF Tyre Showroom, Vishwakarma Industrial Area, Jaipur, Rajasthan 302013",
  mapQuery: "Sangam Colony Sikar Road Vishwakarma Industrial Area Jaipur 302013",
};

export const DEFAULT_WA_TEXT = "Hello NTC, I would like to enquire about your industrial automation products.";
export const waLink = (text) => `https://wa.me/${CONTACT.phoneRaw}?text=${encodeURIComponent(text || DEFAULT_WA_TEXT)}`;
export const productWaText = (p) =>
  `Hello NTC, I am interested in ${p.name}${p.model ? ` (Model: ${p.model})` : ""}${p.brand_name ? ` by ${p.brand_name}` : ""}. Please share price and availability.`;

export const trackView = (path, product_slug = "") => {
  api.post("/track", { path, product_slug }).catch(() => {});
};
