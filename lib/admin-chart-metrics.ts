import type { AdminAnalyticsPayload } from '@/lib/admin-analytics-types';

export type ChartMetricId =
  | 'onboarding'
  | 'signups'
  | 'activeUsers'
  | 'generations'
  | 'paywall'
  | 'quizCompletes'
  | 'adminClicks'
  | 'installClicks';

export type ChartRange = 7 | 30;

export type ChartMetricConfig = {
  id: ChartMetricId;
  label: string;
  description: string;
  color: string;
  values: (ts: AdminAnalyticsPayload['timeseries']) => number[];
};

export const CHART_METRICS: ChartMetricConfig[] = [
  {
    id: 'onboarding',
    label: 'Onboarding',
    description: 'Unique visitors on landing / quiz per day',
    color: '#7C3AED',
    values: (ts) => ts.onboardingVisitors,
  },
  {
    id: 'signups',
    label: 'Sign-ups',
    description: 'New accounts created per day',
    color: '#00FF7F',
    values: (ts) => ts.signups,
  },
  {
    id: 'activeUsers',
    label: 'Active users',
    description: 'Users who used at least one AI credit that day',
    color: '#a78bfa',
    values: (ts) => ts.activeUsers,
  },
  {
    id: 'generations',
    label: 'Generations',
    description: 'AI credits used per day (all features)',
    color: 'rgba(255,255,255,0.7)',
    values: (ts) => ts.generations,
  },
  {
    id: 'paywall',
    label: 'Paywall',
    description: 'Blocked AI requests per day',
    color: '#f59e0b',
    values: (ts) => ts.paywallHits,
  },
  {
    id: 'quizCompletes',
    label: 'Quiz finished',
    description: 'Completed onboarding quiz per day',
    color: '#c084fc',
    values: (ts) => ts.quizCompletes,
  },
  {
    id: 'adminClicks',
    label: 'Admin link',
    description: 'Settings → Admin Panel clicks per day',
    color: '#818cf8',
    values: (ts) => ts.adminClicks,
  },
  {
    id: 'installClicks',
    label: 'Install CTA',
    description: 'PWA install button clicks per day',
    color: '#34d399',
    values: (ts) => ts.installClicks,
  },
];

export function sliceTimeseries(
  days: string[],
  dates: string[],
  values: number[],
  range: ChartRange,
): { days: string[]; dates: string[]; values: number[] } {
  const n = range;
  return {
    days: days.slice(-n),
    dates: dates.slice(-n),
    values: values.slice(-n),
  };
}

export function getMetricById(id: ChartMetricId): ChartMetricConfig {
  return CHART_METRICS.find((m) => m.id === id) ?? CHART_METRICS[0]!;
}

/** Headline total for selected range (sum of daily points). */
export function sumSeries(values: number[]): number {
  return values.reduce((a, b) => a + b, 0);
}

/** Unique-style totals from overview when the metric supports it. */
export function overviewTotal(
  id: ChartMetricId,
  overview: AdminAnalyticsPayload['overview'],
  range: ChartRange,
  seriesValues?: number[],
): number | null {
  switch (id) {
    case 'onboarding':
      return range === 7 ? overview.onboardingVisitors7d : overview.onboardingVisitors30d;
    case 'signups':
      return range === 7 ? overview.signups7d : overview.signups30d;
    case 'activeUsers':
      return range === 7 ? overview.activeUsers7d : overview.activeUsers30d;
    case 'generations':
      return range === 7 ? overview.generations7d : overview.generations30d;
    case 'paywall':
      return range === 7 ? overview.paywallHits7d : seriesValues ? sumSeries(seriesValues) : null;
    case 'adminClicks':
      return range === 7
        ? overview.settingsAdminClicks7d
        : seriesValues
          ? sumSeries(seriesValues)
          : null;
    case 'installClicks':
      return range === 7 ? overview.installClicks7d : seriesValues ? sumSeries(seriesValues) : null;
    default:
      return null;
  }
}
