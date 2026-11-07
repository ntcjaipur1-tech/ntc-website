import { useEffect, useState } from "react";
import { Navigate, NavLink, Outlet, Link } from "react-router-dom";
import { LayoutDashboard, Package, Tags, Inbox, Users, LogOut, Loader2, Menu, ExternalLink, GalleryHorizontal, Star, Wand2, FolderOpen } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { Logo } from "@/components/site/Logo";

const NAV = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/products", label: "Products", icon: Package },
  { to: "/admin/showcase", label: "Homepage Showcase", icon: GalleryHorizontal },
  { to: "/admin/catalog", label: "Categories & Brands", icon: Tags },
  { to: "/admin/inquiries", label: "Quotations", icon: Inbox },
  { to: "/admin/leads", label: "Customer Leads", icon: Users },
  { to: "/admin/feedback", label: "Customer Feedback", icon: Star },
  { to: "/admin/ai-studio", label: "AI Image Studio", icon: Wand2 },
  { to: "/admin/documents", label: "Document Library", icon: FolderOpen },
];

export default function AdminLayout() {
  const { user, logout, ensure } = useAuth();
  const [open, setOpen] = useState(false);
  useEffect(() => { ensure(); }, [ensure]);
  if (user === null) return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-[color:var(--ntc-sky)]" /></div>;
  if (!user) return <Navigate to="/admin/login" replace />;

  return (
    <div data-testid="admin-layout" className="min-h-screen lg:flex">
      <aside className={`${open ? "block" : "hidden"} lg:block lg:w-64 shrink-0 border-r border-white/5 bg-[#050f2a] lg:min-h-screen`}>
        <div className="p-6 hidden lg:block"><Logo /></div>
        <nav className="px-3 space-y-1 py-3 lg:py-0">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} onClick={() => setOpen(false)} data-testid={`admin-nav-${n.label.toLowerCase().replace(/[^a-z]+/g, "-")}`}
              className={({ isActive }) => `flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm transition-colors ${isActive ? "bg-[color:var(--ntc-sky)]/10 text-[color:var(--ntc-sky)] border border-[color:var(--ntc-sky)]/20" : "text-slate-300 hover:bg-white/5 border border-transparent"}`}>
              <n.icon className="h-4 w-4" />{n.label}
            </NavLink>
          ))}
          <Link to="/" target="_blank" className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm text-slate-400 hover:bg-white/5"><ExternalLink className="h-4 w-4" />View website</Link>
          <button data-testid="logout-button" onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm text-slate-400 hover:bg-white/5"><LogOut className="h-4 w-4" />Sign out</button>
        </nav>
        <div className="hidden lg:block px-6 py-6 mt-6 text-xs text-slate-500 break-all">{user.email}</div>
      </aside>
      <div className="flex-1 min-w-0">
        <header className="lg:hidden flex items-center justify-between border-b border-white/5 px-5 py-3"><Logo compact /><button data-testid="admin-menu-toggle" onClick={() => setOpen(!open)} className="p-2 text-white"><Menu className="h-5 w-5" /></button></header>
        <main className="p-5 sm:p-8 lg:p-10 pb-28"><Outlet /></main>
      </div>
    </div>
  );
}

export const AdminTitle = ({ title, text, children }) => (
  <div className="mb-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
    <div><h1 className="text-2xl sm:text-3xl font-semibold text-white">{title}</h1>{text && <p className="mt-1 text-sm text-[color:var(--ntc-muted)]">{text}</p>}</div>
    {children && <div className="flex gap-3">{children}</div>}
  </div>
);
