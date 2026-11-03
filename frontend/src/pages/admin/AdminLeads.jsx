import { useQuery } from "@tanstack/react-query";
import { Mail } from "lucide-react";
import { api } from "@/lib/api";
import { WhatsAppIcon } from "@/components/site/Bits";
import { AdminTitle } from "./AdminLayout";

export default function AdminLeads() {
  const { data = [] } = useQuery({ queryKey: ["admin-leads"], queryFn: () => api.get("/admin/leads").then((r) => r.data) });
  return (
    <div data-testid="admin-leads-page">
      <AdminTitle title="Customer Leads" text="Unique customers built from every inquiry — your growing B2B database." />
      <div className="overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[820px] text-sm">
          <thead className="bg-white/[0.03] text-left text-xs uppercase tracking-wider text-slate-400"><tr><th className="p-4">Customer</th><th className="p-4">Contact</th><th className="p-4">Location</th><th className="p-4">Inquiries</th><th className="p-4">Products of interest</th><th className="p-4">Last inquiry</th><th className="p-4" /></tr></thead>
          <tbody>
            {data.map((l) => (
              <tr key={l.email} data-testid={`lead-row-${l.email}`} className="border-t border-white/5">
                <td className="p-4"><div className="text-white">{l.name}</div><div className="text-xs text-slate-500">{l.company || "—"}</div></td>
                <td className="p-4 text-xs text-slate-300">{l.phone}<div className="text-slate-500">{l.email}</div></td>
                <td className="p-4 text-slate-300">{l.location || "—"}</td>
                <td className="p-4 font-mono text-[color:var(--ntc-sky)]">{l.inquiries}{l.won ? <span className="ml-2 text-emerald-300">({l.won} won)</span> : null}</td>
                <td className="p-4 text-xs text-slate-300 max-w-[220px]">{l.products.join(", ") || "—"}</td>
                <td className="p-4 text-xs text-slate-400">{new Date(l.last_inquiry).toLocaleDateString("en-IN")}</td>
                <td className="p-4"><div className="flex gap-2">
                  <a href={`https://wa.me/${(l.phone || "").replace(/\D/g, "").replace(/^(\d{10})$/, "91$1")}`} target="_blank" rel="noreferrer" className="rounded-full bg-[#25D366]/15 p-2 text-[#5ef08f]"><WhatsAppIcon className="h-4 w-4" /></a>
                  <a href={`mailto:${l.email}`} className="rounded-full bg-white/5 p-2 text-slate-300"><Mail className="h-4 w-4" /></a>
                </div></td>
              </tr>
            ))}
            {!data.length && <tr><td colSpan={7} className="p-10 text-center text-slate-500">No leads yet. They appear automatically when customers submit inquiries.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
