import Link from 'next/link';

export const metadata = {
  title: 'Privacy Policy · CharmIQ',
  description: 'How CharmIQ collects, uses, and protects your data at charmiqapp.online.',
};

const LAST_UPDATED = 'April 2026';

export default function PrivacyPage() {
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
            Privacy Policy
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
          <Section title="1. Information We Collect">
            <p>We collect the following information when you use CharmIQ:</p>
            <ul className="ml-5 list-disc space-y-1.5">
              <li>
                <span className="text-white">Email address and name</span> when you create an
                account, either by signing up directly or by signing in with Google.
              </li>
              <li>
                <span className="text-white">Screenshots you upload for AI training.</span> These
                are sent to our AI provider so the model can extract conversation context and
                generate suggested replies. The extracted text is stored alongside your character
                profile so you can return to it. The original screenshot files are processed and
                are not retained permanently in our systems.
              </li>
              <li>
                <span className="text-white">Usage data and prompt history</span> — including the
                replies you generate, basic feature events, request counts, and approximate
                timestamps used to keep the Service reliable and to enforce per-plan limits.
              </li>
            </ul>
          </Section>

          <Section title="2. How We Use Your Information">
            <p>We use your information to:</p>
            <ul className="ml-5 list-disc space-y-1.5">
              <li>
                <span className="text-white">Provide the AI coaching service</span>, including
                generating reply suggestions, training character profiles, and saving your
                conversations.
              </li>
              <li>
                <span className="text-white">Manage your subscription</span>, process payments, and
                enforce per-plan limits.
              </li>
              <li>
                <span className="text-white">Improve the service</span> through bug diagnosis,
                performance monitoring, and abuse prevention.
              </li>
              <li>Send essential service notices such as payment receipts and account updates.</li>
            </ul>
            <p>
              We do not sell your personal data, and we do not use the content of your
              conversations to train third-party models for purposes outside delivering CharmIQ to
              you.
            </p>
          </Section>

          <Section title="3. Third Party Services We Use">
            <p>
              CharmIQ relies on a small set of trusted providers. Each receives only the data
              needed to do its job:
            </p>
            <ul className="ml-5 list-disc space-y-1.5">
              <li>
                <span className="text-white">Supabase</span> — authentication and database for your
                account, profiles, and stored conversations.
              </li>
              <li>
                <span className="text-white">OpenRouter and Grok AI</span> — process the
                conversation content you submit to generate reply suggestions.
              </li>
              <li>
                <span className="text-white">Stripe</span> — processes payments and manages
                subscriptions. Stripe stores your payment-method details under its own privacy
                policy; we never see or store your full card number.
              </li>
              <li>
                <span className="text-white">Vercel</span> — hosts the application and serves it to
                your browser.
              </li>
            </ul>
            <p>
              Each provider is bound by its own privacy and security commitments. We do not share
              your data with advertisers.
            </p>
          </Section>

          <Section title="4. Data Storage and Security">
            <p>
              Your data is stored on infrastructure operated by our service providers (primarily
              Supabase and Vercel). We use industry-standard measures to protect it, including
              encrypted connections (HTTPS), encrypted storage at rest, and role-based access to
              our database. No system is perfectly secure, but we work to minimise risk and respond
              quickly if anything goes wrong.
            </p>
          </Section>

          <Section title="5. Your Rights">
            <p>You have the following rights regarding your data:</p>
            <ul className="ml-5 list-disc space-y-1.5">
              <li>
                <span className="text-white">Right to delete your account and data.</span> You can
                delete your account at any time from the Settings page. Deletion removes your
                profile and associated content from our systems, subject to short retention windows
                required by our service providers (for example, billing records kept by Stripe).
              </li>
              <li>
                <span className="text-white">Right to access your data.</span> You can request a
                copy of the personal data we hold about you by contacting us at the email below.
              </li>
            </ul>
            <p>
              Depending on where you live, you may also have additional rights to correct, export,
              or restrict the processing of your personal data.
            </p>
          </Section>

          <Section title="6. Cookies">
            <p>
              CharmIQ uses cookies and similar technologies for essential functions such as keeping
              you signed in and remembering your session. We do not use third-party advertising
              cookies. By continuing to use the Service you consent to the use of cookies for these
              essential purposes.
            </p>
          </Section>

          <Section title="7. Children's Privacy">
            <p>
              CharmIQ is not intended for or directed at children under 16. The Service is for
              users aged <span className="text-white">16 and over</span>. We do not knowingly
              collect data from anyone under 16. If you believe a child under 16 has used the
              Service, contact us and we will delete the relevant account.
            </p>
          </Section>

          <Section title="8. Changes to This Policy">
            <p>
              We may update this Privacy Policy from time to time. When we do, we will revise the
              &ldquo;Last updated&rdquo; date at the top of this page. Material changes will be
              communicated through the Service. Continued use of CharmIQ after changes take effect
              constitutes acceptance of the updated policy.
            </p>
          </Section>

          <Section title="9. Contact Us">
            <p>Questions about this policy or your data? Contact us at:</p>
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
            href="/terms"
            className="underline underline-offset-2 transition-colors hover:text-white"
            style={{ color: '#666666' }}
          >
            Terms of Service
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
