'use client';

import Link from 'next/link';
import { useState } from 'react';

type FAQItem = {
  q: string;
  a: string;
};

const faqItems: FAQItem[] = [
  {
    q: 'How do I get better replies?',
    a: 'Train your character profile with more screenshots. The more context CharmIQ has the better the replies. Go to a profile and tap Retrain to add more screenshots.',
  },
  {
    q: 'Why are my replies not generating?',
    a: 'Make sure you have prompts remaining in your plan. Check your usage in Settings. If you are on a trial you have 20 prompts.',
  },
  {
    q: 'How do I cancel my subscription?',
    a: 'Go to Settings → Subscription → tap Manage Plan. On the upgrade page tap Cancel anytime at the bottom.',
  },
  {
    q: 'What is the difference between avatars?',
    a: 'Charmer is witty and playful. Romantic is deep and warm. Smooth is composed and slow burn. Freak is bold and direct.',
  },
  {
    q: 'Is my data private?',
    a: 'Yes. Screenshots are processed by AI to extract context and not stored permanently. We never sell your data.',
  },
  {
    q: 'How do I delete my account?',
    a: 'Email charmiq@googlegroups.com with subject "Delete Account" and we will remove all your data within 2 working days.',
  },
];

function AccordionItem({ item, expanded, onToggle }: { item: FAQItem; expanded: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="w-full rounded-xl border border-white/10 bg-card px-4 py-3 text-left transition hover:border-white/20"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-white">{item.q}</p>
        <svg
          className={`h-4 w-4 shrink-0 text-subtext transition-transform ${expanded ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 14l-7 7m0 0l-7-7m7 7V3" />
        </svg>
      </div>
      {expanded && (
        <p className="mt-3 text-xs text-subtext leading-relaxed">{item.a}</p>
      )}
    </button>
  );
}

export default function HelpPage() {
  const [expanded, setExpanded] = useState<number | null>(null);

  return (
    <div className="min-h-screen bg-background px-4 pb-24 pt-8">
      <div className="mx-auto max-w-xl">
        <Link href="/settings" className="mb-1 block text-xs text-subtext/60 transition hover:text-subtext">
          ← Back
        </Link>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-white">Help & Support</h1>

        {/* FAQ Section */}
        <div className="mt-8">
          <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-subtext">Common Questions</h2>
          <div className="space-y-2">
            {faqItems.map((item, idx) => (
              <AccordionItem
                key={idx}
                item={item}
                expanded={expanded === idx}
                onToggle={() => setExpanded(expanded === idx ? null : idx)}
              />
            ))}
          </div>
        </div>

        {/* Still need help */}
        <div className="mt-8 rounded-xl border-l-2 border-violet bg-card px-4 py-4">
          <h3 className="text-sm font-semibold text-white">Still need help?</h3>
          <p className="mt-1 text-xs text-subtext">Our support team is here for you.</p>
          <a
            href="mailto:charmiq@googlegroups.com?subject=Support%20Request"
            className="mt-3 inline-block rounded-xl border border-white/20 px-4 py-2 text-sm text-white transition hover:bg-white/5"
          >
            Email Support
          </a>
        </div>
      </div>
    </div>
  );
}
