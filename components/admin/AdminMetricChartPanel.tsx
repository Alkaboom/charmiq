'use client';

import { useMemo, useState } from 'react';

import type { AdminAnalyticsPayload } from '@/lib/admin-analytics-types';
import {
  CHART_METRICS,
  type ChartMetricId,
  type ChartRange,
  getMetricById,
  overviewTotal,
  sliceTimeseries,
  sumSeries,
} from '@/lib/admin-chart-metrics';

import { AdminLineChart } from './AdminLineChart';

type Props = {
  data: AdminAnalyticsPayload;
};

export function AdminMetricChartPanel({ data }: Props) {
  const [metricId, setMetricId] = useState<ChartMetricId>('onboarding');
  const [range, setRange] = useState<ChartRange>(7);

  const metric = getMetricById(metricId);
  const series = useMemo(() => {
    const ts = data.timeseries;
    const dates = ts.dates?.length ? ts.dates : ts.days;
    const all = metric.values(ts);
    return sliceTimeseries(ts.days, dates, all, range);
  }, [metric, data.timeseries, range]);

  const dailySum = sumSeries(series.values);
  const uniqueTotal = overviewTotal(metricId, data.overview, range, series.values);
  const headline = uniqueTotal !== null ? uniqueTotal : dailySum;

  return (
    <section className="rounded-2xl border border-white/[0.06] bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        {CHART_METRICS.map((m) => {
          const active = m.id === metricId;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setMetricId(m.id)}
              className={`rounded-full px-3.5 py-2 font-sans text-xs font-semibold transition ${
                active
                  ? 'bg-violet text-white shadow-glow-violet-sm'
                  : 'border border-white/10 bg-background text-subtext hover:border-violet/30 hover:text-foreground'
              }`}
            >
              {m.label}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold tracking-tight text-foreground">
            {metric.label}
          </h2>
          <p className="mt-0.5 font-sans text-xs text-subtext">{metric.description}</p>
        </div>
        <div className="flex gap-1 rounded-xl border border-white/10 bg-background p-1 font-sans text-xs">
          {([7, 30] as ChartRange[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`rounded-lg px-4 py-2 font-semibold transition ${
                range === r ? 'bg-violet text-white' : 'text-subtext hover:text-foreground'
              }`}
            >
              {r} days
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 border-b border-white/[0.06] pb-4">
        <p className="font-sans text-[10px] uppercase tracking-wider text-subtext">
          Total · last {range} days
        </p>
        <p className="font-display mt-1 text-3xl font-semibold tabular-nums" style={{ color: metric.color }}>
          {headline}
        </p>
        <p className="mt-0.5 font-sans text-[10px] text-subtext">
          {uniqueTotal !== null
            ? 'Unique count for this period (line shows per-day breakdown)'
            : 'Sum of daily counts on the chart below'}
        </p>
      </div>

      <div className="mt-4">
        <AdminLineChart
          labels={series.days}
          dates={series.dates}
          values={series.values}
          color={metric.color}
          height={220}
          gradientId={`adminChart-${metricId}`}
        />
      </div>
    </section>
  );
}
