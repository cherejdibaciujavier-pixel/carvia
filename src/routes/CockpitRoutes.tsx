import { lazy, Suspense } from 'react';
import { Navigate } from 'react-router-dom';
import { UpgradeProvider } from '@/components/billing/UpgradeModal';
import { ToastProvider } from '@/components/ui/toast';
import { CockpitSkeleton } from '@/components/system/CockpitSkeleton';
import { AuthProvider, GarageProvider, useAuth } from '@/lib/store';

const CockpitPage = lazy(() =>
  import('@/pages/CockpitPage').then((module) => ({ default: module.CockpitPage })),
);

function RouteFallback() {
  return (
    <div className="app-canvas min-h-dvh">
      <main className="mx-auto w-full max-w-5xl px-5 pt-[calc(8rem+env(safe-area-inset-top))] md:px-8 md:pt-[calc(7rem+env(safe-area-inset-top))]">
        <CockpitSkeleton />
      </main>
    </div>
  );
}

function LiveCockpit() {
  const { user, loading } = useAuth();
  if (loading) return <RouteFallback />;
  if (!user) return <Navigate to="/auth" replace />;
  return (
    <GarageProvider mode="live">
      <UpgradeProvider>
        <CockpitPage />
      </UpgradeProvider>
    </GarageProvider>
  );
}

export function LiveCockpitRoute() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Suspense fallback={<RouteFallback />}>
          <LiveCockpit />
        </Suspense>
      </ToastProvider>
    </AuthProvider>
  );
}

export function DemoCockpitRoute() {
  return (
    <AuthProvider>
      <ToastProvider>
        <GarageProvider mode="demo">
          <UpgradeProvider>
            <Suspense fallback={<RouteFallback />}>
              <CockpitPage />
            </Suspense>
          </UpgradeProvider>
        </GarageProvider>
      </ToastProvider>
    </AuthProvider>
  );
}
