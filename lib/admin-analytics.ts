import 'server-only';

import {
  ONBOARDING_AGE_LABELS,
  ONBOARDING_QUESTION_LABELS,
  ONBOARDING_SOURCE_LABELS,
  type OnboardingCrossTabRow,
  type OnboardingQuestionBreakdown,
} from '@/lib/onboarding-survey';
import { AI_FEATURE_LABELS, type AiFeature } from '@/lib/analytics-events';
import type { AdminAnalyticsPayload, FunnelStep } from '@/lib/admin-analytics-types';
import { createAdminClient } from '@/lib/supabase/admin';

export type { AdminAnalyticsPayload, FunnelStep } from '@/lib/admin-analytics-types';

type EventRow = {
  event_name: string;
  visitor_id: string | null;
  user_id: string | null;
  meta: Record<string, unknown> | null;
  created_at: string;
};

function localDate(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function daysAgo(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(0, 0, 0, 0);
  return d;
}

function distinctActors(rows: EventRow[]): number {
  const keys = new Set<string>();
  for (const r of rows) {
    if (r.user_id) keys.add(`u:${r.user_id}`);
    else if (r.visitor_id) keys.add(`v:${r.visitor_id}`);
  }
  return keys.size;
}

function filterSince(rows: EventRow[], since: Date): EventRow[] {
  const t = since.getTime();
  return rows.filter((r) => new Date(r.created_at).getTime() >= t);
}

function groupByDay(rows: EventRow[], dayKeys: string[]): number[] {
  const counts = new Map<string, number>();
  for (const d of dayKeys) counts.set(d, 0);
  for (const r of rows) {
    const day = localDate(new Date(r.created_at));
    if (counts.has(day)) {
      counts.set(day, (counts.get(day) ?? 0) + 1);
    }
  }
  return dayKeys.map((d) => counts.get(d) ?? 0);
}

function distinctByDay(rows: EventRow[], dayKeys: string[]): number[] {
  const perDay = new Map<string, Set<string>>();
  for (const d of dayKeys) perDay.set(d, new Set());
  for (const r of rows) {
    const day = localDate(new Date(r.created_at));
    const set = perDay.get(day);
    if (!set) continue;
    const key = r.user_id ? `u:${r.user_id}` : r.visitor_id ? `v:${r.visitor_id}` : null;
    if (key) set.add(key);
  }
  return dayKeys.map((d) => perDay.get(d)?.size ?? 0);
}

const MRR_BY_PLAN: Record<string, number> = {
  starter: 5.99,
  pro: 15.99,
  elite: 29.99,
};

export async function buildAdminAnalytics(): Promise<AdminAnalyticsPayload> {
  const admin = createAdminClient();
  const since30 = daysAgo(29);
  const since7 = daysAgo(6);
  const since30Iso = since30.toISOString();

  const dayKeys: string[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dayKeys.push(localDate(d));
  }

  const [
    eventsRes,
    usageRes,
    subsRes,
    charsRes,
    deepReadsRes,
    usersPages,
  ] = await Promise.all([
    admin
      .from('analytics_events')
      .select('event_name, visitor_id, user_id, meta, created_at')
      .gte('created_at', since30Iso)
      .order('created_at', { ascending: false })
      .limit(50000),
    admin.from('usage').select('user_id, date, count').gte('date', localDate(since30)),
    admin
      .from('subscriptions')
      .select('user_id, plan, product_plan, stripe_subscription_id, expires_at'),
    admin.from('characters').select('user_id, is_trained'),
    admin.from('deep_reads').select('user_id'),
    loadAuthUsers(admin),
  ]);

  if (eventsRes.error) {
    console.error('[admin/analytics] analytics_events:', eventsRes.error.message);
  }

  const setupWarning = eventsRes.error?.message.includes('analytics_events')
    ? 'Analytics table missing. Run supabase/migrations/20260527_analytics_events.sql in Supabase SQL Editor, then refresh.'
    : eventsRes.error
      ? `Analytics unavailable: ${eventsRes.error.message}`
      : undefined;

  const events = (eventsRes.error ? [] : (eventsRes.data ?? [])) as EventRow[];
  const usageRows = (usageRes.data ?? []) as { user_id: string; date: string; count: number | null }[];
  const subs = (subsRes.data ?? []) as {
    user_id: string;
    plan: string;
    product_plan: string | null;
    stripe_subscription_id: string | null;
    expires_at: string | null;
  }[];

  const onboardingViews = events.filter((e) => e.event_name === 'onboarding_view');
  const onboardingViews7 = filterSince(onboardingViews, since7);
  const onboardingViews30 = filterSince(onboardingViews, since30);

  const signups7 = usersPages.filter((u) => {
    const t = new Date(u.created_at).getTime();
    return t >= since7.getTime();
  }).length;
  const signups30 = usersPages.filter((u) => {
    const t = new Date(u.created_at).getTime();
    return t >= since30.getTime();
  }).length;

  const usage7ByUser = sumUsageSince(usageRows, since7);
  const usage30ByUser = sumUsageSince(usageRows, since30);
  const generations7d = [...usage7ByUser.values()].reduce((a, b) => a + b, 0);
  const generations30d = [...usage30ByUser.values()].reduce((a, b) => a + b, 0);
  const activeUsers7d = usage7ByUser.size;
  const activeUsers30d = usage30ByUser.size;

  const paidSubscribers = subs.filter(
    (s) => s.plan && s.plan !== 'free' && Boolean(s.stripe_subscription_id),
  ).length;
  const trialUsers = subs.filter((s) => s.product_plan === 'trial').length;

  let estimatedMrrUsd = 0;
  for (const s of subs) {
    if (!s.stripe_subscription_id || s.plan === 'free') continue;
    estimatedMrrUsd += MRR_BY_PLAN[s.plan] ?? 0;
  }

  const paywallEvents = events.filter((e) => e.event_name === 'ai_paywall');
  const paywallHits7d = filterSince(paywallEvents, since7).length;

  const paidAtCreditCap = countPaidAtCap(subs, usage7ByUser);

  const settingsAdminClicks7d = filterSince(
    events.filter((e) => e.event_name === 'settings_admin_click'),
    since7,
  ).length;
  const installClicks7d = filterSince(
    events.filter((e) => e.event_name === 'install_app_click'),
    since7,
  ).length;

  const completedQuiz = filterSince(
    events.filter((e) => e.event_name === 'onboarding_complete'),
    since30,
  );
  const signupEvents = filterSince(
    events.filter((e) => e.event_name === 'signup_complete'),
    since30,
  );
  const firstGenUsers = new Set(
    filterSince(events.filter((e) => e.event_name === 'ai_success'), since30)
      .map((e) => e.user_id)
      .filter(Boolean) as string[],
  );

  const funnelRaw = [
    { id: 'view', label: 'Onboarding visits', count: distinctActors(onboardingViews30) },
    { id: 'complete', label: 'Finished quiz', count: distinctActors(completedQuiz) },
    { id: 'signup', label: 'Signed up (accounts)', count: signups30 },
    { id: 'signup_event', label: 'Signup tracked', count: distinctActors(signupEvents) },
    { id: 'first_gen', label: 'First AI generation', count: firstGenUsers.size },
    {
      id: 'paid',
      label: 'Paying subscribers',
      count: paidSubscribers,
    },
  ];
  const topCount = funnelRaw[0]?.count || 1;
  const funnel: FunnelStep[] = funnelRaw.map((s, i) => {
    const prev = i === 0 ? s.count : funnelRaw[i - 1]!.count;
    const pct = topCount > 0 ? Math.round((s.count / topCount) * 100) : 0;
    const stepPct = prev > 0 ? Math.round((s.count / prev) * 100) : 0;
    return { ...s, pct: i === 0 ? 100 : stepPct };
  });

  const signupByDay = signupsByDay(usersPages, dayKeys);
  const genByDay = generationsByDay(usageRows, dayKeys);
  const activeByDay = activeUsersByDay(usageRows, dayKeys);
  const quizByDay = distinctByDay(
    events.filter((e) => e.event_name === 'onboarding_complete'),
    dayKeys,
  );
  const adminClickByDay = groupByDay(
    events.filter((e) => e.event_name === 'settings_admin_click'),
    dayKeys,
  );
  const installClickByDay = groupByDay(
    events.filter((e) => e.event_name === 'install_app_click'),
    dayKeys,
  );

  const featureUsage7d = featureCounts(filterSince(events.filter((e) => e.event_name === 'ai_success'), since7));

  const onboardingCta7d = ctaCounts(filterSince(events.filter((e) => e.event_name === 'onboarding_cta'), since7));

  const quizResults = quizResultCounts(completedQuiz);

  const answerEvents7 = filterSince(events.filter((e) => e.event_name === 'onboarding_answer'), since7);
  const answerEvents30 = filterSince(events.filter((e) => e.event_name === 'onboarding_answer'), since30);
  const completedQuiz7 = filterSince(completedQuiz, since7);

  const onboardingQuestions7d = questionBreakdown(answerEvents7);
  const age7d = ageBreakdown(
    completedQuiz7.length ? completedQuiz7 : answerEvents7.filter((e) => (e.meta as { question?: string })?.question === 'q4'),
  );
  const source7d = sourceBreakdown(
    completedQuiz7.length ? completedQuiz7 : answerEvents7.filter((e) => (e.meta as { question?: string })?.question === 'q5'),
  );
  const age30d = ageBreakdown(
    filterSince(completedQuiz, since30).length
      ? filterSince(completedQuiz, since30)
      : answerEvents30.filter((e) => (e.meta as { question?: string })?.question === 'q4'),
  );
  const source30d = sourceBreakdown(
    filterSince(completedQuiz, since30).length
      ? filterSince(completedQuiz, since30)
      : answerEvents30.filter((e) => (e.meta as { question?: string })?.question === 'q5'),
  );
  const crossTab7d = crossTabAgeSource(completedQuiz7);
  const hourlyOnboarding7d = hourlyBuckets(onboardingViews7);
  const hourlyOnboarding30d = hourlyBuckets(onboardingViews30);
  const signupUsers7 = usersPages.filter((u) => new Date(u.created_at).getTime() >= since7.getTime());
  const signupUsers30 = usersPages.filter((u) => new Date(u.created_at).getTime() >= since30.getTime());
  const hourlySignups7d = hourlyBucketsFromTimestamps(signupUsers7.map((u) => u.created_at));
  const hourlySignups30d = hourlyBucketsFromTimestamps(signupUsers30.map((u) => u.created_at));
  const device7d = deviceBreakdown(onboardingViews7);

  const chars = (charsRes.data ?? []) as { user_id: string; is_trained: boolean }[];
  const deepReads = (deepReadsRes.data ?? []) as { user_id: string }[];

  const emailById = new Map(usersPages.map((u) => [u.id, u.email]));
  const planByUser = new Map(subs.map((s) => [s.user_id, s.plan]));

  const topUsers7d = [...usage7ByUser.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([id, generations7d]) => ({
      id,
      email: emailById.get(id) ?? '(unknown)',
      plan: planByUser.get(id) ?? 'free',
      generations7d,
      lastActive: null as string | null,
    }));

  return {
    generatedAt: new Date().toISOString(),
    setupWarning,
    overview: {
      onboardingVisitors7d: distinctActors(onboardingViews7),
      onboardingVisitors30d: distinctActors(onboardingViews30),
      signups7d: signups7,
      signups30d: signups30,
      activeUsers7d,
      activeUsers30d,
      generations7d,
      generations30d,
      paidSubscribers,
      trialUsers,
      estimatedMrrUsd: Math.round(estimatedMrrUsd * 100) / 100,
      paywallHits7d,
      paidAtCreditCap,
      settingsAdminClicks7d,
      installClicks7d,
    },
    funnel,
    timeseries: {
      days: dayKeys.map((d) => d.slice(5)),
      dates: dayKeys,
      onboardingVisitors: distinctByDay(onboardingViews, dayKeys),
      signups: signupByDay,
      activeUsers: activeByDay,
      generations: genByDay,
      paywallHits: groupByDay(paywallEvents, dayKeys),
      quizCompletes: quizByDay,
      adminClicks: adminClickByDay,
      installClicks: installClickByDay,
    },
    featureUsage7d,
    marketing: { attribution7d: source7d, onboardingCta7d },
    quizResults,
    onboarding: {
      questions7d: onboardingQuestions7d,
      age7d,
      source7d,
      age30d,
      source30d,
      crossTab7d,
      hourlyOnboarding7d,
      hourlyOnboarding30d,
      hourlySignups7d,
      hourlySignups30d,
      device7d,
    },
    productDepth: {
      totalCharacters: chars.length,
      trainedCharacters: chars.filter((c) => c.is_trained).length,
      deepReadSessions: deepReads.length,
      usersWithCharacter: new Set(chars.map((c) => c.user_id)).size,
      usersWithDeepRead: new Set(deepReads.map((d) => d.user_id)).size,
    },
    topUsers7d,
  };
}

async function loadAuthUsers(admin: ReturnType<typeof createAdminClient>) {
  const users: { id: string; email: string; created_at: string }[] = [];
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    if (!data.users.length) break;
    for (const u of data.users) {
      users.push({
        id: u.id,
        email: u.email ?? '(no email)',
        created_at: u.created_at ?? '',
      });
    }
    if (data.users.length < 1000) break;
  }
  return users;
}

function sumUsageSince(
  rows: { user_id: string; date: string; count: number | null }[],
  since: Date,
): Map<string, number> {
  const start = localDate(since);
  const map = new Map<string, number>();
  for (const r of rows) {
    if (r.date < start) continue;
    map.set(r.user_id, (map.get(r.user_id) ?? 0) + (r.count ?? 0));
  }
  return map;
}

function countPaidAtCap(
  subs: { user_id: string; plan: string; stripe_subscription_id: string | null }[],
  usage7: Map<string, number>,
): number {
  const caps: Record<string, number> = { starter: 60, pro: 300 };
  let n = 0;
  for (const s of subs) {
    if (!s.stripe_subscription_id || s.plan === 'free' || s.plan === 'elite') continue;
    const cap = caps[s.plan];
    if (!cap) continue;
    const used = usage7.get(s.user_id) ?? 0;
    if (used >= cap) n += 1;
  }
  return n;
}

function signupsByDay(
  users: { created_at: string }[],
  dayKeys: string[],
): number[] {
  const counts = new Map<string, number>();
  for (const d of dayKeys) counts.set(d, 0);
  for (const u of users) {
    const day = localDate(new Date(u.created_at));
    if (counts.has(day)) counts.set(day, (counts.get(day) ?? 0) + 1);
  }
  return dayKeys.map((d) => counts.get(d) ?? 0);
}

function activeUsersByDay(
  rows: { user_id: string; date: string; count: number | null }[],
  dayKeys: string[],
): number[] {
  const perDay = new Map<string, Set<string>>();
  for (const d of dayKeys) perDay.set(d, new Set());
  for (const r of rows) {
    if ((r.count ?? 0) <= 0) continue;
    const set = perDay.get(r.date);
    if (set) set.add(r.user_id);
  }
  return dayKeys.map((d) => perDay.get(d)?.size ?? 0);
}

function generationsByDay(
  rows: { date: string; count: number | null }[],
  dayKeys: string[],
): number[] {
  const counts = new Map<string, number>();
  for (const d of dayKeys) counts.set(d, 0);
  for (const r of rows) {
    if (!counts.has(r.date)) continue;
    counts.set(r.date, (counts.get(r.date) ?? 0) + (r.count ?? 0));
  }
  return dayKeys.map((d) => counts.get(d) ?? 0);
}

function featureCounts(rows: EventRow[]): { feature: string; label: string; count: number }[] {
  const map = new Map<string, number>();
  for (const r of rows) {
    const f = String((r.meta as { feature?: string })?.feature ?? 'unknown');
    map.set(f, (map.get(f) ?? 0) + 1);
  }
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([feature, count]) => ({
      feature,
      label: AI_FEATURE_LABELS[feature as AiFeature] ?? feature,
      count,
    }));
}

function questionBreakdown(rows: EventRow[]): OnboardingQuestionBreakdown[] {
  const byQuestion = new Map<string, Map<string, { id: string; label: string; count: number }>>();

  for (const r of rows) {
    const question = String((r.meta as { question?: string })?.question ?? '');
    if (!question) continue;
    const answer = String((r.meta as { answer?: string })?.answer ?? 'unknown');
    const answerLabel = String(
      (r.meta as { answerLabel?: string })?.answerLabel ?? answerLabelFor(question, answer),
    );
    if (!byQuestion.has(question)) byQuestion.set(question, new Map());
    const opts = byQuestion.get(question)!;
    const key = answer;
    const prev = opts.get(key);
    if (prev) prev.count += 1;
    else opts.set(key, { id: answer, label: answerLabel, count: 1 });
  }

  const order = ['q1', 'q2', 'q3', 'q4', 'q5'];
  return order
    .filter((id) => byQuestion.has(id))
    .map((id) => ({
      id,
      title: ONBOARDING_QUESTION_LABELS[id] ?? id,
      options: [...(byQuestion.get(id)?.values() ?? [])].sort((a, b) => b.count - a.count),
    }));
}

function answerLabelFor(question: string, answer: string): string {
  if (question === 'q4') return ONBOARDING_AGE_LABELS[answer] ?? answer;
  if (question === 'q5') return ONBOARDING_SOURCE_LABELS[answer] ?? answer;
  return answer;
}

function ageBreakdown(rows: EventRow[]): { label: string; count: number }[] {
  const map = new Map<string, number>();
  for (const r of rows) {
    const meta = r.meta as { q4_age?: string; answer?: string; question?: string };
    const code = meta.q4_age ?? (meta.question === 'q4' ? meta.answer : undefined);
    if (!code) continue;
    const label = ONBOARDING_AGE_LABELS[code] ?? code;
    map.set(label, (map.get(label) ?? 0) + 1);
  }
  return sortCountRows(map, Object.values(ONBOARDING_AGE_LABELS));
}

function sourceBreakdown(rows: EventRow[]): { label: string; count: number }[] {
  const map = new Map<string, number>();
  for (const r of rows) {
    const meta = r.meta as { q5_source?: string; q4?: string; answer?: string; question?: string };
    const code =
      meta.q5_source ??
      (meta.question === 'q5' ? meta.answer : undefined) ??
      (meta.q4 && !meta.q5_source ? meta.q4 : undefined);
    if (!code) continue;
    const label = ONBOARDING_SOURCE_LABELS[code] ?? (meta.q4 ? `Legacy: ${meta.q4}` : code);
    if (label.startsWith('Legacy:')) continue;
    map.set(label, (map.get(label) ?? 0) + 1);
  }
  return sortCountRows(map, Object.values(ONBOARDING_SOURCE_LABELS));
}

function sortCountRows(map: Map<string, number>, preferredOrder: string[]): { label: string; count: number }[] {
  const rows = [...map.entries()].map(([label, count]) => ({ label, count }));
  rows.sort((a, b) => {
    const ai = preferredOrder.indexOf(a.label);
    const bi = preferredOrder.indexOf(b.label);
    if (ai !== -1 && bi !== -1) return ai - bi;
    if (ai !== -1) return -1;
    if (bi !== -1) return 1;
    return b.count - a.count;
  });
  return rows;
}

function crossTabAgeSource(rows: EventRow[]): OnboardingCrossTabRow[] {
  const map = new Map<string, number>();
  for (const r of rows) {
    const meta = r.meta as { q4_age?: string; q5_source?: string; q4?: string; q5?: string };
    const ageCode = meta.q4_age ?? meta.q4;
    const sourceCode = meta.q5_source ?? meta.q5;
    if (!ageCode || !sourceCode) continue;
    const age = ONBOARDING_AGE_LABELS[ageCode] ?? ageCode;
    const source = ONBOARDING_SOURCE_LABELS[sourceCode] ?? sourceCode;
    const key = `${age}|||${source}`;
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([key, count]) => {
      const [age, source] = key.split('|||');
      return { age: age!, source: source!, count };
    })
    .sort((a, b) => b.count - a.count);
}

function hourlyBuckets(rows: EventRow[]): number[] {
  return hourlyBucketsFromTimestamps(rows.map((r) => r.created_at));
}

function hourlyBucketsFromTimestamps(timestamps: string[]): number[] {
  const buckets = Array.from({ length: 24 }, () => 0);
  for (const ts of timestamps) {
    const h = new Date(ts).getUTCHours();
    buckets[h]! += 1;
  }
  return buckets;
}

function deviceBreakdown(rows: EventRow[]): { label: string; count: number }[] {
  const map = new Map<string, number>();
  for (const r of rows) {
    const device = String((r.meta as { device?: string })?.device ?? 'unknown');
    const label = device === 'desktop' ? 'Desktop / laptop' : device === 'mobile' ? 'Mobile' : device === 'tablet' ? 'Tablet' : device;
    map.set(label, (map.get(label) ?? 0) + 1);
  }
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([label, count]) => ({ label, count }));
}

function ctaCounts(rows: EventRow[]): { label: string; count: number }[] {
  const map = new Map<string, number>();
  for (const r of rows) {
    const target = String((r.meta as { target?: string })?.target ?? 'unknown');
    map.set(target, (map.get(target) ?? 0) + 1);
  }
  return [...map.entries()].map(([label, count]) => ({ label, count }));
}

function quizResultCounts(rows: EventRow[]): { result: string; count: number }[] {
  const map = new Map<string, number>();
  for (const r of rows) {
    const result = String((r.meta as { resultType?: string })?.resultType ?? 'Unknown');
    map.set(result, (map.get(result) ?? 0) + 1);
  }
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([result, count]) => ({ result, count }));
}
