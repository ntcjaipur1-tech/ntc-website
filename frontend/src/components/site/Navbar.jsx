import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ArrowUpRight, Phone } from "lucide-react";
import { Logo } from "./Logo";
import { CategoryBar } from "./CategoryBar";
import { CONTACT } from "@/lib/api";
import { useSite } from "@/lib/site";

const LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/products", label: "Products" },
  { to: "/industries", label: "Industries" },
  { to: "/about", label: "About NTC" },
  { to: "/compare", label: "Compare" },
  { to: "/contact", label: "Contact" },
];

const slug = (l) => l.label.toLowerCase().replace(/\s+/g, "-");

export const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const loc = useLocation();
  const { basket } = useSite();

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 20);
    on();
    window.addEventListener("scroll", on);
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <header data-testid="main-navigation-bar" className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${scrolled ? "bg-[#061334]/95 shadow-[0_8px_30px_rgba(0,0,0,0.35)]" : "bg-[#061334]/90"} backdrop-blur-xl border-b border-[rgba(98,196,236,0.12)]`}>
      <div className="hidden md:block border-b border-white/5">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 sm:px-8 py-1.5 font-mono text-[11px] text-[color:var(--ntc-muted)]">
          <span>Industrial Automation • Sourcing • Technical Support — Jaipur, India</span>
          <a href={`tel:+${CONTACT.phoneRaw}`} data-testid="topbar-phone-link" className="flex items-center gap-1.5 hover:text-white transition-colors"><Phone className="h-3 w-3" />{CONTACT.phone}</a>
        </div>
      </div>
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 sm:px-8 py-3 lg:py-3.5">
        <Logo />
        <div className="hidden lg:flex items-center gap-1">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} data-testid={`nav-link-${slug(l)}`}
              className={({ isActive }) => `relative rounded-full px-4 py-2 text-sm transition-colors ${isActive ? "text-white bg-white/[0.06]" : "text-slate-300 hover:text-white"}`}>
              {l.label}
            </NavLink>
          ))}
        </div>
        <Link to="/quote" data-testid="nav-request-quote-button" className="btn-primary relative shrink-0 !py-2 !px-4 text-sm sm:!py-2.5 sm:!px-5">
          <span className="hidden sm:inline">Request Quote</span><span className="sm:hidden">Quote</span> <ArrowUpRight className="h-4 w-4" />
          {basket.length > 0 && <span data-testid="nav-quote-count" className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-[11px] font-bold text-[#c2410c] ring-2 ring-[#061334]">{basket.length}</span>}
        </Link>
      </nav>
      <div data-testid="mobile-nav-links" className="lg:hidden border-t border-white/5">
        <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden px-3 sm:px-6 py-1.5">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} data-testid={`mobile-nav-link-${slug(l)}`}
              className={({ isActive }) => `shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors ${isActive ? "bg-white/10 text-white" : "text-slate-300 hover:text-white"}`}>
              {l.label}
            </NavLink>
          ))}
        </div>
      </div>
      <div className="h-[2px] w-full brand-gradient-bar opacity-90" />
      {loc.pathname === "/" && <CategoryBar />}
    </header>
  );
};
