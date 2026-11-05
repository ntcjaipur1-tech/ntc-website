import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Menu, X, ArrowUpRight, Phone } from "lucide-react";
import { Logo } from "./Logo";
import { CategoryBar } from "./CategoryBar";
import { CONTACT } from "@/lib/api";

const LINKS = [
  { to: "/products", label: "Products" },
  { to: "/industries", label: "Industries" },
  { to: "/about", label: "About NTC" },
  { to: "/compare", label: "Compare" },
  { to: "/contact", label: "Contact" },
];

export const Navbar = () => {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const loc = useLocation();

  useEffect(() => setOpen(false), [loc.pathname]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 20);
    on();
    window.addEventListener("scroll", on);
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <header data-testid="main-navigation-bar" className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${scrolled || open ? "bg-[#061334]/95 shadow-[0_8px_30px_rgba(0,0,0,0.35)]" : "bg-[#061334]/90"} backdrop-blur-xl border-b border-[rgba(98,196,236,0.12)]`}>
      <div className="hidden md:block border-b border-white/5">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 sm:px-8 py-1.5 font-mono text-[11px] text-[color:var(--ntc-muted)]">
          <span>Industrial Automation • Sourcing • Technical Support — Jaipur, India</span>
          <a href={`tel:+${CONTACT.phoneRaw}`} data-testid="topbar-phone-link" className="flex items-center gap-1.5 hover:text-white transition-colors"><Phone className="h-3 w-3" />{CONTACT.phone}</a>
        </div>
      </div>
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 sm:px-8 py-3.5">
        <Logo />
        <div className="hidden lg:flex items-center gap-1">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} data-testid={`nav-link-${l.label.toLowerCase().replace(/\s+/g, "-")}`}
              className={({ isActive }) => `relative rounded-full px-4 py-2 text-sm transition-colors ${isActive ? "text-white bg-white/[0.06]" : "text-slate-300 hover:text-white"}`}>
              {l.label}
            </NavLink>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <Link to="/quote" data-testid="nav-request-quote-button" className="btn-primary hidden sm:inline-flex !py-2.5 !px-5">
            Request Quote <ArrowUpRight className="h-4 w-4" />
          </Link>
          <button data-testid="mobile-menu-toggle" onClick={() => setOpen(!open)} className="lg:hidden rounded-full p-2.5 text-white border border-white/10" aria-label="Menu">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>
      <div className="h-[2px] w-full brand-gradient-bar opacity-90" />
      {loc.pathname === "/" && !open && <CategoryBar />}
      {open && (
        <div data-testid="mobile-menu" className="lg:hidden border-t border-white/5 px-5 pb-6 pt-2">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} data-testid={`mobile-nav-link-${l.label.toLowerCase().replace(/\s+/g, "-")}`} className="block py-3 text-lg font-display text-slate-200 border-b border-white/5">{l.label}</NavLink>
          ))}
          <Link to="/quote" data-testid="mobile-request-quote-button" className="btn-primary mt-5 w-full">Request Quote</Link>
        </div>
      )}
    </header>
  );
};
