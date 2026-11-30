import { lazy, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { IntroSplash } from '@/components/intro/IntroSplash';
import { CookieNotice } from '@/components/legal/CookieNotice';
import { NotFoundPage } from '@/pages/NotFoundPage';

const LandingPage = lazy(() =>
  import('@/pages/LandingPage').then((module) => ({ default: module.LandingPage })),
);
const LiveCockpitRoute = lazy(() =>
  import('@/routes/CockpitRoutes').then((module) => ({ default: module.LiveCockpitRoute })),
);
const DemoCockpitRoute = lazy(() =>
  import('@/routes/CockpitRoutes').then((module) => ({ default: module.DemoCockpitRoute })),
);
const AuthRoute = lazy(() =>
  import('@/routes/AuthRoute').then((module) => ({ default: module.AuthRoute })),
);
const TermsPage = lazy(() =>
  import('@/pages/LegalPages').then((module) => ({ default: module.TermsPage })),
);
const PrivacyPage = lazy(() =>
  import('@/pages/LegalPages').then((module) => ({ default: module.PrivacyPage })),
);
const CookiesPage = lazy(() =>
  import('@/pages/LegalPages').then((module) => ({ default: module.CookiesPage })),
);
const LegalNoticePage = lazy(() =>
  import('@/pages/LegalPages').then((module) => ({ default: module.LegalNoticePage })),
);
const WithdrawPage = lazy(() =>
  import('@/pages/WithdrawPage').then((module) => ({ default: module.WithdrawPage })),
);

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

function PageFallback() {
  return <div className="min-h-dvh bg-[#050507]" aria-label="Loading Infricar" />;
}

export function App() {
  return (
    <>
      <ScrollToTop />
      <IntroSplash />
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/demo" element={<DemoCockpitRoute />} />
          <Route path="/auth" element={<AuthRoute />} />
          <Route path="/app" element={<LiveCockpitRoute />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/cookies" element={<CookiesPage />} />
          <Route path="/legal-notice" element={<LegalNoticePage />} />
          <Route path="/withdraw" element={<WithdrawPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
      <CookieNotice />
    </>
  );
}
