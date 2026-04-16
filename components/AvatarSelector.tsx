'use client';

import { AVATARS, type AvatarId, AVATAR_IDS } from '@/constants/avatars';

type Props = {
  value: AvatarId;
  onChange: (id: AvatarId) => void;
  disabled?: boolean;
};

export function AvatarSelector({ value, onChange, disabled }: Props) {
  return (
    <div className="flex flex-wrap gap-2">
      {AVATAR_IDS.map((aid) => {
        const a = AVATARS[aid];
        const active = value === aid;
        return (
          <button
            key={aid}
            type="button"
            disabled={disabled}
            onClick={() => onChange(aid)}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition disabled:opacity-50 ${
              active
                ? 'bg-accent text-black shadow-glow-sm'
                : 'border border-white/10 text-subtext hover:border-accent/30 hover:text-white'
            }`}
          >
            {a.displayName}
          </button>
        );
      })}
    </div>
  );
}
