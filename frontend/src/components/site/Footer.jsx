import { Link } from "react-router-dom";
import { Mail, MapPin, Phone } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Logo } from "./Logo";
import { WhatsAppIcon } from "./Bits";
import { CONTACT, api, waLink } from "@/lib/api";

export const Footer = () => {
  const { data: cats = [] } = useQuery({ queryKey: ["categories"], queryFn: () => api.get("/categories").then((r) => r.data) });
  return (
    <footer data-testid="site-footer" className="relative mt-24 border-t border-[rgba(92,200,240,0.12)] bg-[#040814] pb-28 md:pb-12">
      <div className="h-px w-full brand-gradient-bar opacity-60" />
      <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 pt-16 md:grid-cols-12">
        <div className="md:col-span-4">
          <Logo testid="footer-logo-link" />
          <p className="mt-6 text-sm leading-relaxed text-[color:var(--ntc-muted)] max-w-sm">
            NTC – Nityananda Trading Company supplies industrial automation and control products to manufacturers, OEMs and panel builders, with sourcing, technical support and long-term partnership.
          </p>
          <a href={waLink()} target="_blank" rel="noreferrer" data-testid="footer-whatsapp-link" className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#25D366]/10 border border-[#25D366]/40 px-4 py-2 text-sm text-[#5ef08f] hover:bg-[#25D366]/20 transition-colors">
            <WhatsAppIcon className="h-4 w-4" /> Chat on WhatsApp
          </a>
        </div>
        <div className="md:col-span-3">
          <h4 className="eyebrow mb-5">Categories</h4>
          <ul className="grid grid-cols-2 md:grid-cols-1 gap-2.5 text-sm">
            {cats.filter((c) => c.product_count > 0).slice(0, 12).map((c) => (
              <li key={c.slug}><Link to={`/products?category=${c.slug}`} data-testid={`footer-category-${c.slug}`} className="text-slate-300 hover:text-[color:var(--ntc-sky)] transition-colors">{c.name}</Link></li>
            ))}
          </ul>
        </div>
        <div className="md:col-span-2">
          <h4 className="eyebrow mb-5">Company</h4>
          <ul className="space-y-2.5 text-sm">
            {[["/about", "About NTC"], ["/industries", "Industries"], ["/products", "Catalogue"], ["/compare", "Compare"], ["/quote", "Request Quote"], ["/contact", "Contact"], ["/admin/login", "Admin"]].map(([to, l]) => (
              <li key={to}><Link to={to} data-testid={`footer-link-${l.toLowerCase().replace(/\s+/g, "-")}`} className="text-slate-300 hover:text-[color:var(--ntc-sky)] transition-colors">{l}</Link></li>
            ))}
          </ul>
        </div>
        <div className="md:col-span-3">
          <h4 className="eyebrow mb-5">Reach us</h4>
          <ul className="space-y-4 text-sm text-slate-300">
            <li className="flex gap-3"><MapPin className="h-4 w-4 mt-0.5 shrink-0 text-[color:var(--ntc-sky)]" /><span>{CONTACT.address}</span></li>
            <li><a href={`tel:+${CONTACT.phoneRaw}`} data-testid="footer-phone-link" className="flex gap-3 hover:text-white"><Phone className="h-4 w-4 text-[color:var(--ntc-sky)]" />{CONTACT.phone}</a></li>
            <li><a href={`mailto:${CONTACT.email}`} data-testid="footer-email-link" className="flex gap-3 hover:text-white break-all"><Mail className="h-4 w-4 text-[color:var(--ntc-sky)]" />{CONTACT.email}</a></li>
          </ul>
        </div>
      </div>
      <div className="mx-auto mt-14 flex max-w-7xl flex-col gap-2 px-5 sm:px-8 pt-6 border-t border-white/5 text-xs text-slate-500 md:flex-row md:justify-between">
        <span>© {new Date().getFullYear()} NTC – Nityananda Trading Company, Jaipur. All rights reserved.</span>
        <span>Brand names and trademarks belong to their respective owners.</span>
      </div>
    </footer>
  );
};
