import { Link, useLocation } from "react-router-dom";
import { GitCompare, X } from "lucide-react";
import { useSite } from "@/lib/site";

export const CompareBar = () => {
  const { compare, toggleCompare, clearCompare } = useSite();
  const loc = useLocation();
  if (!compare.length || loc.pathname.startsWith("/admin") || loc.pathname === "/compare") return null;
  return (
    <div data-testid="compare-bar" className="fixed bottom-4 left-3 right-[72px] md:left-6 md:right-auto md:max-w-xl z-40 glass !bg-[#081230]/95 rounded-2xl px-4 py-3 flex items-center gap-3">
      <GitCompare className="h-5 w-5 shrink-0 text-[color:var(--ntc-sky)]" />
      <div className="flex flex-1 gap-2 overflow-x-auto scrollbar-thin">
        {compare.map((c) => (
          <span key={c.slug} className="flex shrink-0 items-center gap-1.5 rounded-full bg-white/5 px-3 py-1 text-xs text-slate-200 max-w-[160px]">
            <span className="truncate">{c.name}</span>
            <button data-testid={`compare-bar-remove-${c.slug}`} onClick={() => toggleCompare(c)}><X className="h-3 w-3" /></button>
          </span>
        ))}
      </div>
      <button data-testid="compare-bar-clear" onClick={clearCompare} className="hidden sm:block text-xs text-slate-400 hover:text-white">Clear</button>
      <Link to="/compare" data-testid="compare-bar-go" className="btn-primary !px-4 !py-2 shrink-0">Compare ({compare.length})</Link>
    </div>
  );
};
