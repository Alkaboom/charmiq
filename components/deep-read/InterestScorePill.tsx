import { interestScorePillClass } from '@/lib/deep-read-tier';

type Props = {
  score: number;
  size?: 'sm' | 'md';
  className?: string;
};

const sizeClass = {
  sm: 'px-2 py-0.5 text-[10px]',
  md: 'px-2.5 py-1 text-xs',
} as const;

export function InterestScorePill({ score, size = 'sm', className = '' }: Props) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border font-semibold tabular-nums ${sizeClass[size]} ${interestScorePillClass(score)} ${className}`}
    >
      {score}%
    </span>
  );
}
