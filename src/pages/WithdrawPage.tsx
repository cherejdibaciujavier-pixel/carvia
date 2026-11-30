import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileDown,
  Loader2,
  Printer,
  ShieldCheck,
  Undo2,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import {
  downloadWithdrawalReceipt,
  formatWithdrawalMoment,
  submitWithdrawal,
  type WithdrawalRecord,
} from '@/lib/withdrawal';
import { LegalShell } from '@/pages/LegalPages';

interface FormValues {
  fullName: string;
  email: string;
  orderReference: string;
}

const EMPTY: FormValues = { fullName: '', email: '', orderReference: '' };

type Step = 'form' | 'review' | 'done';

export function WithdrawPage() {
  const [step, setStep] = useState<Step>('form');
  const [values, setValues] = useState<FormValues>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof FormValues, string>>>({});
  const [pending, setPending] = useState(false);
  const [record, setRecord] = useState<WithdrawalRecord | null>(null);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  const update = (key: keyof FormValues, value: string) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const validate = () => {
    const next: Partial<Record<keyof FormValues, string>> = {};
    if (values.fullName.trim().length < 2) next.fullName = 'Enter your full name.';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(values.email.trim()))
      next.email = 'Enter the email used for the subscription.';
    if (!values.orderReference.trim()) next.orderReference = 'Add your order or subscription reference.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const review = (event: FormEvent) => {
    event.preventDefault();
    if (!validate()) return;
    setStorageWarning(null);
    setStep('review');
  };

  const confirm = async () => {
    if (!validate()) {
      setStep('form');
      return;
    }
    setPending(true);
    const result = await submitWithdrawal(values);
    setPending(false);
    setRecord(result.record);
    setStorageWarning(
      result.error
        ? 'Your receipt is saved on this device. The cloud register was unavailable, so keep the downloaded copy and contact the legal address if you need a server-side record.'
        : null,
    );
    setStep('done');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const moment = record ? formatWithdrawalMoment(record.receivedAt) : null;

  return (
    <LegalShell
      title="Withdraw from contract"
      icon={<Undo2 className="h-4 w-4 text-telemetry-cyan" />}
      intro="Use this form to withdraw from a Infricar subscription contract. It takes two steps, needs no account and no reason, and creates a timestamped confirmation you can download. The flow follows the withdrawal function model introduced by Directive (EU) 2023/2673."
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] uppercase tracking-[0.08em]">
        <span className={step === 'form' ? 'text-porcelain' : 'text-slate-500'}>1. Declaration</span>
        <span className="text-slate-700">/</span>
        <span className={step === 'review' ? 'text-porcelain' : 'text-slate-500'}>
          2. Confirmation
        </span>
        <span className="text-slate-700">/</span>
        <span className={step === 'done' ? 'text-telemetry-emerald' : 'text-slate-500'}>
          Receipt
        </span>
      </div>

      {step === 'form' ? (
        <form
          onSubmit={review}
          className="rounded-3xl border border-white/[0.07] bg-white/[0.02] p-5 sm:p-7"
        >
          <p className="text-[12.5px] leading-relaxed text-slate-400">
            Enter the details that identify the contract. You do not need to give a reason. All three
            fields are required so we can match the request and send a durable acknowledgment.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <Label htmlFor="withdraw-name">Full name</Label>
              <Input
                id="withdraw-name"
                autoComplete="name"
                required
                value={values.fullName}
                onChange={(event) => update('fullName', event.target.value)}
                placeholder="Alex Morgan"
                aria-invalid={Boolean(errors.fullName)}
              />
              {errors.fullName ? (
                <p className="mt-1 text-[11.5px] text-telemetry-crimson">{errors.fullName}</p>
              ) : null}
            </div>

            <div>
              <Label htmlFor="withdraw-email">Email address</Label>
              <Input
                id="withdraw-email"
                type="email"
                autoComplete="email"
                required
                value={values.email}
                onChange={(event) => update('email', event.target.value)}
                placeholder="you@example.com"
                aria-invalid={Boolean(errors.email)}
              />
              {errors.email ? (
                <p className="mt-1 text-[11.5px] text-telemetry-crimson">{errors.email}</p>
              ) : null}
              <p className="mt-1 text-[11.5px] text-slate-500">
                We send the acknowledgment here.
              </p>
            </div>

            <div>
              <Label htmlFor="withdraw-reference">Subscription or order reference</Label>
              <Input
                id="withdraw-reference"
                required
                value={values.orderReference}
                onChange={(event) => update('orderReference', event.target.value)}
                placeholder="Invoice number, account email or Stripe reference"
                aria-invalid={Boolean(errors.orderReference)}
              />
              {errors.orderReference ? (
                <p className="mt-1 text-[11.5px] text-telemetry-crimson">
                  {errors.orderReference}
                </p>
              ) : null}
              <p className="mt-1 text-[11.5px] text-slate-500">
                The account email is acceptable if you do not have an invoice at hand.
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-sm text-[11.5px] leading-relaxed text-slate-500">
              No reason is required. Consumer withdrawal rights are described in the{' '}
              <Link to="/terms" className="text-telemetry-cyan hover:underline">
                Terms
              </Link>
              .
            </p>
            <Button type="submit" className="shrink-0">
              Review declaration
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </form>
      ) : null}

      {step === 'review' ? (
        <div className="rounded-3xl border border-white/[0.07] bg-white/[0.02] p-5 sm:p-7">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-telemetry-cyan/20 bg-telemetry-cyan/10">
              <ShieldCheck className="h-4 w-4 text-telemetry-cyan" />
            </span>
            <div>
              <p className="text-[13px] font-medium text-porcelain">Check your declaration</p>
              <p className="mt-1 text-[12px] leading-relaxed text-slate-400">
                This is the statement that will be recorded. Confirm only when the details are
                correct.
              </p>
            </div>
          </div>

          <dl className="mt-5 divide-y divide-white/[0.06] rounded-2xl border border-white/[0.06] px-4">
            {[
              { label: 'Full name', value: values.fullName },
              { label: 'Email address', value: values.email },
              { label: 'Subscription or order reference', value: values.orderReference },
            ].map((row) => (
              <div key={row.label} className="grid gap-1 py-3 sm:grid-cols-[220px_1fr] sm:gap-4">
                <dt className="text-[11.5px] uppercase tracking-[0.08em] text-slate-500">
                  {row.label}
                </dt>
                <dd className="break-words text-[12.5px] text-porcelain">{row.value}</dd>
              </div>
            ))}
          </dl>

          <p className="mt-4 rounded-xl border border-white/[0.06] bg-black/25 px-4 py-3 text-[11.5px] leading-relaxed text-slate-400">
            I withdraw from the Infricar subscription contract identified above, in accordance with
            Article 9 of Directive 2011/83/EU and Article 54 of Spanish Royal Legislative Decree
            1/2007.
          </p>

          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setStep('form')}
              disabled={pending}
            >
              <ArrowLeft className="h-4 w-4" />
              Edit details
            </Button>
            <Button type="button" onClick={() => void confirm()} disabled={pending}>
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Confirm withdrawal
            </Button>
          </div>
        </div>
      ) : null}

      {step === 'done' && record && moment ? (
        <div className="space-y-4">
          <div className="rounded-3xl border border-telemetry-emerald/25 bg-telemetry-emerald/[0.06] p-5 sm:p-7">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-telemetry-emerald" />
              <div>
                <p className="text-[13.5px] font-medium text-porcelain">
                  We have received your withdrawal declaration on {moment.local}.
                </p>
                <p className="mt-1.5 text-[12px] leading-relaxed text-slate-400">
                  A durable confirmation has been created. Keep the reference below for any follow
                  up. An acknowledgment is addressed to {record.email}.
                </p>
              </div>
            </div>

            <dl className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/[0.07] bg-black/25 px-4 py-3">
                <dt className="text-[10.5px] uppercase tracking-[0.08em] text-slate-500">
                  Reference
                </dt>
                <dd className="mt-1 font-num text-[13px] text-porcelain">{record.reference}</dd>
              </div>
              <div className="rounded-2xl border border-white/[0.07] bg-black/25 px-4 py-3">
                <dt className="text-[10.5px] uppercase tracking-[0.08em] text-slate-500">
                  Received (UTC)
                </dt>
                <dd className="mt-1 font-num text-[12.5px] text-porcelain">{moment.utc}</dd>
              </div>
            </dl>

            {storageWarning ? (
              <p className="mt-4 rounded-xl border border-telemetry-amber/25 bg-telemetry-amber/[0.08] px-4 py-3 text-[11.5px] leading-relaxed text-telemetry-amber/90">
                {storageWarning}
              </p>
            ) : (
              <p className="mt-4 text-[11.5px] leading-relaxed text-slate-500">
                Your declaration is stored in the Infricar withdrawal register with the timestamp
                above.
              </p>
            )}

            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <Button type="button" onClick={() => downloadWithdrawalReceipt(record)}>
                <FileDown className="h-4 w-4" />
                Download confirmation receipt (.txt)
              </Button>
              <Button type="button" variant="secondary" onClick={() => window.print()}>
                <Printer className="h-4 w-4" />
                Print or save as PDF
              </Button>
            </div>
          </div>

          <div className="rounded-3xl border border-white/[0.07] bg-white/[0.02] p-5 sm:p-7">
            <p className="text-[12px] leading-relaxed text-slate-400">
              Refunds are issued to the original payment method without undue delay and no later
              than 14 days after this declaration. If you asked for the service to start
              immediately, a proportionate amount for the period already supplied may be deducted.
              Questions can be sent to the contact address on the{' '}
              <Link to="/legal-notice" className="text-telemetry-cyan hover:underline">
                Legal Notice
              </Link>{' '}
              page.
            </p>
            <Link
              to="/"
              className="mt-4 inline-flex items-center gap-1.5 text-[11.5px] text-silver transition-colors hover:text-porcelain"
            >
              <ArrowLeft className="h-3 w-3" />
              Back to Infricar
            </Link>
          </div>
        </div>
      ) : null}
    </LegalShell>
  );
}
