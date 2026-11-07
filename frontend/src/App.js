import { useEffect, lazy, Suspense } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, useLocation, Outlet, Link } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider } from "@/lib/auth";
import { SiteProvider } from "@/lib/site";
import { trackView } from "@/lib/api";
import { Navbar } from "@/components/site/Navbar";
import { Footer } from "@/components/site/Footer";
import { WhatsAppButton } from "@/components/site/WhatsAppButton";
import { ChatWidget } from "@/components/site/ChatWidget";
import { CompareBar } from "@/components/site/CompareBar";
import Home from "@/pages/Home";
import Catalogue from "@/pages/Catalogue";
import Compare from "@/pages/Compare";
import About from "@/pages/About";
import Industries from "@/pages/Industries";
import Quote from "@/pages/Quote";
import Contact from "@/pages/Contact";
import AdminLogin from "@/pages/admin/AdminLogin";
import AdminLayout from "@/pages/admin/AdminLayout";
import AdminDashboard from "@/pages/admin/AdminDashboard";
import AdminProducts from "@/pages/admin/AdminProducts";
import AdminShowcase from "@/pages/admin/AdminShowcase";
import AdminCatalog from "@/pages/admin/AdminCatalog";
import AdminInquiries from "@/pages/admin/AdminInquiries";
import AdminLeads from "@/pages/admin/AdminLeads";
import AdminFeedback from "@/pages/admin/AdminFeedback";
import Feedback from "@/pages/Feedback";

const ProductDetail = lazy(() => import("@/pages/ProductDetail"));

const RouteEffects = () => {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" }), 300);
    else window.scrollTo(0, 0);
    if (!pathname.startsWith("/admin") && !pathname.startsWith("/products/")) trackView(pathname);
  }, [pathname, hash]);
  return null;
};

const SiteLayout = () => (
  <>
    <Navbar />
    <main className="min-h-screen"><Outlet /></main>
    <Footer />
  </>
);

const NotFound = () => (
  <div className="mx-auto max-w-3xl px-5 pt-44 pb-20">
    <div className="eyebrow">404</div>
    <h1 className="mt-4 text-4xl font-semibold text-white">Page not found</h1>
    <Link to="/" className="btn-primary mt-8">Back home</Link>
  </div>
);

function App() {
  return (
    <AuthProvider>
      <SiteProvider>
        <BrowserRouter>
          <RouteEffects />
          <Suspense fallback={<div className="min-h-screen" />}>
            <Routes>
              <Route element={<SiteLayout />}>
                <Route path="/" element={<Home />} />
                <Route path="/products" element={<Catalogue />} />
                <Route path="/products/:slug" element={<ProductDetail />} />
                <Route path="/compare" element={<Compare />} />
                <Route path="/about" element={<About />} />
                <Route path="/industries" element={<Industries />} />
                <Route path="/quote" element={<Quote />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/feedback/:token" element={<Feedback />} />
                <Route path="*" element={<NotFound />} />
              </Route>
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminDashboard />} />
                <Route path="products" element={<AdminProducts />} />
                <Route path="showcase" element={<AdminShowcase />} />
                <Route path="catalog" element={<AdminCatalog />} />
                <Route path="inquiries" element={<AdminInquiries />} />
                <Route path="leads" element={<AdminLeads />} />
                <Route path="feedback" element={<AdminFeedback />} />
              </Route>
            </Routes>
          </Suspense>
          <CompareBar />
          <ChatWidget />
          <WhatsAppButton />
          <Toaster theme="dark" position="top-center" richColors />
        </BrowserRouter>
      </SiteProvider>
    </AuthProvider>
  );
}

export default App;
