import { deepReadInitials } from '@/lib/deep-read-ui';

type Props = {
  name: string;
  size?: 'sm' | 'md';
  className?: string;
};

const sizeClass = {
  sm: 'h-10 w-10 text-xs',
  md: 'h-11 w-11 text-sm',
} as const;

export function DeepReadAvatar({ name, size = 'sm', className = '' }: Props) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full bg-[color:var(--input-bg)] font-medium text-foreground ${sizeClass[size]} ${className}`}
    >
      {deepReadInitials(name)}
    </span>
  );
}
