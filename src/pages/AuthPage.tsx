import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Loader2, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Logo } from '@/components/brand/Logo';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { SegmentedTabs } from '@/components/ui/tabs';
import { useToast } from '@/components/ui/toast';
import { useAuth } from '@/lib/store';
import { cn } from '@/lib/utils';

type AuthMode = 'signin' | 'signup';

export function AuthPage() {
  const { user, loading, signIn, signUp, localAuth } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState<AuthMode>(
    searchParams.get('mode') === 'signup' ? 'signup' : 'signin',
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (!loading && user) return <Navigate to="/app" replace />;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setPending(true);
    const result =
      mode === 'signin'
        ? await signIn(email, password)
        : await signUp(email, password, acceptedTerms);
    setPending(false);

    if (result.error) {
      setError(result.error);
      return;
    }
    if (result.message) {
      setMessage(result.message);
      toast({ title: 'Check your inbox', description: result.message, tone: 'success' });
      return;
    }
    toast({
      title: mode === 'signin' ? 'Welcome back' : 'Account created',
      description:
        mode === 'signin'
          ? 'Your cockpit is ready.'
          : 'Your garage starts empty. Add your first vehicle.',
      tone: 'success',
    });
    navigate('/app');
  };

  return (
    <div className="relative min-h-dvh overflow-hidden">
      <div className="absolute inset-0">
        <img
          src="/media/higgsfield/hero-showroom-poster.jpg"
          alt=""
          className="h-full w-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-obsidian/70 via-obsidian/85 to-obsidian" />
        <div className="absolute inset-0 video-vignette" />
      </div>

      <div className="relative mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-[calc(1.5rem+env(safe-area-inset-top))] sm:px-6">
        <header className="flex items-center justify-between">
          <Link to="/" className="focus-ring rounded-xl">
            <Logo />
          </Link>
          <Link
            to="/demo"
            className="focus-ring rounded-full text-[11.5px] text-silver transition-colors hover:text-porcelain"
          >
            Explore the demo →
          </Link>
        </header>

        <div className="flex flex-1 items-center justify-center py-10">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-md overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0F1116] p-6 sm:p-8"
          >
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#68707E]" />
              <div>
                <p className="text-[12px] text-[#949BA8]">Secure cockpit access</p>
                <p className="text-[11.5px] text-[#68707E]">Private by default</p>
              </div>
            </div>

            <h1 className="mt-5 font-display text-2xl font-medium leading-[1.04] tracking-[-0.03em] text-porcelain">
              {mode === 'signin' ? 'Welcome back.' : 'Create your cockpit.'}
            </h1>
            <p className="mt-1.5 text-[12px] leading-relaxed text-silver">
              {mode === 'signin'
                ? 'Sign in to your garage, service history and cinematic car reveal.'
                : 'A free account starts with an empty garage. Reference catalogs stay available.'}
            </p>

            <div className="mt-5">
              <SegmentedTabs
                items={[
                  { id: 'signin' as AuthMode, label: 'Sign in' },
                  { id: 'signup' as AuthMode, label: 'Create account' },
                ]}
                value={mode}
                onChange={(next) => {
                  setMode(next);
                  setError(null);
                  setMessage(null);
                }}
                layoutId="auth-mode"
              />
            </div>

            <form onSubmit={submit} className="mt-5 space-y-3.5">
              <div>
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    placeholder="you@example.com"
                    className="pl-11"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <Input
                    id="password"
                    type="password"
                    autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                    required
                    placeholder={mode === 'signin' ? '••••••••' : 'At least 8 characters'}
                    className="pl-11"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                </div>
              </div>

              {mode === 'signup' ? (
                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-white/[0.07] bg-black/25 p-3">
                  <span
                    className={cn(
                      'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors',
                      acceptedTerms
                        ? 'border-[#ECEEF2] bg-[#ECEEF2] text-obsidian'
                        : 'border-white/20 bg-transparent',
                    )}
                  >
                    {acceptedTerms ? <Check className="h-3 w-3" /> : null}
                  </span>
                  <input
                    type="checkbox"
                    className="sr-only"
                    required
                    checked={acceptedTerms}
                    onChange={(event) => setAcceptedTerms(event.target.checked)}
                  />
                  <span className="text-[11.5px] leading-relaxed text-slate-400">
                    I accept the{' '}
                    <Link to="/terms" className="text-[#ECEEF2] hover:underline" target="_blank">
                      Terms of Service
                    </Link>{' '}
                    and{' '}
                    <Link to="/privacy" className="text-[#ECEEF2] hover:underline" target="_blank">
                      Privacy Policy
                    </Link>
                    , including processing of vehicle telemetry to run the cockpit.
                  </span>
                </label>
              ) : null}

              {error ? (
                <p className="rounded-xl border border-telemetry-crimson/25 bg-telemetry-crimson/10 px-3 py-2 text-[11.5px] text-telemetry-crimson">
                  {error}
                </p>
              ) : null}
              {message ? (
                <p className="rounded-xl border border-telemetry-emerald/25 bg-telemetry-emerald/10 px-3 py-2 text-[11.5px] text-telemetry-emerald">
                  {message}
                </p>
              ) : null}

              <Button type="submit" size="lg" className="w-full" disabled={pending}>
                {pending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    {mode === 'signin' ? 'Enter cockpit' : 'Create free account'}
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </form>

            {localAuth ? (
              <p className="mt-4 rounded-xl border border-telemetry-amber/20 bg-telemetry-amber/[0.06] px-3 py-2 text-[11.5px] leading-relaxed text-telemetry-amber/90">
                Supabase is not configured in this build. Accounts are stored locally on this device
                so every flow can be exercised; add the Supabase keys for real auth, sync and RLS.
              </p>
            ) : null}

            <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-4">
              <Link
                to="/"
                className="flex items-center gap-1.5 text-[11.5px] text-slate-500 transition-colors hover:text-porcelain"
              >
                <ArrowLeft className="h-3 w-3" />
                Back to showroom
              </Link>
              <Link
                to="/cookies"
                className="text-[11.5px] text-slate-500 transition-colors hover:text-porcelain"
              >
                Cookie settings
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
