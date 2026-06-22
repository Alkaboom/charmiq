'use client';

import type { AdminAnalyticsPayload } from '@/lib/admin-analytics-types';

import { AdminBarChart } from './AdminBarChart';
import { AdminMetricChartPanel } from './AdminMetricChartPanel';
import { AdminStatCard } from './AdminStatCard';

type Props = {
  data: AdminAnalyticsPayload;
};

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="font-display text-sm font-semibold tracking-tight text-foreground">{children}</h2>
  );
}

export function AdminAnalyticsDashboard({ data }: Props) {
  const o = data.overview;

  return (
    <div className="space-y-8">
      {data.setupWarning ? (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 font-sans text-sm text-amber-200">
          {data.setupWarning}
        </div>
      ) : null}
      <p className="font-sans text-xs text-subtext">
        Updated {new Date(data.generatedAt).toLocaleString()} · Click a metric, then 7 or 30 days to explore trends
      </p>

      <AdminMetricChartPanel data={data} />

      <section>
        <SectionTitle>Onboarding quiz answers (7d)</SectionTitle>
        <p className="mt-1 font-sans text-xs text-subtext">
          Which options users pick on each question — logged when they tap Continue.
        </p>
        <div className="mt-4 grid gap-6 lg:grid-cols-2">
          {data.onboarding.questions7d.length === 0 ? (
            <p className="font-sans text-xs text-subtext lg:col-span-2">No quiz answers tracked yet.</p>
          ) : (
            data.onboarding.questions7d.map((q) => (
              <div key={q.id} className="rounded-2xl border border-white/[0.06] bg-card p-4 sm:p-5">
                <h3 className="font-sans text-xs font-semibold text-foreground">{q.title}</h3>
                <div className="mt-3">
                  <AdminBarChart
                    rows={q.options.map((o) => ({ label: o.label, count: o.count }))}
                    color={q.id === 'q4' ? '#f59e0b' : q.id === 'q5' ? '#34d399' : '#7C3AED'}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-white/[0.06] bg-card p-4 sm:p-5">
          <SectionTitle>Age range (7d)</SectionTitle>
          <p className="mt-1 font-sans text-xs text-subtext">Most important for marketing targeting</p>
          <div className="mt-4">
            <AdminBarChart rows={data.onboarding.age7d} color="#f59e0b" emptyLabel="No age answers yet." />
          </div>
        </section>
        <section className="rounded-2xl border border-white/[0.06] bg-card p-4 sm:p-5">
          <SectionTitle>Where they found us (7d)</SectionTitle>
          <p className="mt-1 font-sans text-xs text-subtext">Instagram, TikTok, YouTube, or Other</p>
          <div className="mt-4">
            <AdminBarChart rows={data.onboarding.source7d} color="#34d399" emptyLabel="No source answers yet." />
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-white/[0.06] bg-card p-4 sm:p-5">
        <SectionTitle>Age × source cross-tab (7d)</SectionTitle>
        <p className="mt-1 font-sans text-xs text-subtext">
          Completed quizzes only — see which channel brings which age group.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left font-sans text-xs">
            <thead>
              <tr className="border-b border-white/[0.06] text-[10px] uppercase tracking-wider text-subtext">
                <th className="pb-2 pr-4 font-medium">Age</th>
                <th className="pb-2 pr-4 font-medium">Source</th>
                <th className="pb-2 text-right font-medium">Count</th>
              </tr>
            </thead>
            <tbody>
              {data.onboarding.crossTab7d.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-4 text-subtext">
                    No completed quizzes with age + source yet.
                  </td>
                </tr>
              ) : (
                data.onboarding.crossTab7d.slice(0, 20).map((row) => (
                  <tr key={`${row.age}-${row.source}`} className="border-b border-white/[0.04]">
                    <td className="py-2 pr-4 text-foreground">{row.age}</td>
                    <td className="py-2 pr-4 text-foreground">{row.source}</td>
                    <td className="py-2 text-right tabular-nums text-subtext">{row.count}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl border border-white/[0.06] bg-card p-4 sm:p-5">
        <SectionTitle>Device type (7d)</SectionTitle>
        <p className="mt-1 font-sans text-xs text-subtext">From onboarding visits — mobile vs desktop vs tablet</p>
        <div className="mt-4 max-w-md">
          <AdminBarChart rows={data.onboarding.device7d} color="#818cf8" emptyLabel="No device data yet." />
        </div>
      </section>

      <section>
        <SectionTitle>Snapshot</SectionTitle>
        <p className="mt-1 font-sans text-xs text-subtext">
          Business totals (not daily charts). Use the metric pills above for trends.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          <AdminStatCard label="Paid subscribers" value={o.paidSubscribers} accent="text-emerald-400" />
          <AdminStatCard label="On trial" value={o.trialUsers} accent="text-amber-300" />
          <AdminStatCard label="Est. MRR" value={`$${o.estimatedMrrUsd}`} sub="Active Stripe subs" />
          <AdminStatCard label="Paid at cap (7d)" value={o.paidAtCreditCap} sub="Out of credits" accent="text-amber-300" />
        </div>
      </section>

      <section className="rounded-2xl border border-white/[0.06] bg-card p-4 sm:p-5">
        <SectionTitle>Conversion funnel (30d)</SectionTitle>
        <p className="mt-1 font-sans text-xs text-subtext">From onboarding visit → quiz → account → AI → paid</p>
        <ul className="mt-4 space-y-3">
          {data.funnel.map((step, i) => (
            <li key={step.id}>
              <div className="flex items-center justify-between gap-2 font-sans text-xs">
                <span className="text-foreground">{step.label}</span>
                <span className="tabular-nums text-subtext">
                  {step.count}
                  {i > 0 ? ` · ${step.pct}% of prev` : ''}
                </span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/5">
                <div
                  className="h-full rounded-full bg-violet transition-all"
                  style={{
                    width: `${Math.max(2, Math.round((step.count / (data.funnel[0]?.count || 1)) * 100))}%`,
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-white/[0.06] bg-card p-4 sm:p-5">
          <SectionTitle>AI by feature (7d)</SectionTitle>
          <ul className="mt-4 space-y-2">
            {data.featureUsage7d.length === 0 ? (
              <li className="font-sans text-xs text-subtext">No tracked generations yet.</li>
            ) : (
              data.featureUsage7d.map((f) => {
                const max = data.featureUsage7d[0]?.count ?? 1;
                return (
                  <li key={f.feature}>
                    <div className="flex justify-between font-sans text-xs">
                      <span className="text-foreground">{f.label}</span>
                      <span className="tabular-nums text-subtext">{f.count}</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/5">
                      <div
                        className="h-full rounded-full bg-accent/80"
                        style={{ width: `${Math.round((f.count / max) * 100)}%` }}
                      />
                    </div>
                  </li>
                );
              })
            )}
          </ul>
        </section>

        <section className="rounded-2xl border border-white/[0.06] bg-card p-4 sm:p-5">
          <SectionTitle>Quiz results (30d)</SectionTitle>
          <ul className="mt-4 space-y-2">
            {data.quizResults.length === 0 ? (
              <li className="font-sans text-xs text-subtext">No completed quizzes yet.</li>
            ) : (
              data.quizResults.map((q) => (
                <li key={q.result} className="flex justify-between font-sans text-xs">
                  <span className="text-foreground">{q.result}</span>
                  <span className="tabular-nums text-subtext">{q.count}</span>
                </li>
              ))
            )}
          </ul>
        </section>
      </div>

      <section className="rounded-2xl border border-white/[0.06] bg-card p-4 sm:p-5">
        <SectionTitle>Product depth</SectionTitle>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <AdminStatCard label="Characters" value={data.productDepth.totalCharacters} />
          <AdminStatCard label="Trained" value={data.productDepth.trainedCharacters} />
          <AdminStatCard label="Deep Read sessions" value={data.productDepth.deepReadSessions} />
          <AdminStatCard label="Users w/ character" value={data.productDepth.usersWithCharacter} />
          <AdminStatCard label="Users w/ Deep Read" value={data.productDepth.usersWithDeepRead} />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-white/[0.06] bg-card p-4 sm:p-5">
          <SectionTitle>Where they found us (7d)</SectionTitle>
          <ul className="mt-4 space-y-2 font-sans text-xs">
            {data.marketing.attribution7d.length === 0 ? (
              <li className="text-subtext">No source answers yet — quiz Q5 will populate this.</li>
            ) : (
              data.marketing.attribution7d.map((a) => (
                <li key={a.label} className="flex justify-between gap-2">
                  <span className="text-foreground">{a.label}</span>
                  <span className="tabular-nums text-subtext">{a.count}</span>
                </li>
              ))
            )}
          </ul>
        </section>
        <section className="rounded-2xl border border-white/[0.06] bg-card p-4 sm:p-5">
          <SectionTitle>Onboarding CTAs (7d)</SectionTitle>
          <ul className="mt-4 space-y-2 font-sans text-xs">
            {data.marketing.onboardingCta7d.length === 0 ? (
              <li className="text-subtext">No CTA clicks yet.</li>
            ) : (
              data.marketing.onboardingCta7d.map((c) => (
                <li key={c.label} className="flex justify-between gap-2">
                  <span className="capitalize text-foreground">{c.label}</span>
                  <span className="tabular-nums text-subtext">{c.count}</span>
                </li>
              ))
            )}
          </ul>
        </section>
      </div>

      <section className="rounded-2xl border border-white/[0.06] bg-card p-4 sm:p-5">
        <SectionTitle>Top users by generations (7d)</SectionTitle>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left font-sans text-xs">
            <thead>
              <tr className="border-b border-white/[0.06] text-[10px] uppercase tracking-wider text-subtext">
                <th className="pb-2 pr-4 font-medium">Email</th>
                <th className="pb-2 pr-4 font-medium">Plan</th>
                <th className="pb-2 text-right font-medium">Gens</th>
              </tr>
            </thead>
            <tbody>
              {data.topUsers7d.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-4 text-subtext">
                    No usage in the last 7 days.
                  </td>
                </tr>
              ) : (
                data.topUsers7d.map((u) => (
                  <tr key={u.id} className="border-b border-white/[0.04]">
                    <td className="py-2 pr-4 text-foreground">{u.email}</td>
                    <td className="py-2 pr-4 capitalize text-subtext">{u.plan}</td>
                    <td className="py-2 text-right tabular-nums text-foreground">{u.generations7d}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
