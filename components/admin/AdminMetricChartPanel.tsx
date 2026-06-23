'use client';

import { useMemo, useState } from 'react';

import type { AdminAnalyticsPayload } from '@/lib/admin-analytics-types';
import { ADMIN_UI } from '@/lib/admin-analytics-ui';
import {
  CHART_METRICS,
  type ChartMetricId,
  type ChartRange,
  getMetricById,
  overviewTotal,
  sliceTimeseries,
  sumSeries,
} from '@/lib/admin-chart-metrics';

import { AdminHourChart } from './AdminHourChart';
import { AdminLineChart } from './AdminLineChart';

type Props = {
  data: AdminAnalyticsPayload;
};

type ChartMode = 'daily' | 'hourly';

const HOUR_LABELS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));

function supportsHourly(id: ChartMetricId): boolean {
  return id === 'onboarding' || id === 'signups';
}

function pillClass(active: boolean): string {
  return active
    ? 'rounded-full px-3.5 py-2 text-xs font-semibold text-white'
    : 'rounded-full px-3.5 py-2 text-xs font-semibold';
}

function pillStyle(active: boolean): React.CSSProperties {
  return active
    ? { backgroundColor: ADMIN_UI.accent }
    : { color: ADMIN_UI.label, backgroundColor: '#F3F3F3' };
}

export function AdminMetricChartPanel({ data }: Props) {
  const [metricId, setMetricId] = useState<ChartMetricId>('onboarding');
  const [range, setRange] = useState<ChartRange>(7);
  const [chartMode, setChartMode] = useState<ChartMode>('daily');

  const metric = getMetricById(metricId);
  const hourlyCapable = supportsHourly(metricId);

  const series = useMemo(() => {
    const ts = data.timeseries;
    const dates = ts.dates?.length ? ts.dates : ts.days;
    const all = metric.values(ts);
    return sliceTimeseries(ts.days, dates, all, range);
  }, [metric, data.timeseries, range]);

  const hourlyValues = useMemo(() => {
    const o = data.onboarding;
    if (metricId === 'onboarding') {
      return range === 7 ? o.hourlyOnboarding7d : o.hourlyOnboarding30d;
    }
    if (metricId === 'signups') {
      return range === 7 ? o.hourlySignups7d : o.hourlySignups30d;
    }
    return [];
  }, [data.onboarding, metricId, range]);

  const dailySum = sumSeries(series.values);
  const uniqueTotal = overviewTotal(metricId, data.overview, range, series.values);
  const headline =
    chartMode === 'hourly' && hourlyCapable ? sumSeries(hourlyValues) : uniqueTotal !== null ? uniqueTotal : dailySum;
  const headlineMuted = headline === 0;

  return (
    <section
      className="rounded-[14px] border bg-white p-5"
      style={{ borderColor: ADMIN_UI.border }}
    >
      <div className="flex flex-wrap items-center gap-2">
        {CHART_METRICS.map((m) => {
          const active = m.id === metricId;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setMetricId(m.id);
                if (!supportsHourly(m.id)) setChartMode('daily');
              }}
              className={pillClass(active)}
              style={pillStyle(active)}
            >
              {m.label}
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold" style={{ color: ADMIN_UI.number }}>
            {metric.label}
          </h2>
          <p className="mt-0.5 text-xs" style={{ color: ADMIN_UI.label }}>
            {chartMode === 'hourly'
              ? `By hour of day (UTC) · last ${range} days`
              : metric.description}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {hourlyCapable ? (
            <div className="flex gap-1 rounded-full p-1" style={{ backgroundColor: '#F3F3F3' }}>
              {(['daily', 'hourly'] as ChartMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setChartMode(mode)}
                  className={pillClass(chartMode === mode)}
                  style={pillStyle(chartMode === mode)}
                >
                  {mode}
                </button>
              ))}
            </div>
          ) : null}
          <div className="flex gap-1 rounded-full p-1" style={{ backgroundColor: '#F3F3F3' }}>
            {([7, 30] as ChartRange[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={pillClass(range === r)}
                style={pillStyle(range === r)}
              >
                {r}d
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-5 border-b pb-4" style={{ borderColor: ADMIN_UI.border }}>
        <p className="text-[10px] font-medium uppercase tracking-wider" style={{ color: ADMIN_UI.label }}>
          Total · last {range} days
        </p>
        <p
          className="mt-1 text-[30px] font-bold tabular-nums"
          style={{ color: headlineMuted ? ADMIN_UI.numberMuted : ADMIN_UI.accent }}
        >
          {headline}
        </p>
      </div>

      <div className="mt-4">
        {chartMode === 'hourly' && hourlyCapable ? (
          <AdminHourChart labels={HOUR_LABELS} values={hourlyValues} />
        ) : (
          <AdminLineChart
            labels={series.days}
            dates={series.dates}
            values={series.values}
            color={ADMIN_UI.accent}
            height={220}
            gradientId={`adminChart-${metricId}`}
          />
        )}
      </div>
    </section>
  );
}
