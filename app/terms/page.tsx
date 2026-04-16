import Link from 'next/link';

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-background px-4 py-16">
      <div className="mx-auto max-w-2xl">
        <Link href="/settings" className="text-sm text-subtext hover:text-white">
          ← Settings
        </Link>
        <h1 className="mt-8 text-3xl font-bold text-white">Terms of service</h1>
        <div className="mt-8 space-y-4 text-sm leading-relaxed text-subtext">
          <p>
            By using CharmIQ you agree to use the service lawfully and respectfully. AI-generated suggestions are for
            inspiration only; you are responsible for messages you send.
          </p>
          <p>
            Subscriptions are billed through Stripe according to the plan you select. Cancellations and invoices are
            managed in the Stripe customer portal when available.
          </p>
          <p>We may update these terms; continued use constitutes acceptance of changes.</p>
        </div>
      </div>
    </div>
  );
}
