import { useQuery } from "@tanstack/react-query";
import { Lightbulb } from "lucide-react";
import { api } from "@/lib/api";

export const LIGHT_TYPE_SLUG = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export const LightTypeBar = ({ params, setParam }) => {
  const { data: types = [] } = useQuery({ queryKey: ["light-types"], queryFn: () => api.get("/lighting/types").then((r) => r.data) });
  const cur = params.get("light_type") || "";
  const pick = (t) => { const p = new URLSearchParams(params); t ? p.set("light_type", t) : p.delete("light_type"); setParam(p); };
  if (!types.length) return null;
  return (
    <div data-testid="light-type-bar" className="mb-6 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="mb-3 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400"><Lightbulb className="h-3.5 w-3.5 text-[#f5821f]" />Light type</div>
      <div className="flex flex-wrap gap-2">
        {[{ name: "", label: "All lights" }, ...types].map((t) => {
          const on = cur === t.name;
          return (
            <button key={t.name || "all"} type="button" onClick={() => pick(t.name)} data-testid={`light-type-${t.name ? LIGHT_TYPE_SLUG(t.name) : "all"}`}
              className={`rounded-full border px-4 py-2 text-sm transition-colors ${on ? "border-transparent bg-[#f5821f] text-white font-semibold" : "border-white/15 bg-white/5 text-slate-200 hover:border-white/40 hover:text-white"}`}>
              {t.label || t.name}{t.name && <span className={`ml-1.5 font-mono text-[11px] ${on ? "text-white/80" : "text-slate-500"}`}>{t.series}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
};
