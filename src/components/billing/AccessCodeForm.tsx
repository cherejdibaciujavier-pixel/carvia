import { useState, type FormEvent } from 'react';
import { Check, KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';
import { useI18n } from '@/i18n';
import { redeemPromoCode } from '@/lib/promo';
import { useAuth } from '@/lib/store';
import { cn } from '@/lib/utils';

export function AccessCodeForm({ className }: { className?: string }) {
  const { t } = useI18n();
  const { profile, cloud, refreshProfile } = useAuth();
  const { toast } = useToast();
  const [code, setCode] = useState('');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  const lifetime = profile?.subscription_tier === 'premium';

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setMessage(null);
    const result = await redeemPromoCode(code);
    if (result.ok) {
      await refreshProfile();
      setCode('');
      setMessage({ tone: 'ok', text: t.plan.lifetimeActive });
      toast({
        title: t.plan.lifetimeActive,
        description: 'Every Pro surface is unlocked on this account.',
        tone: 'success',
      });
    } else {
      setMessage({ tone: 'error', text: result.message });
    }
    setPending(false);
  };

  if (lifetime) {
    return (
      <p className={cn('flex items-center gap-2 text-[12px] text-porcelain', className)}>
        <Check className="h-3.5 w-3.5 text-telemetry-emerald" />
        {t.plan.lifetimeActive}
      </p>
    );
  }

  return (
    <form className={cn('space-y-2', className)} onSubmit={(event) => void submit(event)}>
      <Label htmlFor="access-code">{t.plan.accessCode}</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id="access-code"
          name="access-code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          placeholder="Founding member code"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          className="sm:flex-1"
        />
        <Button type="submit" variant="secondary" disabled={pending || !cloud}>
          <KeyRound className="h-3.5 w-3.5" />
          {pending ? t.plan.checking : t.actions.redeem}
        </Button>
      </div>
      <p className="text-[11px] leading-relaxed text-[#68707E]">
        {cloud ? t.plan.accessCodeHint : 'Access codes need a signed-in cloud account.'}
      </p>
      {message ? (
        <p
          role="status"
          className={cn(
            'text-[11.5px] leading-relaxed',
            message.tone === 'ok' ? 'text-telemetry-emerald' : 'text-telemetry-amber',
          )}
        >
          {message.text}
        </p>
      ) : null}
    </form>
  );
}
