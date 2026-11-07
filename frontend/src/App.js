import { useEffect, lazy, Suspense } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, useLocation, Outlet, Link } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider } from "@/lib/auth";
import { CustomerProvider } from "@/lib/customer";
import { AuthCallback } from "@/components/site/AuthCallback";
import Account, { ResetPassword, VerifyEmail } from "@/pages/Account";
import AdminAiStudio from "@/pages/admin/AdminAiStudio";
import AdminDocuments from "@/pages/admin/AdminDocuments";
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

function AppRoutes() {
  const location = useLocation();
  // Returning from Google sign-in: exchange session_id before normal routing.
  if (location.hash?.includes("session_id=")) return <AuthCallback />;
  return (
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
                <Route path="/account" element={<Account />} />
                <Route path="/account/reset" element={<ResetPassword />} />
                <Route path="/account/verify" element={<VerifyEmail />} />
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
                <Route path="ai-studio" element={<AdminAiStudio />} />
                <Route path="documents" element={<AdminDocuments />} />
              </Route>
            </Routes>
          </Suspense>
  );
}

function App() {
  return (
    <AuthProvider>
      <CustomerProvider>
      <SiteProvider>
        <BrowserRouter>
          <RouteEffects />
          <AppRoutes />
          <CompareBar />
          <ChatWidget />
          <WhatsAppButton />
          <Toaster theme="dark" position="top-center" richColors />
        </BrowserRouter>
      </SiteProvider>
      </CustomerProvider>
    </AuthProvider>
  );
}

export default App;
