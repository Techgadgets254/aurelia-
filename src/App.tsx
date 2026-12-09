import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { SiteProvider } from './context/SiteContext.tsx';
import { Header } from './components/Header.tsx';
import { Footer } from './components/Footer.tsx';
import { ViewingModal } from './components/ViewingModal.tsx';
import { WishlistDrawer } from './components/WishlistDrawer.tsx';
import { ClosingContactSection } from './components/ClosingContactSection.tsx';
import { FloatingWhatsApp } from './components/FloatingWhatsApp.tsx';
import { useSmoothScroll } from './lib/animations.ts';

const HomePage = lazy(() =>
  import('./pages/HomePage.tsx').then((m) => ({ default: m.HomePage }))
);
const PropertiesPage = lazy(() =>
  import('./pages/PropertiesPage.tsx').then((m) => ({ default: m.PropertiesPage }))
);
const PropertyDetailPage = lazy(() =>
  import('./pages/PropertyDetailPage.tsx').then((m) => ({
    default: m.PropertyDetailPage,
  }))
);
const ServicesPage = lazy(() =>
  import('./pages/ServicesPage.tsx').then((m) => ({ default: m.ServicesPage }))
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage.tsx').then((m) => ({ default: m.AboutPage }))
);
const LocationPage = lazy(() =>
  import('./pages/LocationPage.tsx').then((m) => ({ default: m.LocationPage }))
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage.tsx').then((m) => ({ default: m.ContactPage }))
);
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage.tsx'));

function ScrollToTopOnNavigate() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

function PageLoader() {
  return (
    <div
      data-page-loader="true"
      className="min-h-[95vh] flex items-center justify-center bg-[#f7f5f1]"
    >
      <div className="w-7 h-7 rounded-full border-2 border-[#b8936a] border-t-transparent animate-spin" />
    </div>
  );
}

function AppShell() {
  const location = useLocation();
  const hideClosingContact =
    location.pathname.startsWith('/admin') || location.pathname.startsWith('/contact');

  return (
    <div className="min-h-screen w-full overflow-x-clip flex flex-col bg-white text-[#1f1e1c]">
      <Header />

      <main className="flex-1 w-full min-w-0">
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/properties" element={<PropertiesPage />} />
            <Route path="/properties/:slug" element={<PropertyDetailPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/location" element={<LocationPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="*" element={<HomePage />} />
          </Routes>
        </Suspense>
      </main>

      {!hideClosingContact && <ClosingContactSection />}
      <Footer />
      <ViewingModal />
      <WishlistDrawer />
      <FloatingWhatsApp />
    </div>
  );
}

export default function App() {
  useSmoothScroll();
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const handler = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

  return (
    <SiteProvider>
      <ScrollToTopOnNavigate />

      {mapsQuotaExceeded && (
        <div
          role="alert"
          className="sticky top-0 z-50 w-full bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-center text-xs text-amber-900"
        >
          Google Maps Platform demo quota reached for this preview.{' '}
          <a
            href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold underline hover:text-amber-950"
          >
            Learn how to switch to your own Google Cloud billing key
          </a>
          .
        </div>
      )}

      <AppShell />
    </SiteProvider>
  );
}
