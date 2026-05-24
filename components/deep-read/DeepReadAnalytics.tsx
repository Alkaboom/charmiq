'use client';

import { AttachmentGrid } from '@/components/deep-read/AttachmentGrid';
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
} from '@/lib/deep-read-ui';
import { canAccessSection, planLabel, type DeepReadPlan } from '@/lib/deep-read-tier';
import type { DeepReadAnalysis, DeepReadRecord } from '@/types/deep-read';

/** Re-export for screens that compose analytics alongside paywall messaging. */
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

  return (
    <main className="mx-auto max-w-lg space-y-3 px-4 py-6 pb-24">
      {record && (record.screenshot_urls?.length ?? 0) > 0 ? (
        <ScreenshotGallery
          deepReadId={deepReadId}
          paths={record.screenshot_urls ?? []}
          onAddMore={onAddScreenshots}
          uploading={uploading}
          allowAdd={Boolean(onAddScreenshots)}
        />
      ) : null}

      <SectionCard title="Interest Level" icon="❤️" locked={!canAccessSection(plan, 1)} requiredPlan="Starter" delayMs={0}>
        <InterestGauge
          score={analysis.interest_level}
          color={analysis.interest_color}
          summary={analysis.interest_summary}
        />
        {record?.interest_history && record.interest_history.length > 0 ? (
          <div className="mt-5 border-t border-white/[0.06] pt-5">
            <InterestHistoryTimeline history={record.interest_history} />
          </div>
        ) : null}
      </SectionCard>

      <SectionCard title="Quick Stats" icon="📊" locked={!canAccessSection(plan, 2)} requiredPlan="Starter" delayMs={50}>
        <div className="grid grid-cols-2 gap-3">
          {[
            { icon: '⏱', label: 'Response Time', value: analysis.quick_stats.response_time },
            { icon: '📨', label: 'Initiates First', value: analysis.quick_stats.initiates_first },
            { icon: '💪', label: 'Effort Score', value: `${analysis.quick_stats.effort_score}/10` },
            { icon: '⚡', label: 'Energy Level', value: analysis.quick_stats.energy_level },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border border-white/[0.06] bg-[#1a1a1a] p-3">
              <p className="text-lg">{s.icon}</p>
              <p className={DEEP_READ_LABEL}>{s.label}</p>
              <p className={`mt-1 text-sm ${DEEP_READ_SCORE}`}>{s.value}</p>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Conversation Phase" icon="💬" locked={!canAccessSection(plan, 3)} requiredPlan="Starter" delayMs={100}>
        <div className="flex gap-1">
          {PHASES.map((ph) => (
            <div key={ph} className="flex-1">
              <div className={`h-1.5 rounded-full ${analysis.phase.current === ph ? 'bg-violet' : 'bg-white/10'}`} />
              <p className="mt-1 text-[9px] text-white/40">{ph}</p>
            </div>
          ))}
        </div>
        <p className={`mt-3 text-lg ${DEEP_READ_SCORE}`}>{analysis.phase.current}</p>
        {analysis.phase.should_be !== analysis.phase.current ? (
          <p className="text-xs font-semibold text-violet">Should be: {analysis.phase.should_be}</p>
        ) : null}
        <p className={`mt-2 ${DEEP_READ_BODY}`}>{analysis.phase.advice}</p>
      </SectionCard>

      <SectionCard title="What's Really Going On" icon="🧠" locked={!canAccessSection(plan, 4)} requiredPlan="Starter" delayMs={150}>
        <p className={`whitespace-pre-wrap ${DEEP_READ_BODY}`}>{analysis.what_theyre_doing}</p>
      </SectionCard>

      <SectionCard title="Flags" icon="🚩" locked={!canAccessSection(plan, 5)} requiredPlan="Starter" delayMs={200}>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="mb-2 text-xs font-semibold text-green-400">Green Flags</p>
            <ul className="space-y-1.5">
              {analysis.green_flags.map((f) => (
                <li key={f} className="text-xs text-white/70">
                  ✅ {f}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold text-red-400">Red Flags</p>
            <ul className="space-y-1.5">
              {analysis.red_flags.map((f) => (
                <li key={f} className="text-xs text-white/70">
                  🚩 {f}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </SectionCard>

      {analysis.manipulation_patterns.detected ? (
        <SectionCard
          title="Manipulation Detected"
          icon="🎭"
          variant="danger"
          locked={!canAccessSection(plan, 6)}
          requiredPlan={lockedPlan}
          delayMs={250}
        >
          <span
            className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
              analysis.manipulation_patterns.severity === 'High'
                ? 'bg-red-500/20 text-red-400'
                : analysis.manipulation_patterns.severity === 'Medium'
                  ? 'bg-amber-500/20 text-amber-400'
                  : 'bg-white/10 text-white/60'
            }`}
          >
            {analysis.manipulation_patterns.severity}
          </span>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {analysis.manipulation_patterns.patterns.map((p) => (
              <span key={p} className="rounded-full bg-red-500/10 px-2 py-0.5 text-[10px] text-red-300">
                {p}
              </span>
            ))}
          </div>
          <p className="mt-3 text-sm text-white/80">{analysis.manipulation_patterns.explanation}</p>
          <p className="mt-2 text-sm font-medium text-white">{analysis.manipulation_patterns.what_to_do}</p>
        </SectionCard>
      ) : null}

      <SectionCard title="Between the Lines" icon="👁" locked={!canAccessSection(plan, 7)} requiredPlan={lockedPlan} delayMs={300}>
        <div className="space-y-3">
          <SectionCard title="Hard Truth" icon="💊" variant="hard-truth" nested>
            <p>{analysis.between_the_lines.hard_truth}</p>
          </SectionCard>
          <SectionCard title="Warning" icon="⚠️" variant="warning" nested>
            <p>{analysis.between_the_lines.warning}</p>
          </SectionCard>
          <SectionCard title="Prediction" icon="🔮" variant="prediction" nested>
            <p>{analysis.between_the_lines.prediction}</p>
          </SectionCard>
        </div>
      </SectionCard>

      <SectionCard title="Personality" icon="⭐" locked={!canAccessSection(plan, 8)} requiredPlan={lockedPlan} delayMs={350}>
        <PersonalityRadar personality={analysis.personality} />
        <p className="mt-3 text-sm text-white/70">{analysis.personality.summary}</p>
      </SectionCard>

      <SectionCard title="Attachment Style" icon="🔗" locked={!canAccessSection(plan, 9)} requiredPlan={lockedPlan} delayMs={400}>
        <AttachmentGrid
          type={analysis.attachment_style.type}
          anxietyScore={analysis.attachment_style.anxiety_score}
          avoidanceScore={analysis.attachment_style.avoidance_score}
        />
        <p className="mt-4 text-lg font-bold text-white">{analysis.attachment_style.type}</p>
        <p className="mt-2 text-sm text-white/70">{analysis.attachment_style.what_it_means}</p>
        <p className="mt-2 text-sm text-violet">{analysis.attachment_style.what_to_do}</p>
      </SectionCard>

      <SectionCard title="Power Dynamic" icon="⚖️" locked={!canAccessSection(plan, 10)} requiredPlan={lockedPlan} delayMs={450}>
        <PowerMeter score={analysis.power_dynamic.score} label={analysis.power_dynamic.label} />
        <p className="mt-2 text-sm text-white/60">{analysis.power_dynamic.advice}</p>
      </SectionCard>

      <SectionCard title="Momentum" icon="📈" locked={!canAccessSection(plan, 11)} requiredPlan={lockedPlan} delayMs={500}>
        <MomentumGraph
          history={
            record?.interest_history ??
            [{ score: analysis.interest_level, date: new Date().toISOString().slice(0, 10) }]
          }
          direction={analysis.momentum.direction}
        />
        <p className="mt-2 text-center text-sm font-medium text-white/70">{analysis.momentum.summary}</p>
      </SectionCard>

      <SectionCard title="Your Next Move" icon="🎯" locked={!canAccessSection(plan, 12)} requiredPlan={lockedPlan} delayMs={550}>
        <div className="space-y-3">
          {analysis.what_to_do_next.map((action, i) => (
            <div key={action} className="flex gap-3 rounded-xl border border-white/[0.06] bg-[#1a1a1a] p-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-violet text-xs font-extrabold text-white">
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
