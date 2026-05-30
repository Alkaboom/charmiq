'use client';

import { useMemo, useState } from 'react';

type Props = {
  labels: string[];
  dates: string[];
  values: number[];
  color: string;
  height?: number;
  gradientId?: string;
};

function smoothPath(points: { x: number; y: number }[]): string {
  if (points.length < 2) return '';
  if (points.length === 2) {
    return `M ${points[0]!.x} ${points[0]!.y} L ${points[1]!.x} ${points[1]!.y}`;
  }
  let d = `M ${points[0]!.x} ${points[0]!.y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i]!;
    const p1 = points[i + 1]!;
    const mx = (p0.x + p1.x) / 2;
    d += ` C ${mx} ${p0.y}, ${mx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export function AdminLineChart({
  labels,
  dates,
  values,
  color,
  height = 200,
  gradientId = 'adminLineFill',
}: Props) {
  const [hover, setHover] = useState<number | null>(null);

  const pad = { top: 16, right: 12, bottom: 28, left: 36 };
  const width = 600;
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const { max, points, linePath, areaPath } = useMemo(() => {
    const m = Math.max(1, ...values);
    const pts = values.map((v, i) => {
      const x = pad.left + (values.length <= 1 ? innerW / 2 : (i / (values.length - 1)) * innerW);
      const y = pad.top + innerH - (v / m) * innerH;
      return { x, y, v, i };
    });
    const line = smoothPath(pts);
    const area =
      pts.length > 0
        ? `${line} L ${pts[pts.length - 1]!.x} ${pad.top + innerH} L ${pts[0]!.x} ${pad.top + innerH} Z`
        : '';
    return { max: m, points: pts, linePath: line, areaPath: area };
  }, [values, innerW, innerH, pad.left, pad.top]);

  const yTicks = useMemo(() => {
    const steps = 4;
    return Array.from({ length: steps + 1 }, (_, i) => Math.round((max * (steps - i)) / steps));
  }, [max]);

  function onMove(clientX: number, rect: DOMRect) {
    const x = ((clientX - rect.left) / rect.width) * width;
    let best = 0;
    let bestDist = Infinity;
    points.forEach((p) => {
      const d = Math.abs(p.x - x);
      if (d < bestDist) {
        bestDist = d;
        best = p.i;
      }
    });
    setHover(best);
  }

  const hi = hover !== null ? points[hover] : null;
  const peakIdx =
    values.length > 0
      ? values.reduce((best, v, i) => (v > (values[best] ?? 0) ? i : best), 0)
      : null;
  const peak = peakIdx !== null ? { i: peakIdx, v: values[peakIdx] ?? 0 } : null;

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full touch-none"
        role="img"
        aria-label="Line chart"
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => onMove(e.clientX, e.currentTarget.getBoundingClientRect())}
        onTouchStart={(e) => {
          const t = e.touches[0];
          if (t) onMove(t.clientX, e.currentTarget.getBoundingClientRect());
        }}
        onTouchMove={(e) => {
          const t = e.touches[0];
          if (t) onMove(t.clientX, e.currentTarget.getBoundingClientRect());
        }}
        onTouchEnd={() => setHover(null)}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.35" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>

        {yTicks.map((tick, i) => {
          const y = pad.top + (i / yTicks.length) * innerH;
          return (
            <g key={tick}>
              <line x1={pad.left} y1={y} x2={width - pad.right} y2={y} stroke="rgba(255,255,255,0.06)" />
              <text
                x={pad.left - 6}
                y={y + 3}
                textAnchor="end"
                className="fill-subtext"
                style={{ fontSize: 9 }}
              >
                {tick}
              </text>
            </g>
          );
        })}

        {areaPath ? <path d={areaPath} fill={`url(#${gradientId})`} /> : null}
        {linePath ? (
          <path d={linePath} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" />
        ) : null}

        {points.map((p) => (
          <circle
            key={p.i}
            cx={p.x}
            cy={p.y}
            r={hover === p.i ? 5 : 3}
            fill={hover === p.i ? color : '#0A0A0F'}
            stroke={color}
            strokeWidth={2}
          />
        ))}

        {hi ? (
          <line
            x1={hi.x}
            y1={pad.top}
            x2={hi.x}
            y2={pad.top + innerH}
            stroke="rgba(255,255,255,0.15)"
            strokeDasharray="4 4"
          />
        ) : null}
      </svg>

      {hi ? (
        <div
          className="pointer-events-none absolute z-10 rounded-lg border border-white/10 bg-card px-3 py-2 shadow-lg"
          style={{
            left: `${(hi.x / width) * 100}%`,
            top: 8,
            transform: 'translateX(-50%)',
          }}
        >
          <p className="font-sans text-[10px] text-subtext">{dates[hi.i] ?? labels[hi.i]}</p>
          <p className="font-display text-sm font-semibold tabular-nums text-foreground">{hi.v}</p>
        </div>
      ) : null}

      <div className="mt-1 flex justify-between font-sans text-[9px] text-subtext">
        <span>{labels[0]}</span>
        {labels.length > 2 ? <span>{labels[Math.floor(labels.length / 2)]}</span> : null}
        <span>{labels[labels.length - 1]}</span>
      </div>

      {peak && peak.v > 0 ? (
        <p className="mt-2 font-sans text-[10px] text-subtext">
          Peak day: <span className="text-foreground">{labels[peak.i]}</span> ({peak.v})
        </p>
      ) : null}
    </div>
  );
}
