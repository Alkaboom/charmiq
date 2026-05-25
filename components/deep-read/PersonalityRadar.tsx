'use client';

import { useEffect, useState } from 'react';

import type { Personality } from '@/types/deep-read';

const TRAITS: { key: keyof Omit<Personality, 'summary'>; label: string; short: string }[] = [
  { key: 'openness', label: 'Openness', short: 'Open' },
  { key: 'conscientiousness', label: 'Discipline', short: 'Disc.' },
  { key: 'extraversion', label: 'Extraversion', short: 'Extra' },
  { key: 'agreeableness', label: 'Agreeableness', short: 'Agree' },
  { key: 'emotional_availability', label: 'Emotional', short: 'Emot.' },
];

const RING_STEPS = [0.2, 0.4, 0.6, 0.8, 1] as const;
const RING_LABELS = [20, 40, 60, 80, 100] as const;

type Props = { personality: Personality };

function polar(cx: number, cy: number, r: number, angleRad: number) {
  return { x: cx + r * Math.cos(angleRad), y: cy + r * Math.sin(angleRad) };
}

function ringPolygon(cx: number, cy: number, maxR: number, scale: number, n: number) {
  return Array.from({ length: n }, (_, i) => {
    const angle = (i * (360 / n) - 90) * (Math.PI / 180);
    const p = polar(cx, cy, maxR * scale, angle);
    return `${p.x},${p.y}`;
  }).join(' ');
}

function labelAnchor(angleDeg: number): 'start' | 'middle' | 'end' {
  const a = ((angleDeg % 360) + 360) % 360;
  if (a > 45 && a < 135) return 'start';
  if (a > 225 && a < 315) return 'end';
  return 'middle';
}

export function PersonalityRadar({ personality }: Props) {
  const [mounted, setMounted] = useState(false);
  const cx = 160;
  const cy = 158;
  const maxR = 88;
  const n = TRAITS.length;

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 50);
    return () => clearTimeout(t);
  }, []);

  const scores = TRAITS.map((t) => Math.round(personality[t.key]));
  const values = scores.map((s) => (mounted ? s / 100 : 0));

  const points = values.map((v, i) => {
    const angle = (i * (360 / n) - 90) * (Math.PI / 180);
    return { ...polar(cx, cy, maxR * v, angle), angle, value: scores[i]! };
  });

  const polygon = points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <div className="rounded-xl border border-[color:var(--surface-border)] bg-[color:var(--input-bg)] px-3 py-4">
      <p className="mb-2 text-center text-[10px] font-medium uppercase tracking-wider text-subtext">
        Trait profile (0–100)
      </p>

      <svg viewBox="0 0 320 300" className="mx-auto h-[280px] w-full max-w-[340px]" role="img" aria-label="Personality radar chart">
        <defs>
          <radialGradient id="personalityRadarFill" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--theme-accent)" stopOpacity="0.08" />
            <stop offset="100%" stopColor="var(--theme-accent)" stopOpacity="0.22" />
          </radialGradient>
        </defs>

        {/* Concentric grid rings */}
        {RING_STEPS.map((scale, idx) => (
          <polygon
            key={scale}
            points={ringPolygon(cx, cy, maxR, scale, n)}
            fill={idx % 2 === 0 ? 'color-mix(in srgb, var(--foreground) 2%, transparent)' : 'none'}
            stroke="color-mix(in srgb, var(--foreground) 12%, transparent)"
            strokeWidth={scale === 1 ? 1.5 : 1}
            strokeDasharray={scale < 1 ? '4 3' : undefined}
          />
        ))}

        {/* Scale ticks on top axis (Openness) */}
        {RING_STEPS.map((scale, idx) => {
          const tick = polar(cx, cy, maxR * scale, -Math.PI / 2);
          const label = polar(cx, cy, maxR * scale + 14, -Math.PI / 2);
          return (
            <g key={`tick-${scale}`}>
              <line
                x1={tick.x - 4}
                y1={tick.y}
                x2={tick.x + 4}
                y2={tick.y}
                stroke="color-mix(in srgb, var(--foreground) 20%, transparent)"
                strokeWidth="1"
              />
              <text
                x={label.x}
                y={label.y}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="color-mix(in srgb, var(--foreground) 45%, transparent)"
                className="text-[8px] font-semibold tabular-nums"
              >
                {RING_LABELS[idx]}
              </text>
            </g>
          );
        })}

        {/* Spokes + trait labels */}
        {TRAITS.map((t, i) => {
          const angleDeg = i * (360 / n) - 90;
          const angle = angleDeg * (Math.PI / 180);
          const end = polar(cx, cy, maxR, angle);
          const labelPos = polar(cx, cy, maxR + 26, angle);
          const anchor = labelAnchor(angleDeg);

          return (
            <g key={t.key}>
              <line
                x1={cx}
                y1={cy}
                x2={end.x}
                y2={end.y}
                stroke="color-mix(in srgb, var(--foreground) 16%, transparent)"
                strokeWidth="1.25"
              />
              <text
                x={labelPos.x}
                y={labelPos.y}
                textAnchor={anchor}
                dominantBaseline="middle"
                fill="var(--foreground)"
                className="text-[10px] font-semibold"
              >
                {t.label}
              </text>
            </g>
          );
        })}

        {/* Center hub */}
        <circle
          cx={cx}
          cy={cy}
          r="3"
          fill="var(--theme-accent)"
          fillOpacity="0.35"
          stroke="color-mix(in srgb, var(--foreground) 20%, transparent)"
          strokeWidth="1"
        />

        {/* Data shape */}
        <polygon
          points={polygon}
          fill="url(#personalityRadarFill)"
          stroke="var(--theme-accent)"
          strokeWidth="2.25"
          strokeLinejoin="round"
          style={{ transition: 'all 0.85s cubic-bezier(0.4, 0, 0.2, 1)' }}
        />

        {/* Vertex dots + scores */}
        {points.map((p, i) => (
          <g key={`pt-${i}`}>
            <circle
              cx={p.x}
              cy={p.y}
              r="5"
              fill="var(--theme-accent)"
              stroke="var(--card-bg, #fff)"
              strokeWidth="2"
              style={{ transition: 'all 0.85s cubic-bezier(0.4, 0, 0.2, 1)' }}
            />
            <text
              x={p.x}
              y={p.y - 11}
              textAnchor="middle"
              dominantBaseline="auto"
              fill="var(--foreground)"
              className="text-[9px] font-bold tabular-nums"
              opacity={mounted ? 1 : 0}
              style={{ transition: 'opacity 0.5s ease-out' }}
            >
              {p.value}
            </text>
          </g>
        ))}
      </svg>

      {/* Exact values — easy to scan alongside the radar */}
      <div className="mt-1 space-y-2 border-t border-[color:var(--surface-border)] pt-3">
        {TRAITS.map((t, i) => {
          const score = scores[i]!;
          return (
            <div key={t.key} className="flex items-center gap-2.5">
              <span className="w-[5.5rem] shrink-0 text-[11px] font-medium text-subtext" title={t.label}>
                {t.short}
              </span>
              <div className="relative h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-[color:var(--dr-track)]">
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-[color:var(--theme-accent)]"
                  style={{
                    width: mounted ? `${score}%` : '0%',
                    transition: 'width 0.85s cubic-bezier(0.4, 0, 0.2, 1)',
                  }}
                />
                {[25, 50, 75].map((tick) => (
                  <div
                    key={tick}
                    className="absolute top-0 bottom-0 w-px bg-[color:var(--foreground)] opacity-[0.08]"
                    style={{ left: `${tick}%` }}
                  />
                ))}
              </div>
              <span className="w-7 shrink-0 text-right text-[11px] font-bold tabular-nums text-foreground">
                {score}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
