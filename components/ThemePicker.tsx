'use client';

import type { ThemeId } from '@/lib/theme-context';
import { themes, useTheme } from '@/lib/theme-context';

const ORDER: ThemeId[] = ['instagram-light', 'default', 'instagram-dark'];

function MiniPreview({ id }: { id: ThemeId }) {
  const t = themes[id];
  return (
    <div className="h-20 overflow-hidden rounded-b-lg">
      <div className="h-2.5 w-full" style={{ background: t.navBackground }} />
      <div className="flex h-[calc(100%-10px)] flex-col justify-end gap-1 px-2 pb-2 pt-2" style={{ background: t.appBackground }}>
        <div className="flex justify-end">
          <div className="h-2 w-10 rounded-md" style={{ background: t.sentBubble }} />
        </div>
        <div className="flex justify-start">
          <div className="h-2 w-12 rounded-md" style={{ background: t.receivedBubble }} />
        </div>
      </div>
    </div>
  );
}

export function ThemePicker() {
  const { themeId, setTheme } = useTheme();

  return (
    <div className="mt-6">
      <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-subtext">Personalisation</h2>
      <div className="grid grid-cols-3 gap-2">
        {ORDER.map((id) => {
          const t = themes[id];
          const selected = themeId === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTheme(id)}
              className="overflow-hidden rounded-xl text-left transition"
              style={{
                borderWidth: 2,
                borderStyle: 'solid',
                borderColor: selected ? t.accent : 'transparent',
                background: t.cardBackground,
              }}
            >
              <MiniPreview id={id} />
              <div className="flex items-center justify-between gap-1 px-2 py-2">
                <span className="truncate text-[10px] font-semibold" style={{ color: t.textColor }}>
                  {t.name}
                </span>
                {selected ? (
                  <span className="shrink-0 text-xs" style={{ color: t.accent }}>✓</span>
                ) : null}
              </div>
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-center text-xs text-subtext/60">Your theme is saved automatically</p>
    </div>
  );
}
