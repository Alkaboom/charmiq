'use client';

import { AttachmentGrid } from '@/components/deep-read/AttachmentGrid';
import { FlagsPanel } from '@/components/deep-read/FlagsPanel';
import { InsightStrip } from '@/components/deep-read/InsightStrip';
import { InterestGauge } from '@/components/deep-read/InterestGauge';
import { InterestHistoryTimeline } from '@/components/deep-read/InterestHistoryTimeline';
import { MomentumGraph } from '@/components/deep-read/MomentumGraph';
import { PersonalityRadar } from '@/components/deep-read/PersonalityRadar';
import { PowerMeter } from '@/components/deep-read/PowerMeter';
import { ScreenshotGallery } from '@/components/deep-read/ScreenshotGallery';
import { SectionCard } from '@/components/deep-read/SectionCard';
import { ShouldYouReply } from '@/components/deep-read/ShouldYouReply';
import {
  DEEP_READ_BODY,
  DEEP_READ_LABEL,
  DEEP_READ_SCORE,
  DR_SURFACE,
  DR_SURFACE_STYLE,
} from '@/lib/deep-read-ui';
import { canAccessSection, planLabel, type DeepReadPlan } from '@/lib/deep-read-tier';
import type { DeepReadAnalysis, DeepReadRecord } from '@/types/deep-read';

export { planLabel };

const PHASES = ['Introduction', 'Building', 'Tension', 'Deep'];

type Props = {
  analysis: DeepReadAnalysis;
  record: DeepReadRecord | null;
  plan: DeepReadPlan;
  deepReadId: string;
  onAddScreenshots?: (files: File[]) => void;
  uploading?: boolean;
};

export function DeepReadAnalytics({
  analysis,
  record,
  plan,
  deepReadId,
  onAddScreenshots,
  uploading = false,
}: Props) {
  const lockedPlan = plan === 'free' ? 'Starter' : plan === 'starter' ? 'Pro' : 'Pro';

  const insightChips = [
    { label: 'Phase', value: analysis.phase.current, hint: analysis.phase.should_be },
    { label: 'Momentum', value: analysis.momentum.direction },
    { label: 'Power', value: analysis.power_dynamic.label },
    { label: 'Effort', value: `${analysis.quick_stats.effort_score}/10` },
  ];

  return (
    <main className="mx-auto max-w-lg space-y-4 px-4 py-5 pb-28">
      {record && (record.screenshot_urls?.length ?? 0) > 0 ? (
        <ScreenshotGallery
          deepReadId={deepReadId}
          paths={record.screenshot_urls ?? []}
          onAddMore={onAddScreenshots}
          uploading={uploading}
          allowAdd={Boolean(onAddScreenshots)}
        />
      ) : null}

      {/* Hero report — interest */}
      <section className={`${DR_SURFACE} p-5`} style={DR_SURFACE_STYLE}>
        <p className={DEEP_READ_LABEL}>Interest analysis</p>
        <InterestGauge
          score={analysis.interest_level}
          color={analysis.interest_color}
          summary={analysis.interest_summary}
        />
        {record?.interest_history && record.interest_history.length > 0 ? (
          <div className="mt-4 border-t border-[color:var(--surface-border)] pt-4">
            <InterestHistoryTimeline history={record.interest_history} />
          </div>
        ) : null}
      </section>

      <InsightStrip chips={insightChips} />

      <SectionCard
        title="Quick stats"
        icon="chart"
        locked={!canAccessSection(plan, 2)}
        requiredPlan="Starter"
        delayMs={50}
      >
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { label: 'Response time', value: analysis.quick_stats.response_time },
            { label: 'Initiates first', value: analysis.quick_stats.initiates_first },
            { label: 'Effort score', value: `${analysis.quick_stats.effort_score}/10` },
            { label: 'Energy', value: analysis.quick_stats.energy_level },
          ].map((s) => (
            <div
              key={s.label}
              className="rounded-xl border border-[color:var(--surface-border)] bg-[color:var(--input-bg)] px-3 py-2.5"
            >
              <p className="text-[10px] font-medium uppercase tracking-wide text-subtext">{s.label}</p>
              <p className={`mt-1 text-sm ${DEEP_READ_SCORE}`}>{s.value}</p>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title="Conversation phase"
        icon="message"
        locked={!canAccessSection(plan, 3)}
        requiredPlan="Starter"
        delayMs={100}
      >
        <div className="flex gap-1.5">
          {PHASES.map((ph) => (
            <div key={ph} className="flex-1">
              <div
                className={`h-2 rounded-full transition-colors ${
                  analysis.phase.current === ph ? 'bg-[color:var(--theme-accent)]' : 'bg-[color:var(--dr-track)]'
                }`}
              />
              <p className="mt-1.5 text-center text-[9px] font-medium text-subtext">{ph}</p>
            </div>
          ))}
        </div>
        <p className={`mt-4 text-xl ${DEEP_READ_SCORE}`}>{analysis.phase.current}</p>
        {analysis.phase.should_be !== analysis.phase.current ? (
          <p className="mt-1 text-xs font-medium text-[color:var(--theme-accent)]">
            Should be: {analysis.phase.should_be}
          </p>
        ) : null}
        <p className={`mt-3 ${DEEP_READ_BODY}`}>{analysis.phase.advice}</p>
      </SectionCard>

      <SectionCard
        title="What's really going on"
        icon="brain"
        locked={!canAccessSection(plan, 4)}
        requiredPlan="Starter"
        delayMs={150}
      >
        <p className={`whitespace-pre-wrap ${DEEP_READ_BODY}`}>{analysis.what_theyre_doing}</p>
      </SectionCard>

      <SectionCard title="Flags" icon="flag" locked={!canAccessSection(plan, 5)} requiredPlan="Starter" delayMs={200}>
        <FlagsPanel green={analysis.green_flags} red={analysis.red_flags} />
      </SectionCard>

      {analysis.manipulation_patterns.detected ? (
        <SectionCard
          title="Manipulation detected"
          icon="masks"
          variant="danger"
          locked={!canAccessSection(plan, 6)}
          requiredPlan={lockedPlan}
          delayMs={250}
        >
          <span
            className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
              analysis.manipulation_patterns.severity === 'High'
                ? 'bg-red-500/10 text-red-600'
                : analysis.manipulation_patterns.severity === 'Medium'
                  ? 'bg-amber-500/10 text-amber-700'
                  : 'bg-[color:var(--input-bg)] text-subtext'
            }`}
          >
            {analysis.manipulation_patterns.severity}
          </span>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {analysis.manipulation_patterns.patterns.map((p) => (
              <span
                key={p}
                className="rounded-full border border-red-500/20 bg-red-500/5 px-2.5 py-0.5 text-[10px] font-medium text-red-700"
              >
                {p}
              </span>
            ))}
          </div>
          <p className={`mt-3 ${DEEP_READ_BODY}`}>{analysis.manipulation_patterns.explanation}</p>
          <p className="mt-2 text-sm font-medium text-foreground">{analysis.manipulation_patterns.what_to_do}</p>
        </SectionCard>
      ) : null}

      <SectionCard
        title="Between the lines"
        icon="eye"
        locked={!canAccessSection(plan, 7)}
        requiredPlan={lockedPlan}
        delayMs={300}
      >
        <div className="space-y-3">
          {(
            [
              { label: 'Hard truth', text: analysis.between_the_lines.hard_truth, variant: 'hard-truth' as const },
              { label: 'Warning', text: analysis.between_the_lines.warning, variant: 'warning' as const },
              { label: 'Prediction', text: analysis.between_the_lines.prediction, variant: 'prediction' as const },
            ] as const
          ).map((row) => (
            <div
              key={row.label}
              className="rounded-xl border border-[color:var(--surface-border)] bg-[color:var(--input-bg)] p-4"
              style={{
                borderLeftWidth: 3,
                borderLeftColor:
                  row.variant === 'warning'
                    ? '#F59E0B'
                    : row.variant === 'prediction'
                      ? 'var(--theme-accent)'
                      : 'var(--dr-muted)',
              }}
            >
              <p className="text-[10px] font-semibold uppercase tracking-wider text-subtext">{row.label}</p>
              <p className={`mt-2 ${DEEP_READ_BODY}`}>{row.text}</p>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Personality" icon="star" locked={!canAccessSection(plan, 8)} requiredPlan={lockedPlan} delayMs={350}>
        <PersonalityRadar personality={analysis.personality} />
        <p className={`mt-3 ${DEEP_READ_BODY}`}>{analysis.personality.summary}</p>
      </SectionCard>

      <SectionCard title="Attachment style" icon="link" locked={!canAccessSection(plan, 9)} requiredPlan={lockedPlan} delayMs={400}>
        <AttachmentGrid
          type={analysis.attachment_style.type}
          anxietyScore={analysis.attachment_style.anxiety_score}
          avoidanceScore={analysis.attachment_style.avoidance_score}
        />
        <p className={`font-display mt-4 text-lg font-semibold text-foreground`}>{analysis.attachment_style.type}</p>
        <p className={`mt-2 ${DEEP_READ_BODY}`}>{analysis.attachment_style.what_it_means}</p>
        <p className="mt-2 text-sm font-medium text-[color:var(--theme-accent)]">
          {analysis.attachment_style.what_to_do}
        </p>
      </SectionCard>

      <SectionCard title="Power dynamic" icon="scale" locked={!canAccessSection(plan, 10)} requiredPlan={lockedPlan} delayMs={450}>
        <PowerMeter score={analysis.power_dynamic.score} label={analysis.power_dynamic.label} />
        <p className={`mt-2 ${DEEP_READ_BODY}`}>{analysis.power_dynamic.advice}</p>
      </SectionCard>

      <SectionCard title="Momentum" icon="trending" locked={!canAccessSection(plan, 11)} requiredPlan={lockedPlan} delayMs={500}>
        <MomentumGraph
          history={
            record?.interest_history ??
            [{ score: analysis.interest_level, date: new Date().toISOString().slice(0, 10) }]
          }
          direction={analysis.momentum.direction}
        />
        <p className={`mt-3 text-center ${DEEP_READ_BODY}`}>{analysis.momentum.summary}</p>
      </SectionCard>

      <SectionCard title="Your next move" icon="target" locked={!canAccessSection(plan, 12)} requiredPlan={lockedPlan} delayMs={550}>
        <div className="space-y-2">
          {analysis.what_to_do_next.map((action, i) => (
            <div
              key={action}
              className="flex gap-3 rounded-xl border border-[color:var(--surface-border)] bg-[color:var(--input-bg)] p-3"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[color:var(--theme-accent)] text-xs font-semibold text-white">
                {i + 1}
              </span>
              <p className={DEEP_READ_BODY}>{action}</p>
            </div>
          ))}
        </div>
      </SectionCard>

      {canAccessSection(plan, 12) ? (
        <ShouldYouReply
          deepReadId={deepReadId}
          analysis={analysis}
          analysisRunAt={record?.updated_at ?? record?.created_at}
        />
      ) : null}
    </main>
  );
}
