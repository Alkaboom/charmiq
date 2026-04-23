/* eslint-disable react/no-unescaped-entities -- static legal copy */
import Link from 'next/link';

export const metadata = {
  title: 'Terms of Service · CharmIQ',
  description: 'How CharmIQ works — the straightforward version.',
};

const LAST_UPDATED = 'April 2026';

export default function TermsPage() {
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
            Terms of Service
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
          These are the rules for using CharmIQ. We've tried to keep them as straightforward as
          possible — no legal gymnastics. The main things: be 16+, don't misuse the app, and know
          that AI suggestions are just that — suggestions.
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
              'You must be 16+ to use CharmIQ',
              "Don't use it to harass anyone",
              'Paid plans auto-renew — cancel anytime in Settings',
              'AI suggestions are for inspiration — use your judgement',
              'Questions? charmiq@googlegroups.com',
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
          <Section title="1. Using CharmIQ">
            <p>
              By signing up or using CharmIQ — available at{' '}
              <span className="text-white">charmiqapp.online</span> — you're agreeing to these
              terms. If something here doesn't work for you, you shouldn't use the app.
            </p>
          </Section>

          <Section title="2. What CharmIQ is">
            <p>
              CharmIQ is an AI-powered conversation coaching app. It generates suggested replies
              based on conversation context you provide — things like screenshots and messages. The
              suggestions come from third-party AI models and are meant for inspiration and
              self-improvement. You're in control of what you actually send.
            </p>
          </Section>

          <Section title="3. Your account">
            <p>
              Keep your login details safe and don't share them. Make sure your account info is
              accurate, and let us know if you think someone else has gotten into your account. If
              we ever need to close your account — which we'd only do for serious violations — we'll
              aim to let you know. You can also leave anytime from Settings.
            </p>
          </Section>

          <Section title="4. Subscriptions and payments">
            <ul className="ml-5 list-disc space-y-2">
              <li>
                <span className="text-white">Starter tier:</span> 3 responses per day at no cost.
              </li>
              <li>
                <span className="text-white">Paid plans</span> give you higher or unlimited usage.
                Pricing and what's included are shown on the subscribe page when you sign up.
              </li>
              <li>
                <span className="text-white">Payments go through Stripe.</span> By subscribing,
                you're authorising us (via Stripe) to charge the card you provide.
              </li>
              <li>
                <span className="text-white">Auto-renewing plans</span> (Weekly Unlimited, Monthly
                Unlimited) renew automatically at the price shown until you cancel. Cancel anytime
                from the billing portal — your access runs until the end of the period you already
                paid for.
              </li>
              <li>
                <span className="text-white">Cancellations and refunds.</span> Because CharmIQ is a
                digital service that starts working the moment you subscribe, we're not able to
                offer refunds once a billing period has started. That said, cancellation is always
                easy — just go to Settings and your access continues until the end of your current
                period with no further charges.
              </li>
            </ul>
          </Section>

          <Section title="5. What we ask of you">
            <p>By using CharmIQ you agree that:</p>
            <ul className="ml-5 list-disc space-y-2">
              <li>
                You are <span className="text-white">16 years of age or older.</span>
              </li>
              <li>
                You won't use the app for anything <span className="text-white">illegal</span> —
                including fraud, stalking, unauthorised data collection, or anything that breaks
                the law where you live.
              </li>
              <li>
                You won't use CharmIQ to{' '}
                <span className="text-white">harass, threaten, or harm</span> anyone — including
                the people you're messaging.
              </li>
              <li>
                You won't generate or send sexual content involving minors, non-consensual content,
                or anything illegal.
              </li>
              <li>
                You won't upload screenshots or content you don't have the right to share.
              </li>
              <li>
                You won't resell, scrape, reverse-engineer, or try to access parts of the app that
                aren't meant for you.
              </li>
            </ul>
            <p>
              If you cross these lines, we may need to suspend or remove your access. Serious
              illegal activity may be reported to the relevant authorities.
            </p>
          </Section>

          <Section title="6. Intellectual property">
            <p>
              The CharmIQ name, logo, software, and design are ours. The conversation content you
              upload is yours. You give us a limited licence to process that content to run the
              service — nothing more. AI-generated suggestions are yours to use, within these terms
              and the law.
            </p>
          </Section>

          <Section title="7. What we can't promise">
            <p>
              CharmIQ is delivered as-is and as-available. AI suggestions can sometimes be off,
              out of context, or just not quite right — that's the nature of AI. We can't guarantee
              specific results or cover losses outside our control. The app is a tool; the results
              depend on how you use it.
            </p>
          </Section>

          <Section title="8. Our liability">
            <p>
              We can't guarantee specific results or cover losses outside our control — like
              indirect, consequential, or incidental damages. If we're ever liable for something
              related to the service, the most we'd owe is the amount you paid us in the three
              months before the issue, or USD $50, whichever is greater.
            </p>
          </Section>

          <Section title="9. Leaving or being removed">
            <p>
              You can stop using CharmIQ and delete your account anytime from Settings. If we ever
              need to close your account — which we'd only do for serious violations — we'll aim
              to give you notice. On account closure, your access ends and your data may be removed,
              subject to any retention requirements from our service providers.
            </p>
          </Section>

          <Section title="10. Get in touch">
            <p>Got a question about these terms? We're happy to explain anything:</p>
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
          <Link href="/privacy" className="underline underline-offset-2 transition-colors hover:text-white" style={{ color: '#6B7280' }}>
            Privacy Policy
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
