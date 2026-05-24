'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

import { DEFAULT_CHAR_EMOJI, getCharEmojiFromStorage } from '@/lib/character-emoji';

type Props = {
  id: string;
  name: string;
  platform: string;
  tags: string[] | null;
  lastPreview: string | null;
  status: 'Your Turn' | 'Waiting';
  selectedAvatarId: string;
  isTrained: boolean;
  trainingScreenshotCount: number | null;
  lastTrainedAt: string | null;
  personalitySummary: string | null;
  onDeleteClick: () => void;
};

const GRADIENTS = [
  'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
  'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
  'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
  'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
  'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)',
  'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
  'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)',
];

function getAvatarGradient(name: string): string {
  return GRADIENTS[name.charCodeAt(0) % GRADIENTS.length];
}

export function CharacterCard({
  id,
  name,
  platform,
  tags,
  lastPreview,
  status,
  isTrained,
  onDeleteClick,
}: Props) {
  const [emoji, setEmoji] = useState(DEFAULT_CHAR_EMOJI);
  useEffect(() => {
    setEmoji(getCharEmojiFromStorage(id));
  }, [id]);

  return (
    <div className="group relative rounded-2xl border border-white/[0.06] bg-card shadow-card transition hover:border-violet/30 hover:shadow-glow-violet-sm">
      <button
        type="button"
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); onDeleteClick(); }}
        className="absolute right-2 top-2 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-white/5 text-subtext opacity-0 transition hover:bg-red-500/20 hover:text-red-400 group-hover:opacity-100"
        aria-label={`Delete ${name}`}
      >
        <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      <Link href={isTrained ? `/chat/${id}` : `/create?id=${id}`} className="block p-4">
        <div
          className="flex h-10 w-10 items-center justify-center rounded-full text-2xl leading-none"
          style={{ background: getAvatarGradient(name) }}
        >
          {emoji}
        </div>
        <p className="mt-3 text-sm font-semibold text-foreground truncate">{name}</p>
        <p className="text-xs text-subtext">{platform}</p>
        {tags && tags.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-1">
            {tags.slice(0, 2).map((t) => (
              <span key={t} className="rounded-full bg-violet/10 px-2 py-0.5 text-[10px] text-violet">{t}</span>
            ))}
          </div>
        ) : null}
        {lastPreview ? <p className="mt-2 text-xs text-subtext/60 line-clamp-2">{lastPreview}</p> : null}
        <div className="mt-3 flex items-center gap-1.5">
          {/* "Your Turn" stays green — it's the key action indicator */}
          <div className={`h-1.5 w-1.5 rounded-full ${status === 'Your Turn' ? 'bg-accent' : 'bg-subtext/40'}`} />
          <span className={`text-[10px] ${status === 'Your Turn' ? 'text-accent' : 'text-subtext'}`}>{status}</span>
        </div>
      </Link>
    </div>
  );
}
