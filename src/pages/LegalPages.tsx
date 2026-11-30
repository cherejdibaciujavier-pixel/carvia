import type { ReactNode } from 'react';
import { ArrowLeft, Building2, Cookie, FileText, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Logo } from '@/components/brand/Logo';
import { CONSENT_KEY, openCookiePreferences } from '@/lib/consent';
import {
  HOSTING_PROVIDERS,
  LEGAL_UPDATED,
  OPERATOR,
  PROCESSORS,
  STORAGE_ITEMS,
} from '@/lib/legal';

/* -------------------------------------------------------------------------- */
/*                                   Shell                                    */
/* -------------------------------------------------------------------------- */

export function LegalShell({
  title,
  intro,
  icon,
  children,
}: {
  title: string;
  intro: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-[#050507]">
      <header className="mx-auto flex w-full max-w-4xl items-center justify-between px-4 py-6 sm:px-6">
        <Link to="/" className="focus-ring rounded-xl">
          <Logo />
        </Link>
        <Link
          to="/"
          className="focus-ring flex items-center gap-1.5 text-[11.5px] text-silver transition-colors hover:text-porcelain"
        >
          <ArrowLeft className="h-3 w-3" />
          Back to Infricar
        </Link>
      </header>

      <main className="mx-auto w-full max-w-3xl px-4 pb-24 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-telemetry-cyan/20 bg-telemetry-cyan/10">
            {icon}
          </span>
          <div>
            <p className="eyebrow">Legal</p>
            <p className="text-[11.5px] text-slate-500">Last updated {LEGAL_UPDATED}</p>
          </div>
        </div>
        <h1 className="mt-5 font-display text-3xl font-medium leading-[1.04] tracking-[-0.03em] text-porcelain sm:text-4xl">
          {title}
        </h1>
        <p className="mt-3 max-w-2xl text-[13px] leading-relaxed text-silver">{intro}</p>

        <nav
          aria-label="Legal pages"
          className="mt-6 flex flex-wrap gap-x-4 gap-y-2 border-y border-white/[0.06] py-3 text-[11.5px] text-slate-400"
        >
          <Link to="/legal-notice" className="transition-colors hover:text-porcelain">
            Legal notice
          </Link>
          <Link to="/terms" className="transition-colors hover:text-porcelain">
            Terms
          </Link>
          <Link to="/privacy" className="transition-colors hover:text-porcelain">
            Privacy
          </Link>
          <Link to="/cookies" className="transition-colors hover:text-porcelain">
            Cookies
          </Link>
          <Link to="/withdraw" className="font-medium text-porcelain transition-colors hover:text-telemetry-cyan">
            Withdraw from contract here
          </Link>
        </nav>

        <div className="mt-8 space-y-7">{children}</div>

        <footer className="mt-12 border-t border-white/[0.06] pt-6">
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-[11.5px] text-slate-500">
            <Link to="/legal-notice" className="hover:text-porcelain">
              Legal notice
            </Link>
            <Link to="/terms" className="hover:text-porcelain">
              Terms
            </Link>
            <Link to="/privacy" className="hover:text-porcelain">
              Privacy
            </Link>
            <Link to="/cookies" className="hover:text-porcelain">
              Cookies
            </Link>
            <Link to="/withdraw" className="font-medium text-silver hover:text-porcelain">
              Withdraw from contract here
            </Link>
            <button
              type="button"
              onClick={openCookiePreferences}
              className="focus-ring text-left hover:text-porcelain"
            >
              Cookie preferences
            </button>
          </div>
          <p className="mt-4 text-[11.5px] leading-relaxed text-slate-500">
            Operator details marked [REPLACE BEFORE LAUNCH] must be completed before a commercial
            launch. This page describes how Infricar works. It is not a substitute for advice from
            qualified counsel in your jurisdiction.
          </p>
        </footer>
      </main>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="font-display text-base font-medium leading-[1.04] tracking-[-0.03em] text-porcelain">
        {title}
      </h2>
      <div className="mt-2 space-y-2.5 text-[12.5px] leading-relaxed text-slate-400">{children}</div>
    </section>
  );
}

function Placeholder() {
  return (
    <span className="mr-1.5 inline-block rounded bg-amber-300/10 px-1 py-0.5 font-sans text-[10.5px] uppercase tracking-[0.06em] text-amber-200/90">
      [REPLACE BEFORE LAUNCH]
    </span>
  );
}

function OperatorRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 border-b border-white/[0.06] py-2.5 last:border-0 sm:grid-cols-[190px_1fr] sm:gap-4">
      <dt className="text-[11.5px] uppercase tracking-[0.08em] text-slate-500">{label}</dt>
      <dd className="text-[12.5px] text-porcelain">
        <Placeholder />
        {value}
      </dd>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                               Legal Notice                                 */
/* -------------------------------------------------------------------------- */

export function LegalNoticePage() {
  return (
    <LegalShell
      title="Legal Notice"
      icon={<Building2 className="h-4 w-4 text-telemetry-cyan" />}
      intro="Information for users of Infricar under Spanish Law 34/2002 on Information Society Services and Electronic Commerce (LSSI-CE) and the EU e-Commerce Directive."
    >
      <Section title="Operator identification">
        <p>
          Infricar is a software service for vehicle ownership records, reminders and document
          storage. The operator responsible for this website is identified below.
        </p>
        <dl className="mt-3 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-2">
          <OperatorRow label="Legal name" value={OPERATOR.legalName} />
          <OperatorRow label="Trade name" value={OPERATOR.tradeName} />
          <OperatorRow label="Tax ID" value={OPERATOR.taxId} />
          <OperatorRow label="Registered address" value={OPERATOR.address} />
          <OperatorRow label="Contact email" value={OPERATOR.email} />
          <OperatorRow label="Contact phone" value={OPERATOR.phone} />
          <OperatorRow label="Commercial registry" value={OPERATOR.registry} />
          <OperatorRow label="Data protection" value={OPERATOR.dpo} />
        </dl>
      </Section>

      <Section title="Activity">
        <p>
          Infricar provides a web application and progressive web app for recording fuel and
          maintenance history, tracking service dates, storing vehicle documents, producing an
          owner photo garage and generating an informational resale summary. Vehicle valuations,
          consumption figures and service reminders are estimates generated from the data you
          enter. They are not an official appraisal, a mechanical inspection or financial advice.
        </p>
      </Section>

      <Section title="Hosting and infrastructure">
        <p>
          The application is delivered through the following providers. Each provider processes
          only the data needed for its function, under a data processing agreement.
        </p>
        <div className="mt-3 overflow-hidden rounded-2xl border border-white/[0.06]">
          <table className="w-full text-left text-[12px]">
            <thead className="bg-white/[0.03] text-[10.5px] uppercase tracking-[0.08em] text-slate-500">
              <tr>
                <th className="px-4 py-2.5 font-normal">Provider</th>
                <th className="px-4 py-2.5 font-normal">Role</th>
                <th className="hidden px-4 py-2.5 font-normal sm:table-cell">Location</th>
              </tr>
            </thead>
            <tbody>
              {HOSTING_PROVIDERS.map((provider) => (
                <tr key={provider.name} className="border-t border-white/[0.05]">
                  <td className="px-4 py-3 align-top text-porcelain">{provider.name}</td>
                  <td className="px-4 py-3 align-top text-slate-400">
                    {provider.purpose}
                    <span className="mt-1 block text-[11.5px] text-slate-500 sm:hidden">
                      {provider.location}
                    </span>
                  </td>
                  <td className="hidden px-4 py-3 align-top text-slate-500 sm:table-cell">
                    {provider.location}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Intellectual property">
        <p>
          The Infricar name, interface, source code, written content and visual design are protected
          by intellectual property law. Vehicle reference data is used for identification only.
          Manufacturer names and model names remain the property of their owners and are used
          descriptively. You may not copy, resell or redistribute the service or its catalog data
          without written permission.
        </p>
      </Section>

      <Section title="Liability">
        <p>
          Infricar takes reasonable care to keep the service accurate and available, but does not
          guarantee uninterrupted access or that estimates match a market sale, a workshop quote or
          an official roadworthiness result. Nothing in this notice limits rights that consumers
          have under mandatory EU or Spanish law.
        </p>
      </Section>

      <Section title="Applicable law and contact">
        <p>
          This notice is governed by Spanish law. Consumers may also rely on the mandatory rules of
          their country of residence. Questions about this notice can be sent to the contact email
          published above. Privacy requests are handled under the Privacy Policy.
        </p>
      </Section>
    </LegalShell>
  );
}

/* -------------------------------------------------------------------------- */
/*                                  Privacy                                   */
/* -------------------------------------------------------------------------- */

export function PrivacyPage() {
  return (
    <LegalShell
      title="Privacy Policy"
      icon={<ShieldCheck className="h-4 w-4 text-telemetry-cyan" />}
      intro="How Infricar processes personal data under the EU General Data Protection Regulation (GDPR) and Spanish data protection law. Data minimisation is the default: you choose what to add, detection is opt-in, and analytics stay off until you consent."
    >
      <Section title="1. Data controller">
        <p>
          The controller is the operator identified on the{' '}
          <Link to="/legal-notice" className="text-telemetry-cyan hover:underline">
            Legal Notice
          </Link>{' '}
          page, with the contact address published there. Privacy questions and rights requests can
          be sent to that address, or through the self-service controls in Account, Privacy and Data
          Rights.
        </p>
      </Section>

      <Section title="2. Data we process">
        <ul className="list-disc space-y-1.5 pl-4">
          <li>
            <span className="text-porcelain">Account data:</span> email address, authentication
            identifier, accepted terms timestamp, subscription tier, cookie preferences and an
            optional push notification token.
          </li>
          <li>
            <span className="text-porcelain">Vehicle data:</span> make, model, year, engine, body
            style, odometer, purchase price and mileage, paint and framing settings, and applied
            tuning parts.
          </li>
          <li>
            <span className="text-porcelain">Owner photos:</span> the vehicle photograph you upload,
            resized in your browser before it is stored in your private folder.
          </li>
          <li>
            <span className="text-porcelain">Ownership records:</span> fuel entries, maintenance
            entries, trip distances and timestamps, and any notes you write.
          </li>
          <li>
            <span className="text-porcelain">Documents:</span> the file name, type, size, upload
            date and the vehicle it belongs to. Receipt and document text recognition runs locally,
            as explained below.
          </li>
          <li>
            <span className="text-porcelain">Billing data:</span> plan status, billing interval,
            invoice references and the Stripe customer identifier. Infricar never receives or stores
            your full card number.
          </li>
          <li>
            <span className="text-porcelain">Technical data:</span> essential session cookies,
            security logs and the consent choice you make in the cookie notice.
          </li>
        </ul>
      </Section>

      <Section title="3. OCR runs on your device">
        <p className="rounded-xl border border-telemetry-emerald/20 bg-telemetry-emerald/[0.06] px-4 py-3 text-telemetry-emerald/90">
          Receipt and document scanning runs 100% locally in your browser. The image is read on your
          device to extract text. It is not uploaded to Infricar servers and it is not sent to any
          third party for text recognition. Only text you choose to save becomes part of your
          records. If you attach the original file to the document vault, that file is stored in
          your private folder.
        </p>
      </Section>

      <Section title="4. Why we process it and the legal basis">
        <ul className="list-disc space-y-1.5 pl-4">
          <li>
            <span className="text-porcelain">Contract, Article 6(1)(b) GDPR:</span> creating and
            securing your account, storing your garage, delivering reminders, producing your resale
            summary and managing a Pro subscription.
          </li>
          <li>
            <span className="text-porcelain">Legal obligation, Article 6(1)(c) GDPR:</span> keeping
            invoices, tax records and withdrawal declarations for the periods required by Spanish
            commercial and consumer law, and responding to lawful authority requests.
          </li>
          <li>
            <span className="text-porcelain">Consent, Article 6(1)(a) GDPR:</span> optional
            analytics, affiliate attribution, push notifications and precise geolocation for trip
            detection. Each is off by default and can be withdrawn at any time without losing core
            functionality.
          </li>
          <li>
            <span className="text-porcelain">Legitimate interests, Article 6(1)(f) GDPR:</span>
            keeping the service secure, preventing abuse and fixing defects, balanced against your
            rights and freedoms.
          </li>
        </ul>
      </Section>

      <Section title="5. Recipients and sub-processors">
        <p>
          Infricar does not sell personal data. Access is limited to the providers below, each bound
          by a data processing agreement and only for the stated purpose.
        </p>
        <div className="mt-3 overflow-hidden rounded-2xl border border-white/[0.06]">
          <table className="w-full text-left text-[12px]">
            <thead className="bg-white/[0.03] text-[10.5px] uppercase tracking-[0.08em] text-slate-500">
              <tr>
                <th className="px-4 py-2.5 font-normal">Provider</th>
                <th className="px-4 py-2.5 font-normal">Purpose</th>
                <th className="hidden px-4 py-2.5 font-normal sm:table-cell">Location</th>
              </tr>
            </thead>
            <tbody>
              {PROCESSORS.map((provider) => (
                <tr key={provider.name} className="border-t border-white/[0.05]">
                  <td className="px-4 py-3 align-top text-porcelain">{provider.name}</td>
                  <td className="px-4 py-3 align-top text-slate-400">
                    {provider.purpose}
                    <span className="mt-1 block text-[11.5px] text-slate-500 sm:hidden">
                      {provider.location}
                    </span>
                  </td>
                  <td className="hidden px-4 py-3 align-top text-slate-500 sm:table-cell">
                    {provider.location}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3">
          Where a provider processes data outside the European Economic Area, the transfer relies on
          an adequacy decision or the European Commission Standard Contractual Clauses, together
          with supplementary technical measures such as encryption in transit and access controls.
        </p>
      </Section>

      <Section title="6. How long we keep data">
        <ul className="list-disc space-y-1.5 pl-4">
          <li>
            Account, vehicle, photo, fuel, maintenance and trip records: until you delete the record,
            the vehicle or your account.
          </li>
          <li>
            Document metadata and vault files: until you remove the file or delete your account.
          </li>
          <li>
            Invoices, payment records and withdrawal declarations: for the period required by tax and
            consumer law, up to 6 years after the end of the relevant year.
          </li>
          <li>Consent records: up to 6 months after the choice is replaced or withdrawn.</li>
          <li>Security logs: up to 90 days, then deleted or aggregated.</li>
          <li>
            Encrypted backups: up to 30 days after deletion, after which they rotate out of the
            backup set.
          </li>
        </ul>
      </Section>

      <Section title="7. Your GDPR rights">
        <p>You have the right to:</p>
        <ul className="list-disc space-y-1.5 pl-4">
          <li>Access the personal data we hold about you.</li>
          <li>Rectify inaccurate or incomplete data.</li>
          <li>Erasure, subject to legal retention obligations.</li>
          <li>Restriction of processing while a request is reviewed.</li>
          <li>Data portability in a structured, machine-readable format.</li>
          <li>Object to processing based on legitimate interests.</li>
          <li>Withdraw consent at any time for optional processing.</li>
          <li>
            Lodge a complaint with a supervisory authority. In Spain this is the Agencia Española
            de Protección de Datos (AEPD), C/ Jorge Juan 6, 28001 Madrid, www.aepd.es. You may also
            contact the authority in your EU country of residence.
          </li>
        </ul>
        <p>
          We respond within one month, extendable by two further months for complex requests, and
          we will tell you if an extension applies. Exercising your rights is free.
        </p>
      </Section>

      <Section title="8. Self-service controls">
        <p>
          In Account, Privacy and Data Rights you can download a JSON archive of your profile,
          vehicles, fuel logs, maintenance history, trips and document metadata under Article 20. The
          same card lets you delete your account and all associated data under Article 17. You can
          also write to the privacy contact on the Legal Notice page.
        </p>
      </Section>

      <Section title="9. Security">
        <p>
          Supabase Row Level Security restricts every row to its owner. Storage policies isolate
          each account to a folder named with its user identifier. All traffic uses TLS. No
          service-role key is ever shipped to the browser. Passwords are handled by Supabase Auth
          and are never visible to Infricar. If a breach affects your rights, we notify the
          supervisory authority within 72 hours and affected users without undue delay.
        </p>
      </Section>

      <Section title="10. Automated decisions, children and changes">
        <p>
          Infricar does not make automated decisions that produce legal or similarly significant
          effects. Valuations and reminders are informational calculations. The service is intended
          for people aged 18 or over. We may update this policy when the service changes, and the
          date at the top of the page always reflects the current version.
        </p>
      </Section>
    </LegalShell>
  );
}

/* -------------------------------------------------------------------------- */
/*                                   Terms                                    */
/* -------------------------------------------------------------------------- */

export function TermsPage() {
  return (
    <LegalShell
      title="Terms of Service"
      icon={<FileText className="h-4 w-4 text-telemetry-cyan" />}
      intro="These terms govern your use of Infricar and form a contract between you and the operator identified on the Legal Notice page. They include mandatory EU consumer information, subscription rules and the 14-day right of withdrawal."
    >
      <Section title="1. The service">
        <p>
          Infricar records fuel and maintenance history, tracks service dates, stores vehicle
          documents, displays an owner photo garage and generates an informational resale summary.
          Vehicle reference data, market values, consumption figures and service reminders are
          estimates produced from the data you enter. They are not an official mechanical
          inspection, a valuation report or financial advice. Always confirm safety critical work
          with a qualified workshop.
        </p>
      </Section>

      <Section title="2. Accounts">
        <p>
          You must be at least 18 years old, provide accurate registration details and keep your
          credentials secure. Accounts are personal and may not be shared. The Free plan includes one
          vehicle, unlimited text logs and scanning, maintenance tracking, the owner photo garage,
          three cloud vault files and a watermarked resale preview. Pro adds unlimited vehicles and
          vault storage, the print-ready passport, buyer privacy mode, market value and true cost
          analytics, and raw data export.
        </p>
      </Section>

      <Section title="3. Prices, VAT and billing">
        <p>
          Pro costs <span className="text-porcelain">EUR 4.99 per month</span> or{' '}
          <span className="text-porcelain">EUR 39 per year</span>. Both prices are shown with VAT included. The
          applicable VAT rate is determined from your billing country and shown on the invoice
          issued by Stripe. Prices are charged in euros. We may change prices with at least 30 days
          notice before your next renewal; if you do not accept the change, you can cancel before it
          takes effect.
        </p>
        <p>
          Payment is handled by Stripe Payments Europe, Ltd. Infricar never sees or stores your full
          card details. Invoices and receipts are available through the Stripe customer portal.
        </p>
      </Section>

      <Section title="4. Auto-renewal and cancellation">
        <p>
          Pro subscriptions renew automatically at the end of each billing period, monthly or
          yearly, until cancelled. You can cancel at any time with one click in the Stripe customer
          portal, without giving a reason and without a cancellation fee. Cancellation takes effect
          at the end of the period you have already paid for, and Pro features remain available
          until then. We do not renew a subscription that has been cancelled.
        </p>
        <p>
          You can open the portal from the upgrade dialog or from Account. If you cannot access it,
          contact the support address on the Legal Notice page and we will help.
        </p>
      </Section>

      <Section title="5. EU 14-day right of withdrawal">
        <p>
          If you are a consumer in the European Union, you have the right to withdraw from a Pro
          purchase within 14 days of the day the contract is concluded, without giving any reason.
          You can use the two-step declaration at{' '}
          <Link to="/withdraw" className="text-telemetry-cyan hover:underline">
            Withdraw from contract here
          </Link>
          , which does not require an account. You will receive a durable confirmation with a
          timestamp and reference. The two-step flow follows the withdrawal function model
          introduced by Directive (EU) 2023/2673.
        </p>
        <p>
          We refund the amount paid using the same means of payment, without undue delay and no
          later than 14 days after we receive your declaration. If you asked us to begin the service
          immediately, we may deduct a proportionate amount for the part already supplied before you
          withdrew. Where a digital service has been fully performed with your prior express consent
          and your acknowledgment that the right is lost on full performance, the right of
          withdrawal ends at that point.
        </p>
      </Section>

      <Section title="6. Acceptable use">
        <p>
          Do not attempt to access another account, bypass Row Level Security, scrape the catalogs
          at scale, upload malware, or use a vehicle photo you do not own to misrepresent a car for
          sale. Do not use Infricar as a substitute for a statutory roadworthiness test or a
          professional inspection.
        </p>
      </Section>

      <Section title="7. Your content and data">
        <p>
          You keep ownership of your vehicle data, photos, documents and notes. You grant Infricar a
          limited licence to store, resize and display them only to operate the service for you.
          Data is isolated per account through Row Level Security and owner-folder storage policies.
          You can export your data as JSON and delete your account at any time in Account, Privacy
          and Data Rights.
        </p>
      </Section>

      <Section title="8. Availability and changes">
        <p>
          We work to keep Infricar available, but maintenance, provider incidents or events outside our
          control may interrupt it. We may improve, change or retire features, and we will give
          reasonable notice of changes that materially reduce a paid feature. If a change is not
          acceptable, you may cancel and receive a proportionate refund for the unused period.
        </p>
      </Section>

      <Section title="9. Liability">
        <p>
          To the extent permitted by law, Infricar is not liable for indirect losses, lost profits or
          decisions taken solely on an estimate. Nothing in these terms excludes or limits liability
          for death or personal injury caused by negligence, fraud, or any right that consumers have
          under mandatory EU or Spanish law.
        </p>
      </Section>

      <Section title="10. Complaints and alternative dispute resolution">
        <p>
          Contact us first using the address on the Legal Notice page. We aim to reply within 15
          working days. If we cannot resolve a consumer complaint, you may contact the consumer
          protection authority in your EU country. In Spain this includes the municipal Consumer
          Information Office (OMIC), the regional consumer service and the Junta Arbitral de
          Consumo. You can also contact the European Consumer Centre in your country for cross-border
          help. We are not obliged to participate in an arbitration scheme, but we will consider a
          good-faith alternative dispute resolution request.
        </p>
      </Section>

      <Section title="11. Governing law and contact">
        <p>
          These terms are governed by Spanish law. Consumers keep the protection of the mandatory
          rules of their country of residence and may bring proceedings before the courts of their
          domicile. Questions about these terms can be sent to the contact address on the Legal
          Notice page.
        </p>
      </Section>
    </LegalShell>
  );
}

/* -------------------------------------------------------------------------- */
/*                                  Cookies                                   */
/* -------------------------------------------------------------------------- */

export function CookiesPage() {
  const resetConsent = () => {
    window.localStorage.removeItem(CONSENT_KEY);
    document.cookie = 'carvia_consent=; path=/; max-age=0';
    document.cookie = 'carvia_affiliate=; path=/; max-age=0';
    window.location.reload();
  };

  return (
    <LegalShell
      title="Cookie and Local Storage Policy"
      icon={<Cookie className="h-4 w-4 text-telemetry-cyan" />}
      intro="Infricar uses the smallest set of cookies and local storage needed to run the cockpit. Optional categories stay off until you accept them, and no third-party analytics script is loaded by default."
    >
      <Section title="How this policy works">
        <p>
          Cookies, local storage and IndexedDB all store small pieces of data in your browser. The
          table below lists every entry Infricar can write, why it exists and how long it lasts.
          Strictly necessary entries cannot be switched off because the service would stop working.
          Optional entries are controlled by the consent notice.
        </p>
      </Section>

      <Section title="Storage inventory">
        <div className="mt-3 overflow-hidden rounded-2xl border border-white/[0.06]">
          <table className="w-full text-left text-[12px]">
            <thead className="bg-white/[0.03] text-[10.5px] uppercase tracking-[0.08em] text-slate-500">
              <tr>
                <th className="px-4 py-2.5 font-normal">Name</th>
                <th className="px-4 py-2.5 font-normal">Purpose</th>
                <th className="hidden px-4 py-2.5 font-normal sm:table-cell">Type</th>
                <th className="hidden px-4 py-2.5 font-normal md:table-cell">Duration</th>
              </tr>
            </thead>
            <tbody>
              {STORAGE_ITEMS.map((item) => (
                <tr key={item.name} className="border-t border-white/[0.05]">
                  <td className="px-4 py-3 align-top">
                    <span className="break-all font-sans text-[11px] text-porcelain">{item.name}</span>
                    <span
                      className={
                        item.category === 'Optional'
                          ? 'mt-1 block text-[10.5px] uppercase tracking-[0.06em] text-amber-200/80'
                          : 'mt-1 block text-[10.5px] uppercase tracking-[0.06em] text-slate-500'
                      }
                    >
                      {item.category}
                    </span>
                  </td>
                  <td className="px-4 py-3 align-top text-slate-400">
                    {item.purpose}
                    <span className="mt-1 block text-[11.5px] text-slate-500 sm:hidden">
                      {item.type}. {item.duration}.
                    </span>
                  </td>
                  <td className="hidden px-4 py-3 align-top text-slate-500 sm:table-cell">
                    {item.type}
                  </td>
                  <td className="hidden px-4 py-3 align-top text-slate-500 md:table-cell">
                    {item.duration}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Optional categories">
        <p>
          Analytics and affiliate marketing are off by default. No analytics script, pixel or
          third-party tag is loaded until you choose Accept all. If you accept marketing, a click on
          a tuning part or insurance offer writes a 30-day attribution cookie so the supplier can
          recognise the referral. Accepting is never a condition for using Infricar.
        </p>
      </Section>

      <Section title="Third-party checkout">
        <p>
          When you start a Pro checkout you leave Infricar for Stripe. Stripe may set its own
          strictly necessary fraud-prevention cookies on its checkout domain, under the Stripe
          privacy policy. Infricar does not control those cookies and does not receive card data.
        </p>
      </Section>

      <Section title="Change your choice">
        <p>
          You can reopen the consent notice at any time from the footer link Cookie preferences, or
          reset your choice here. Resetting removes the stored decision and shows the notice again
          on the next page load. Essential storage remains because it is required to keep the
          service working.
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={openCookiePreferences}
            className="focus-ring rounded-full border border-white/15 px-4 py-2 text-[11.5px] text-porcelain transition-colors hover:border-telemetry-cyan/50"
          >
            Cookie preferences
          </button>
          <button
            type="button"
            onClick={resetConsent}
            className="focus-ring rounded-full border border-white/15 px-4 py-2 text-[11.5px] text-porcelain transition-colors hover:border-telemetry-cyan/50"
          >
            Reset cookie choices
          </button>
        </div>
      </Section>
    </LegalShell>
  );
}
