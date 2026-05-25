'use client';

import Link from 'next/link';

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ''}${parts[1]![0] ?? ''}`.toUpperCase();
  }
  return name.trim().slice(0, 2).toUpperCase() || '?';
}

type Props = {
  id: string;
  name: string;
  platform: string;
  tags: string[] | null;
  lastPreview: string | null;
  status: 'Your Turn' | 'Waiting';
  isTrained: boolean;
  onDeleteClick: () => void;
};

export function ProfileListRow({
  id,
  name,
  platform,
  tags,
  lastPreview,
  status,
  isTrained,
  onDeleteClick,
}: Props) {
  const actionNeeded = status === 'Your Turn';

  return (
    <div className="group relative">
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onDeleteClick();
        }}
        className="absolute right-3 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-subtext opacity-0 transition hover:bg-red-500/10 hover:text-red-500 group-hover:opacity-100"
        aria-label={`Delete ${name}`}
      >
        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      <Link
        href={isTrained ? `/chat/${id}` : `/create?id=${id}`}
        className="flex items-center gap-3 px-4 py-3.5 pr-12 transition-colors hover:bg-[color:var(--input-bg)] active:opacity-90"
      >
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-medium text-foreground"
          style={{ backgroundColor: 'var(--input-bg)' }}
        >
          {initials(name)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className="truncate text-sm font-medium text-foreground">{name}</span>
            <span
              className={`shrink-0 text-[10px] font-medium ${actionNeeded ? 'text-[color:var(--theme-accent)]' : 'text-subtext'}`}
            >
              {status}
            </span>
          </span>
          <span className="mt-0.5 block truncate text-xs text-subtext">
            {platform}
            {lastPreview ? ` · ${lastPreview}` : ''}
          </span>
          {tags && tags.length > 0 ? (
            <span className="mt-1.5 flex flex-wrap gap-1">
              {tags.slice(0, 2).map((t) => (
                <span
                  key={t}
                  className="rounded-full border border-[color:var(--surface-border)] px-2 py-0.5 text-[10px] font-medium text-subtext"
                >
                  {t}
                </span>
              ))}
            </span>
          ) : null}
        </span>
      </Link>
    </div>
  );
}
