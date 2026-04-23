/* eslint-disable react/no-unescaped-entities -- static legal copy */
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
      <div className="mx-auto w-full" style={{ maxWidth: 680 }}>
        <Link href="/" className="text-sm transition-colors hover:text-white" style={{ color: '#6B7280' }}>
          ← Back
        </Link>

        <header className="mt-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em]" style={{ color: '#7C3AED' }}>
            Legal
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Privacy Policy
          </h1>
          <p className="mt-2 text-sm" style={{ color: '#6B7280' }}>
            Last updated: {LAST_UPDATED} · CharmIQ ·{' '}
            <a href="https://charmiqapp.online" className="transition-colors hover:text-white" style={{ color: '#6B7280' }}>
              charmiqapp.online
            </a>
          </p>
        </header>

        {/* Intro */}
        <p className="mt-6 text-sm leading-relaxed" style={{ color: '#b8b8b8' }}>
          We built CharmIQ to help you communicate better — not to harvest your data. Here's exactly
          what we collect, why we collect it, and how we keep it safe. No jargon.
        </p>

        {/* Short version card */}
        <div
          className="mt-6 rounded-xl p-5"
          style={{
            background: '#111118',
            borderLeft: '4px solid #7C3AED',
            borderRadius: 12,
          }}
        >
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider" style={{ color: '#7C3AED' }}>
            The short version
          </p>
          <ul className="space-y-2 text-sm" style={{ color: '#b8b8b8' }}>
            {[
              "We don't sell your data",
              "We don't share it with advertisers",
              'Screenshots are processed for AI, not stored permanently',
              'You can delete everything anytime in Settings',
              'Questions? Email charmiq@googlegroups.com',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span style={{ color: '#7C3AED' }}>✓</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Sections */}
        <div className="mt-10 space-y-10">
          <Section title="What we collect">
            <p>When you use CharmIQ, we collect a few things:</p>
            <ul className="ml-5 list-disc space-y-2">
              <li>
                <span className="text-white">Your email and name</span> when you sign up — either
                directly or through Google.
              </li>
              <li>
                <span className="text-white">Screenshots you upload for AI training.</span> These go
                to our AI provider so it can read the conversation context and suggest replies. The
                extracted text is saved with your character profile so you can come back to it later.
                The original screenshot files aren't kept permanently.
              </li>
              <li>
                <span className="text-white">Basic usage data</span> — replies you generate, feature
                events, request counts, and timestamps. We use this to keep the app working reliably
                and enforce your plan limits.
              </li>
            </ul>
          </Section>

          <Section title="How we use it">
            <p>Your information powers CharmIQ and nothing else:</p>
            <ul className="ml-5 list-disc space-y-2">
              <li>
                <span className="text-white">Running the AI coaching service</span> — generating
                reply suggestions, building character profiles, and saving your conversations.
              </li>
              <li>
                <span className="text-white">Managing your subscription</span> — processing
                payments and applying your plan's usage limits.
              </li>
              <li>
                <span className="text-white">Making the app better</span> — fixing bugs, monitoring
                performance, and catching abuse.
              </li>
              <li>Sending you essential notices like payment receipts and account updates.</li>
            </ul>
            <p>
              We don't sell your personal data. We don't use your conversations to train
              third-party models outside of delivering CharmIQ to you.
            </p>
          </Section>

          <Section title="Who else is involved">
            <p>
              We work with a small set of trusted providers. Each one only sees what it needs to do
              its job:
            </p>
            <ul className="ml-5 list-disc space-y-2">
              <li>
                <span className="text-white">Supabase</span> — handles authentication and stores
                your account, profiles, and conversations.
              </li>
              <li>
                <span className="text-white">OpenRouter and Grok AI</span> — process the
                conversation content you submit to generate reply suggestions.
              </li>
              <li>
                <span className="text-white">Stripe</span> — handles payments and subscriptions.
                Stripe stores your card details under its own privacy policy; we never see or store
                your full card number.
              </li>
              <li>
                <span className="text-white">Vercel</span> — hosts the app and serves it to your
                browser.
              </li>
            </ul>
            <p>None of these providers share your data with advertisers.</p>
          </Section>

          <Section title="How we keep it safe">
            <p>
              Your data lives on infrastructure run by Supabase and Vercel. We use encrypted
              connections (HTTPS), encrypted storage at rest, and role-based access to our database.
              No system is perfectly secure, but we take it seriously and would act fast if anything
              ever went wrong.
            </p>
          </Section>

          <Section title="You're in control">
            <p>It's your data. Here's what you can do with it:</p>
            <ul className="ml-5 list-disc space-y-2">
              <li>
                <span className="text-white">Delete your account anytime</span> from the Settings
                page. This removes your profile and content from our systems. Billing records held
                by Stripe may be kept for a short period as required by their policies.
              </li>
              <li>
                <span className="text-white">Request a copy of your data</span> by emailing us at
                the address below.
              </li>
            </ul>
            <p>
              Depending on where you live, you may also have rights to correct, export, or restrict
              how we process your data — just reach out and we'll help.
            </p>
          </Section>

          <Section title="Cookies">
            <p>
              CharmIQ uses cookies for essential things only — like keeping you signed in and
              remembering your session. We don't use advertising cookies or track you across other
              sites. By using the app, you're fine with this.
            </p>
          </Section>

          <Section title="Under 16?">
            <p>
              CharmIQ is for users aged <span className="text-white">16 and over</span>. We don't
              knowingly collect data from anyone under 16. If you think a child under 16 is using
              CharmIQ, email us and we'll remove the account.
            </p>
          </Section>

          <Section title="When this policy changes">
            <p>
              If we update this policy, we'll change the "Last updated" date at the top. For
              anything significant, we'll let you know through the app. Continuing to use CharmIQ
              after a change means you're good with the updated version.
            </p>
          </Section>

          <Section title="Get in touch">
            <p>Got a question about this policy or your data? We're here:</p>
            <ul className="ml-5 list-none space-y-1">
              <li>
                Email:{' '}
                <a
                  href="mailto:charmiq@googlegroups.com"
                  className="underline underline-offset-2 transition-colors hover:text-white"
                  style={{ color: '#7C3AED' }}
                >
                  charmiq@googlegroups.com
                </a>
              </li>
              <li>
                Website:{' '}
                <a
                  href="https://charmiqapp.online"
                  className="underline underline-offset-2 transition-colors hover:text-white"
                  style={{ color: '#7C3AED' }}
                >
                  charmiqapp.online
                </a>
              </li>
            </ul>
          </Section>
        </div>

        <div className="mt-10 flex items-center justify-center gap-4 text-xs">
          <Link href="/terms" className="underline underline-offset-2 transition-colors hover:text-white" style={{ color: '#6B7280' }}>
            Terms of Service
          </Link>
          <span style={{ color: '#333' }}>·</span>
          <Link href="/" className="underline underline-offset-2 transition-colors hover:text-white" style={{ color: '#6B7280' }}>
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
      <h2 className="text-base font-semibold text-white">{title}</h2>
      <div className="mt-3 space-y-3 text-sm leading-relaxed" style={{ color: '#b8b8b8' }}>
        {children}
      </div>
    </section>
  );
}
