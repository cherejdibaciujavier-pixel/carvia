import { lazy, Suspense } from 'react';
import { ToastProvider } from '@/components/ui/toast';
import { AuthProvider } from '@/lib/store';

const AuthPage = lazy(() =>
  import('@/pages/AuthPage').then((module) => ({ default: module.AuthPage })),
);

export function AuthRoute() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Suspense fallback={<div className="min-h-dvh bg-[#050507]" aria-label="Loading Infricar" />}>
          <AuthPage />
        </Suspense>
      </ToastProvider>
    </AuthProvider>
  );
}
