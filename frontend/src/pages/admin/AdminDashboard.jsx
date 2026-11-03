import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Package, Inbox, Users, Eye, TrendingUp, Tags } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid } from "recharts";
import { api } from "@/lib/api";
import { AdminTitle } from "./AdminLayout";

const Stat = ({ icon: I, label, value, testid, accent = "var(--ntc-sky)" }) => (
  <div data-testid={testid} className="rounded-2xl glass p-5">
    <div className="flex items-center justify-between"><span className="text-xs uppercase tracking-wider text-slate-400">{label}</span><I className="h-4 w-4" style={{ color: accent }} /></div>
    <div className="mt-3 font-display text-3xl font-semibold text-white">{value}</div>
  </div>
);

const tip = { contentStyle: { background: "#0a1430", border: "1px solid rgba(92,200,240,0.25)", borderRadius: 10, color: "#fff" } };

export default function AdminDashboard() {
  const { data } = useQuery({ queryKey: ["analytics"], queryFn: () => api.get("/admin/analytics").then((r) => r.data) });
  const t = data?.totals || {};
  return (
    <div data-testid="admin-dashboard">
      <AdminTitle title="Dashboard" text="Catalogue, inquiry and traffic overview." />
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        <Stat testid="stat-products" icon={Package} label="Products" value={t.products ?? "–"} />
        <Stat testid="stat-categories" icon={Tags} label="Categories" value={t.categories ?? "–"} accent="var(--ntc-mauve)" />
        <Stat testid="stat-inquiries" icon={Inbox} label="Inquiries" value={t.inquiries ?? "–"} />
        <Stat testid="stat-new-inquiries" icon={Inbox} label="New" value={t.new_inquiries ?? "–"} accent="#f59e0b" />
        <Stat testid="stat-leads" icon={Users} label="Leads" value={t.leads ?? "–"} accent="var(--ntc-mauve)" />
        <Stat testid="stat-views" icon={Eye} label="Views (14d)" value={t.views_14d ?? "–"} />
      </div>
      <div className="mt-6 grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl glass p-6">
          <div className="flex items-center justify-between"><h3 className="font-semibold text-white">Last 14 days</h3><span className="flex items-center gap-1 text-xs text-emerald-300"><TrendingUp className="h-3.5 w-3.5" />Won rate {t.conversion ?? 0}%</span></div>
          <div className="mt-6 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.timeline || []}>
                <defs>
                  <linearGradient id="gv" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#5cc8f0" stopOpacity={0.5} /><stop offset="100%" stopColor="#5cc8f0" stopOpacity={0} /></linearGradient>
                  <linearGradient id="gi" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#b06fb5" stopOpacity={0.6} /><stop offset="100%" stopColor="#b06fb5" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="date" tickFormatter={(d) => d.slice(5)} stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} allowDecimals={false} />
                <Tooltip {...tip} />
                <Area type="monotone" dataKey="views" stroke="#5cc8f0" fill="url(#gv)" strokeWidth={2} />
                <Area type="monotone" dataKey="inquiries" stroke="#b06fb5" fill="url(#gi)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="rounded-2xl glass p-6">
          <h3 className="font-semibold text-white">Inquiry pipeline</h3>
          <div className="mt-6 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.status || []}>
                <XAxis dataKey="status" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} allowDecimals={false} />
                <Tooltip {...tip} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
                <Bar dataKey="count" fill="#1e5bd8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      <div className="mt-6 grid lg:grid-cols-2 gap-6">
        <div className="rounded-2xl glass p-6">
          <h3 className="font-semibold text-white">Most viewed products</h3>
          <div className="mt-4 space-y-2">
            {(data?.top_products || []).length ? data.top_products.map((p) => (
              <Link key={p.slug} to={`/products/${p.slug}`} target="_blank" className="flex justify-between rounded-lg bg-white/[0.02] px-4 py-2.5 text-sm text-slate-200 hover:bg-white/5"><span className="truncate">{p.name}</span><span className="font-mono text-[color:var(--ntc-sky)]">{p.views}</span></Link>
            )) : <p className="text-sm text-slate-500">No product views yet.</p>}
          </div>
        </div>
        <div className="rounded-2xl glass p-6">
          <h3 className="font-semibold text-white">Inquiry sources</h3>
          <div className="mt-4 space-y-2">
            {(data?.sources || []).length ? data.sources.map((s) => (
              <div key={s.source} className="flex justify-between rounded-lg bg-white/[0.02] px-4 py-2.5 text-sm text-slate-200"><span className="capitalize">{s.source.replace(/_/g, " ")}</span><span className="font-mono text-[color:var(--ntc-mauve)]">{s.count}</span></div>
            )) : <p className="text-sm text-slate-500">No inquiries yet.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
