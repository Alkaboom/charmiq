'use client';

import type { AdminAnalyticsPayload } from '@/lib/admin-analytics-types';
import { ADMIN_UI } from '@/lib/admin-analytics-ui';

import { AdminBarChart } from './AdminBarChart';
import { AdminCard } from './AdminCard';
import { AdminDeviceBar } from './AdminDeviceBar';
import { AdminDonutChart } from './AdminDonutChart';
import { AdminFunnel } from './AdminFunnel';
import { AdminKeyNumbersRow } from './AdminKeyNumbersRow';
import { AdminMetricChartPanel } from './AdminMetricChartPanel';
import { AdminStatCard } from './AdminStatCard';

type Props = {
  data: AdminAnalyticsPayload;
};

export function AdminAnalyticsDashboard({ data }: Props) {
  const o = data.overview;

  return (
    <div className="space-y-5" style={{ color: ADMIN_UI.number }}>
      {data.setupWarning ? (
        <div
          className="rounded-[14px] border px-4 py-3 text-sm"
          style={{ borderColor: '#F5D0A0', backgroundColor: '#FFF8ED', color: '#8A5A00' }}
        >
          {data.setupWarning}
        </div>
      ) : null}

      <p className="text-xs" style={{ color: ADMIN_UI.label }}>
        Updated {new Date(data.generatedAt).toLocaleString()}
      </p>

      <AdminKeyNumbersRow
        items={[
          {
            label: 'Onboarding visits',
            value: o.onboardingVisitors7d,
            sub: `${o.onboardingVisitors30d} in 30 days`,
          },
          { label: 'Sign-ups', value: o.signups7d, sub: `${o.signups30d} in 30 days` },
          { label: 'Generations', value: o.generations7d, sub: `${o.generations30d} in 30 days` },
        ]}
      />

      <AdminMetricChartPanel data={data} />

      <AdminCard title="Conversion funnel (30d)" subtitle="Onboarding visit → quiz → account → AI → paid">
        <AdminFunnel steps={data.funnel} />
      </AdminCard>

      <div className="grid gap-5 lg:grid-cols-2">
        <AdminCard title="Where they found us (7d)" subtitle="Instagram, TikTok, YouTube, or Other">
          <AdminDonutChart rows={data.onboarding.source7d} emptyLabel="No source answers yet." />
        </AdminCard>
        <AdminCard title="Device type (7d)" subtitle="From onboarding visits">
          <AdminDeviceBar rows={data.onboarding.device7d} />
        </AdminCard>
      </div>

      <AdminCard
        title="Onboarding quiz answers (7d)"
        subtitle="Options users pick when they tap Continue"
      >
        <div className="grid gap-5 lg:grid-cols-2">
          {data.onboarding.questions7d.length === 0 ? (
            <p className="text-xs lg:col-span-2" style={{ color: ADMIN_UI.label }}>
              No quiz answers tracked yet.
            </p>
          ) : (
            data.onboarding.questions7d.map((q) => (
              <div
                key={q.id}
                className="rounded-[12px] border p-4"
                style={{ borderColor: ADMIN_UI.border }}
              >
                <h3 className="text-xs font-semibold" style={{ color: ADMIN_UI.number }}>
                  {q.title}
                </h3>
                <div className="mt-3">
                  <AdminBarChart rows={q.options.map((opt) => ({ label: opt.label, count: opt.count }))} />
                </div>
              </div>
            ))
          )}
        </div>
      </AdminCard>

      <div className="grid gap-5 lg:grid-cols-2">
        <AdminCard title="Age range (7d)" subtitle="Marketing targeting">
          <AdminBarChart rows={data.onboarding.age7d} emptyLabel="No age answers yet." />
        </AdminCard>
        <AdminCard title="Quiz results (30d)">
          <ul className="space-y-2">
            {data.quizResults.length === 0 ? (
              <li className="text-xs" style={{ color: ADMIN_UI.label }}>
                No completed quizzes yet.
              </li>
            ) : (
              data.quizResults.map((q) => (
                <li key={q.result} className="flex justify-between text-xs">
                  <span style={{ color: ADMIN_UI.number }}>{q.result}</span>
                  <span
                    className="font-semibold tabular-nums"
                    style={{ color: q.count === 0 ? ADMIN_UI.numberMuted : ADMIN_UI.label }}
                  >
                    {q.count}
                  </span>
                </li>
              ))
            )}
          </ul>
        </AdminCard>
      </div>

      <AdminCard title="Age × source cross-tab (7d)" subtitle="Completed quizzes only">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b text-[10px] uppercase tracking-wider" style={{ borderColor: ADMIN_UI.border, color: ADMIN_UI.label }}>
                <th className="pb-2 pr-4 font-medium">Age</th>
                <th className="pb-2 pr-4 font-medium">Source</th>
                <th className="pb-2 text-right font-medium">Count</th>
              </tr>
            </thead>
            <tbody>
              {data.onboarding.crossTab7d.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-4" style={{ color: ADMIN_UI.label }}>
                    No completed quizzes with age + source yet.
                  </td>
                </tr>
              ) : (
                data.onboarding.crossTab7d.slice(0, 20).map((row) => (
                  <tr key={`${row.age}-${row.source}`} className="border-b" style={{ borderColor: ADMIN_UI.border }}>
                    <td className="py-2.5 pr-4">{row.age}</td>
                    <td className="py-2.5 pr-4">{row.source}</td>
                    <td className="py-2.5 text-right font-semibold tabular-nums">{row.count}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </AdminCard>

      <AdminCard title="AI by feature (7d)">
        <AdminBarChart
          rows={data.featureUsage7d.map((f) => ({ label: f.label, count: f.count }))}
          emptyLabel="No tracked generations yet."
        />
      </AdminCard>

      <AdminCard title="Snapshot" subtitle="Business totals">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <AdminStatCard label="Paid subscribers" value={o.paidSubscribers} />
          <AdminStatCard label="On trial" value={o.trialUsers} />
          <AdminStatCard label="Est. MRR" value={`$${o.estimatedMrrUsd}`} sub="Active Stripe subs" />
          <AdminStatCard label="Paid at cap (7d)" value={o.paidAtCreditCap} sub="Out of credits" />
        </div>
      </AdminCard>

      <AdminCard title="Product depth">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <AdminStatCard label="Characters" value={data.productDepth.totalCharacters} />
          <AdminStatCard label="Trained" value={data.productDepth.trainedCharacters} />
          <AdminStatCard label="Deep Read sessions" value={data.productDepth.deepReadSessions} />
          <AdminStatCard label="Users w/ character" value={data.productDepth.usersWithCharacter} />
          <AdminStatCard label="Users w/ Deep Read" value={data.productDepth.usersWithDeepRead} />
        </div>
      </AdminCard>

      <div className="grid gap-5 lg:grid-cols-2">
        <AdminCard title="Onboarding CTAs (7d)">
          <ul className="space-y-2 text-xs">
            {data.marketing.onboardingCta7d.length === 0 ? (
              <li style={{ color: ADMIN_UI.label }}>No CTA clicks yet.</li>
            ) : (
              data.marketing.onboardingCta7d.map((c) => (
                <li key={c.label} className="flex justify-between gap-2">
                  <span className="capitalize">{c.label}</span>
                  <span className="font-semibold tabular-nums" style={{ color: ADMIN_UI.label }}>
                    {c.count}
                  </span>
                </li>
              ))
            )}
          </ul>
        </AdminCard>
        <AdminCard title="Traffic sources (7d)" subtitle="Same data as donut above">
          <AdminBarChart rows={data.marketing.attribution7d} emptyLabel="No source answers yet." />
        </AdminCard>
      </div>

      <AdminCard title="Top users by generations (7d)">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b text-[10px] uppercase tracking-wider" style={{ borderColor: ADMIN_UI.border, color: ADMIN_UI.label }}>
                <th className="pb-2 pr-4 font-medium">Email</th>
                <th className="pb-2 pr-4 font-medium">Plan</th>
                <th className="pb-2 text-right font-medium">Gens</th>
              </tr>
            </thead>
            <tbody>
              {data.topUsers7d.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-4" style={{ color: ADMIN_UI.label }}>
                    No usage in the 7 days.
                  </td>
                </tr>
              ) : (
                data.topUsers7d.map((u) => (
                  <tr key={u.id} className="border-b" style={{ borderColor: ADMIN_UI.border }}>
                    <td className="py-2.5 pr-4 font-medium">{u.email}</td>
                    <td className="py-2.5 pr-4 capitalize" style={{ color: ADMIN_UI.label }}>
                      {u.plan}
                    </td>
                    <td className="py-2.5 text-right font-bold tabular-nums">{u.generations7d}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </AdminCard>
    </div>
  );
}
