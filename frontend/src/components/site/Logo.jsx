import { Link } from "react-router-dom";

export const Logo = ({ compact = false, testid = "brand-logo-link" }) => (
  <Link to="/" data-testid={testid} className="group flex items-center gap-3">
    <span className="relative flex h-11 w-[58px] items-center justify-center rounded-xl bg-white px-1.5 shadow-[0_0_0_1px_rgba(92,200,240,0.35),0_6px_24px_rgba(92,200,240,0.18)] transition-transform duration-300 group-hover:scale-105">
      <img src="/ntc-logo.png" alt="NTC logo" className="h-full w-full object-contain" />
    </span>
    {!compact && (
      <span className="leading-tight">
        <span className="block font-display text-[15px] font-semibold tracking-wide text-white">Nityananda</span>
        <span className="block font-mono text-[9.5px] uppercase tracking-[0.24em] text-[color:var(--ntc-muted)]">Trading Company</span>
      </span>
    )}
  </Link>
);
