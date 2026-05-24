'use client';

import { useEffect, useState } from 'react';

const STATUS_LINES = [
  'Reading their texting patterns and rhythm…',
  'Analyzing response timing and effort…',
  'Mapping personality traits…',
  'Checking green flags and red flags…',
  'Detecting manipulation patterns…',
  'Reading between the lines…',
  'Measuring attachment style…',
  'Calculating interest level…',
  'Mapping the power dynamic…',
  'Tracking momentum over time…',
  'Planning your next move…',
  'Building your Deep Read…',
];

type Props = {
  subjectName?: string;
};

export function DeepReadAnalyzingScreen({ subjectName }: Props) {
  const [lineIndex, setLineIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setLineIndex((i) => (i + 1) % STATUS_LINES.length);
    }, 1200);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="fixed inset-0 z-[80] flex flex-col items-center justify-center bg-[#0a0a0a] px-8 text-center">
      <div className="relative h-20 w-20">
        <div className="absolute inset-0 animate-ping rounded-full bg-violet/20" />
        <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-violet/15 shadow-glow-violet">
          <span className="text-3xl">🔥</span>
        </div>
      </div>

      <p className="mt-8 text-lg font-bold text-white">
        {subjectName ? `Reading ${subjectName}…` : 'Building your Deep Read…'}
      </p>

      <p className="mt-3 max-w-xs text-sm font-medium text-violet transition-opacity duration-300">
        {STATUS_LINES[lineIndex]}
      </p>
    </div>
  );
}
