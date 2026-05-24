'use client';

import { useTheme } from '@/lib/theme-context';

import { useViewMode } from './ViewModeProvider';

type ViewToggleProps = {
  variant?: 'sidebar' | 'floating';
};

export function ViewToggle({ variant = 'floating' }: ViewToggleProps) {
  const { mode, toggle } = useViewMode();
  const { theme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggle}
      className={`flex items-center gap-0.5 rounded-full p-1 ${
        variant === 'sidebar' ? 'border border-white/10 bg-black/40' : 'border border-white/10 bg-card shadow-lg'
      }`}
      aria-label={`Switch to ${mode === 'mobile' ? 'desktop' : 'mobile'} view`}
      title={mode === 'mobile' ? 'Switch to desktop layout' : 'Switch to phone layout'}
    >
      <span
        className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
          mode === 'mobile' ? 'text-black' : 'text-subtext'
        }`}
        style={mode === 'mobile' ? { backgroundColor: theme.accent } : undefined}
      >
        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
        </svg>
      </span>
      <span
        className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
          mode === 'desktop' ? 'text-black' : 'text-subtext'
        }`}
        style={mode === 'desktop' ? { backgroundColor: theme.accent } : undefined}
      >
        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      </span>
    </button>
  );
}
