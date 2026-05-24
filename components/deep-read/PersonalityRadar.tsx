'use client';

import { useEffect, useState } from 'react';

import type { Personality } from '@/types/deep-read';

const TRAITS: { key: keyof Omit<Personality, 'summary'>; label: string }[] = [
  { key: 'openness', label: 'Openness' },
  { key: 'conscientiousness', label: 'Conscientiousness' },
  { key: 'extraversion', label: 'Extraversion' },
  { key: 'agreeableness', label: 'Agreeableness' },
  { key: 'emotional_availability', label: 'Emotional Availability' },
];

type Props = { personality: Personality };

function polar(cx: number, cy: number, r: number, angleRad: number) {
  return { x: cx + r * Math.cos(angleRad), y: cy + r * Math.sin(angleRad) };
}

export function PersonalityRadar({ personality }: Props) {
  const [mounted, setMounted] = useState(false);
  const cx = 150;
  const cy = 150;
  const maxR = 100;
  const n = TRAITS.length;

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 50);
    return () => clearTimeout(t);
  }, []);

  const values = TRAITS.map((t) => (mounted ? personality[t.key] / 100 : 0));
  const points = values.map((v, i) => {
    const angle = (i * 72 - 90) * (Math.PI / 180);
    return polar(cx, cy, maxR * v, angle);
  });
  const polygon = points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <div>
      <svg viewBox="0 0 300 300" className="mx-auto h-64 w-full max-w-sm">
        {[0.25, 0.5, 0.75, 1].map((s) => (
          <polygon
            key={s}
            points={TRAITS.map((_, i) => {
              const angle = (i * 72 - 90) * (Math.PI / 180);
              const p = polar(cx, cy, maxR * s, angle);
              return `${p.x},${p.y}`;
            }).join(' ')}
            fill="none"
            stroke="rgba(255,255,255,0.05)"
            strokeWidth="1"
          />
        ))}
        {TRAITS.map((t, i) => {
          const angle = (i * 72 - 90) * (Math.PI / 180);
          const p = polar(cx, cy, maxR, angle);
          return (
            <g key={t.key}>
              <line x1={cx} y1={cy} x2={p.x} y2={p.y} stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
              <text
                x={polar(cx, cy, maxR + 18, angle).x}
                y={polar(cx, cy, maxR + 18, angle).y}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-white/50 text-[10px]"
              >
                {t.label.split(' ')[0]}
              </text>
            </g>
          );
        })}
        <polygon
          points={polygon}
          fill="rgba(124,58,237,0.2)"
          stroke="#7C3AED"
          strokeWidth="2"
          style={{ transition: 'all 0.8s ease-out' }}
        />
      </svg>
    </div>
  );
}
