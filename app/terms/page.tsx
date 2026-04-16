import Link from 'next/link';

export const metadata = {
  title: 'Terms of Service · CharmIQ',
  description: 'The terms governing your use of CharmIQ at charmiqapp.online.',
};

const LAST_UPDATED = 'April 2026';

export default function TermsPage() {
  return (
    <div
      className="min-h-screen px-4 pb-20 pt-10"
      style={{ background: '#0A0A0F', color: '#FFFFFF', fontFamily: 'Inter, system-ui, sans-serif' }}
    >
      <div className="mx-auto w-full max-w-2xl">
        <Link
          href="/"
          className="text-sm transition-colors hover:text-white"
          style={{ color: '#888888' }}
        >
          ← Back
        </Link>

        <header className="mt-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em]" style={{ color: '#00FF7F' }}>
            Legal
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Terms of Service
          </h1>
          <p className="mt-2 text-sm" style={{ color: '#888888' }}>
            Last updated: {LAST_UPDATED} · CharmIQ ·{' '}
            <a
              href="https://charmiqapp.online"
              className="transition-colors hover:text-white"
              style={{ color: '#888888' }}
            >
              charmiqapp.online
            </a>
          </p>
        </header>

        <div
          className="mt-8 space-y-8 rounded-2xl border p-6 sm:p-8"
          style={{ background: '#111118', borderColor: 'rgba(255,255,255,0.07)' }}
        >
          <Section title="1. Acceptance of Terms">
            <p>
              These Terms of Service (&ldquo;Terms&rdquo;) govern your access to and use of CharmIQ
              (the &ldquo;Service&rdquo;), available at{' '}
              <span className="text-white">charmiqapp.online</span>. By creating an account or
              using the Service in any way, you agree to be bound by these Terms. If you do not
              agree, do not use CharmIQ.
            </p>
          </Section>

          <Section title="2. Description of Service">
            <p>
              CharmIQ is an AI-powered conversation coaching app that helps users improve their
              texting and communication skills. The Service generates suggested replies based on
              conversation context you provide (such as screenshots and messages). Suggestions are
              produced by third-party AI models and are intended for inspiration and self-improvement
              only. You remain solely responsible for any message you choose to send.
            </p>
          </Section>

          <Section title="3. User Accounts">
            <p>
              You are responsible for maintaining the confidentiality of your account credentials
              and for all activity under your account. You agree to provide accurate information
              when registering and to keep it current. You must notify us promptly of any
              unauthorised use of your account. We may suspend or terminate accounts that violate
              these Terms.
            </p>
          </Section>

          <Section title="4. Subscription and Payments">
            <ul className="ml-5 list-disc space-y-1.5">
              <li>
                <span className="text-white">Free tier:</span> 3 responses per day at no cost.
              </li>
              <li>
                <span className="text-white">Paid plans</span> are available with higher or
                unlimited usage. Pricing and what each plan includes are shown on the subscribe
                page at the time of purchase.
              </li>
              <li>
                <span className="text-white">Payments are processed by Stripe.</span> By
                subscribing you authorise us, via Stripe, to charge the payment method you provide.
              </li>
              <li>
                <span className="text-white">Auto-renewing plans</span> (Weekly Unlimited, Monthly
                Unlimited) renew automatically at the price shown until you cancel. Cancel any time
                from the billing portal; access continues until the end of the paid period.
              </li>
              <li>
                <span className="text-white">No refunds, but easy cancellation.</span> Because the
                Service is digital and delivered immediately, all purchases are final and we do not
                offer refunds, except where required by law. You can cancel any auto-renewing
                subscription at any time from the cancellation section on the subscribe page or via
                the Stripe billing portal — your access continues until the end of the period you
                already paid for, and you will not be billed again.
              </li>
            </ul>
          </Section>

          <Section title="5. Acceptable Use">
            <p>By using CharmIQ you agree that:</p>
            <ul className="ml-5 list-disc space-y-1.5">
              <li>
                You are <span className="text-white">16 years of age or older</span>.
              </li>
              <li>
                You will not use the Service for any <span className="text-white">illegal activity</span>,
                including fraud, stalking, unauthorised data collection, or any conduct that
                violates applicable laws.
              </li>
              <li>
                You will not use the Service to <span className="text-white">harass, threaten, or
                harm</span> any other person, including the people you are messaging.
              </li>
              <li>
                You will not generate or send sexual content involving minors, non-consensual
                content, or content that violates the law.
              </li>
              <li>
                You will not upload screenshots or other content you do not have the right to share.
              </li>
              <li>
                You will not resell, scrape, reverse-engineer, or attempt to gain unauthorised
                access to the Service or its underlying providers.
              </li>
            </ul>
            <p>
              We may suspend or terminate access for any violation, and may report illegal activity
              to the relevant authorities.
            </p>
          </Section>

          <Section title="6. Intellectual Property">
            <p>
              The CharmIQ name, logo, software, design, and content are owned by us and are
              protected by intellectual-property laws. You retain ownership of the conversation
              content you upload. You grant us a limited, worldwide, royalty-free licence to
              process that content solely to provide the Service to you. AI-generated suggestions
              produced for you are yours to use, subject to these Terms and applicable law.
            </p>
          </Section>

          <Section title="7. Disclaimer of Warranties">
            <p>
              The Service is provided <span className="text-white">&ldquo;as is&rdquo;</span> and{' '}
              <span className="text-white">&ldquo;as available&rdquo;</span>, without warranties of
              any kind, whether express or implied. AI-generated suggestions may be inaccurate,
              inappropriate, or out of context. We do not warrant that the Service will be
              uninterrupted, error-free, or produce any specific romantic, social, or other
              outcome.
            </p>
          </Section>

          <Section title="8. Limitation of Liability">
            <p>
              To the fullest extent permitted by law, CharmIQ and its operators shall not be liable
              for any indirect, incidental, special, consequential, or punitive damages, including
              loss of profits, data, or goodwill, arising from your use of the Service. Our total
              aggregate liability for any claim related to the Service is limited to the amount you
              paid us in the three months preceding the claim, or USD $50, whichever is greater.
            </p>
          </Section>

          <Section title="9. Termination">
            <p>
              You may stop using the Service at any time and delete your account from the Settings
              page. We may suspend or terminate your access to the Service immediately, without
              notice, if we believe you have violated these Terms or if required by law. On
              termination, your right to use the Service ends and we may delete your account data
              subject to retention requirements of our service providers.
            </p>
          </Section>

          <Section title="10. Contact Us">
            <p>
              Questions about these Terms? Contact us at:
            </p>
            <ul className="ml-5 list-none space-y-1">
              <li>
                Email:{' '}
                <a
                  href="mailto:charmiq@googlegroups.com"
                  className="underline underline-offset-2 transition-colors hover:text-white"
                  style={{ color: '#00FF7F' }}
                >
                  charmiq@googlegroups.com
                </a>
              </li>
              <li>
                Website:{' '}
                <a
                  href="https://charmiqapp.online"
                  className="underline underline-offset-2 transition-colors hover:text-white"
                  style={{ color: '#00FF7F' }}
                >
                  charmiqapp.online
                </a>
              </li>
            </ul>
          </Section>
        </div>

        <div className="mt-8 flex items-center justify-center gap-4 text-xs">
          <Link
            href="/privacy"
            className="underline underline-offset-2 transition-colors hover:text-white"
            style={{ color: '#666666' }}
          >
            Privacy Policy
          </Link>
          <span style={{ color: '#333333' }}>·</span>
          <Link
            href="/"
            className="underline underline-offset-2 transition-colors hover:text-white"
            style={{ color: '#666666' }}
          >
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-base font-semibold text-white sm:text-lg">{title}</h2>
      <div className="mt-3 space-y-3 text-sm leading-relaxed" style={{ color: '#b8b8b8' }}>
        {children}
      </div>
    </section>
  );
}
