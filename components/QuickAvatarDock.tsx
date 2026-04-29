'use client';

import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { toast } from 'sonner';

import { AVATARS, QUICK_BAR_AVATAR_IDS, type AvatarId } from '@/constants/avatars';
import type { PlanTier } from '@/constants/plans';
import { useTheme, type ThemeTokens } from '@/lib/theme-context';

function isFreakVoice(aid: AvatarId): boolean {
  return aid === 'freak' || aid === 'freak20';
}

/** Instagram Light voice row — gray pills; Freak gets warm tint + gray label text */
function voiceDockButtonStyle(theme: ThemeTokens, aid: AvatarId, active: boolean): CSSProperties | undefined {
  if (!theme.voicePillInactiveBg) return undefined;
  if (isFreakVoice(aid)) {
    return {
      backgroundColor: active ? theme.voiceFreakActiveBg : theme.voiceFreakBg,
      borderColor: active ? theme.voiceFreakActiveBorder : theme.voiceFreakBorder,
      color: active ? theme.voiceFreakActiveText : theme.voiceFreakText,
    };
  }
  return {
    backgroundColor: active ? theme.voicePillActiveBg : theme.voicePillInactiveBg,
    borderColor: active ? theme.voicePillActiveBorder : theme.voicePillInactiveBorder,
    color: active ? theme.voicePillActiveText : theme.voicePillInactiveText,
  };
}

function pickerRowSurface(theme: ThemeTokens, aid: AvatarId, selected: boolean): CSSProperties | undefined {
  if (!theme.voicePillInactiveBg) return undefined;
  if (isFreakVoice(aid)) {
    return {
      backgroundColor: selected ? theme.voiceFreakActiveBg : theme.voiceFreakBg,
      borderColor: selected ? theme.voiceFreakActiveBorder : theme.voiceFreakBorder,
    };
  }
  return {
    backgroundColor: selected ? theme.voicePillActiveBg : theme.cardBackground,
    borderColor: selected ? theme.voicePillActiveBorder : 'rgba(0,0,0,0.08)',
  };
}

const STORAGE_KEY = 'charmiq_quick_bar_v1';
const DEFAULT_SLOTS: [AvatarId, AvatarId, AvatarId, AvatarId] = [
  'charmer',
  'romantic',
  'smooth',
  'freak',
];

type Props = {
  value: AvatarId;
  onChange: (id: AvatarId) => void;
  /** Effective plan (include dev preview override from parent if any) */
  plan: PlanTier;
  /** Admin email — full access */
  isAdmin?: boolean;
  disabled?: boolean;
};

export function getQuickBarSlots(): [AvatarId, AvatarId, AvatarId, AvatarId] {
  if (typeof window === 'undefined') return DEFAULT_SLOTS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SLOTS;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length !== 4) return DEFAULT_SLOTS;
    const next: AvatarId[] = [];
    for (const x of parsed) {
      if (typeof x === 'string' && QUICK_BAR_AVATAR_IDS.includes(x as AvatarId)) {
        if (!next.includes(x as AvatarId)) {
          next.push(x as AvatarId);
        }
      }
    }
    if (next.length < 1) {
      return DEFAULT_SLOTS;
    }
    return buildFourUniqueSlots(next);
  } catch {
    return DEFAULT_SLOTS;
  }
}

function writeSlots(s: [AvatarId, AvatarId, AvatarId, AvatarId]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch { /* */ }
}

/** Four distinct voice slots; pad from DEFAULT_SLOTS when fewer than 4 are picked. */
function buildFourUniqueSlots(picked: AvatarId[]): [AvatarId, AvatarId, AvatarId, AvatarId] {
  const out: AvatarId[] = [];
  for (const id of picked) {
    if (!out.includes(id) && out.length < 4) {
      out.push(id);
    }
  }
  for (const d of DEFAULT_SLOTS) {
    if (out.length >= 4) break;
    if (!out.includes(d)) {
      out.push(d);
    }
  }
  while (out.length < 4) {
    out.push(out[out.length - 1]!);
  }
  return [out[0]!, out[1]!, out[2]!, out[3]!];
}

function sanitizeSlots(
  s: [AvatarId, AvatarId, AvatarId, AvatarId],
  allowFreak20: boolean,
): [AvatarId, AvatarId, AvatarId, AvatarId] {
  if (allowFreak20) return s;
  const next = s.map((x) => (x === 'freak20' ? 'freak' : x)) as [AvatarId, AvatarId, AvatarId, AvatarId];
  if (JSON.stringify(next) !== JSON.stringify(s)) writeSlots(next);
  return next;
}

export function QuickAvatarDock({ value, onChange, plan, isAdmin, disabled }: Props) {
  const { theme } = useTheme();
  const voiceLight = Boolean(theme.voicePillInactiveBg);
  const canUseFreak20 = plan === 'elite' || isAdmin === true;

  const [slots, setSlots] = useState<[AvatarId, AvatarId, AvatarId, AvatarId]>(DEFAULT_SLOTS);
  const [picker, setPicker] = useState(false);
  const [draft, setDraft] = useState<Set<AvatarId>>(new Set(DEFAULT_SLOTS));

  useEffect(() => {
    setSlots(sanitizeSlots(getQuickBarSlots(), canUseFreak20));
  }, [canUseFreak20]);

  useEffect(() => {
    if (value === 'freak20' && !canUseFreak20) onChange('freak');
  }, [value, canUseFreak20, onChange]);

  useEffect(() => {
    if (picker) {
      setDraft(new Set(sanitizeSlots(getQuickBarSlots(), canUseFreak20)));
    }
  }, [picker, canUseFreak20]);

  const openPicker = useCallback(() => {
    if (disabled) return;
    setPicker(true);
  }, [disabled]);

  const toggleDraft = (id: AvatarId) => {
    if (id === 'freak20' && !canUseFreak20) {
      toast.error('Freak 2.0 is Elite only.');
      return;
    }
    setDraft((prev) => {
      const n = new Set(prev);
      if (n.has(id)) {
        if (n.size <= 1) return n;
        n.delete(id);
        return n;
      }
      if (n.size >= 4) {
        // swap: remove first, add new
        const first = Array.from(n)[0]!;
        n.delete(first);
        n.add(id);
        return n;
      }
      n.add(id);
      return n;
    });
  };

  const savePicker = () => {
    if (draft.size < 1) {
      toast.error('Select at least 1 avatar.');
      return;
    }
    const list = buildFourUniqueSlots(Array.from(draft));
    setSlots(list);
    writeSlots(list);
    if (!list.includes(value)) {
      onChange(list[0]!);
    }
    setPicker(false);
  };

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-subtext">Voice</p>
        <div className="flex flex-1 items-center justify-end gap-1.5">
          {slots.map((aid, i) => {
            const a = AVATARS[aid];
            const active = value === aid;
            const lockedFreak = aid === 'freak20' && !canUseFreak20;
            const dockStyle =
              voiceLight && !lockedFreak
                ? voiceDockButtonStyle(theme, aid, active)
                : lockedFreak && voiceLight
                  ? {
                      backgroundColor: theme.cardBackground,
                      borderColor: 'rgba(0,0,0,0.06)',
                      color: theme.subtextColor,
                      opacity: 0.55,
                    }
                  : undefined;
            const dockClass =
              voiceLight && dockStyle
                ? 'relative flex h-8 shrink-0 items-center justify-center rounded-full border border-solid px-2.5 text-[9px] font-bold whitespace-nowrap transition disabled:opacity-50'
                : `relative flex h-8 shrink-0 items-center justify-center rounded-full border px-2.5 text-[9px] font-bold whitespace-nowrap transition disabled:opacity-50 ${
                    active
                      ? 'border-violet bg-[#1a1025] text-violet'
                      : lockedFreak
                        ? 'border-white/5 bg-white/[0.03] text-subtext/40'
                        : 'border-white/10 text-subtext hover:border-violet/30 hover:text-white'
                  }`;
            return (
              <button
                key={`${i}-${aid}`}
                type="button"
                disabled={disabled}
                style={dockStyle}
                onClick={() => {
                  if (lockedFreak) {
                    toast.error('Upgrade to Elite to use Freak 2.0');
                    return;
                  }
                  onChange(aid);
                }}
                title={a.styleLabel + (aid === 'freak20' && a.inDev ? ' (In dev)' : '')}
                className={dockClass}
              >
                {a.displayName}
                {active ? (
                  <span
                    className={`absolute -bottom-0.5 left-1/2 h-0.5 w-4 -translate-x-1/2 rounded-full ${
                      voiceLight ? 'bg-[color:var(--theme-accent)]' : 'bg-violet'
                    }`}
                  />
                ) : null}
              </button>
            );
          })}

          <button
            type="button"
            disabled={disabled}
            onClick={openPicker}
            aria-label="Change loadout"
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-dashed text-subtext transition disabled:opacity-50 ${
              voiceLight
                ? 'border-black/15 hover:border-[color:var(--theme-accent)] hover:text-[color:var(--theme-accent)]'
                : 'border-white/15 hover:border-violet/40 hover:text-violet'
            }`}
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14M5 12h14" />
            </svg>
          </button>
        </div>
      </div>

      {picker ? (
        <div
          className={`fixed inset-0 z-[60] flex items-end justify-center backdrop-blur-sm ${
            voiceLight ? 'bg-black/35' : 'bg-black/70'
          }`}
          onClick={() => setPicker(false)}
        >
          <div
            className={`animate-slide-up w-full max-w-lg rounded-t-3xl border bg-card p-5 pb-8 shadow-2xl ${
              voiceLight ? 'border-black/10' : 'border-white/10'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header with X */}
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h3 className={`text-base font-semibold ${voiceLight ? 'text-foreground' : 'text-white'}`}>
                  Your 4-voice loadout
                </h3>
                <p className="mt-0.5 text-xs text-subtext">Select up to 4 — they appear as quick-picks below.</p>
              </div>
              <button
                type="button"
                onClick={() => setPicker(false)}
                aria-label="Close"
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-subtext transition ${
                  voiceLight
                    ? 'border-black/10 hover:border-black/20 hover:text-foreground'
                    : 'border-white/10 hover:border-white/20 hover:text-white'
                }`}
              >
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-2">
              {QUICK_BAR_AVATAR_IDS.map((aid) => {
                const a = AVATARS[aid];
                const el = aid === 'freak20' && !canUseFreak20;
                const on = draft.has(aid);
                const rowSurface = pickerRowSurface(theme, aid, on);
                return (
                  <button
                    key={aid}
                    type="button"
                    onClick={() => (el ? toast.error('Elite only') : toggleDraft(aid))}
                    style={rowSurface}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                      voiceLight && rowSurface
                        ? 'border-solid'
                        : on
                          ? 'border-violet bg-[#1a1025]'
                          : 'border-white/[0.06] bg-background/50 hover:border-violet/25'
                    } ${el ? 'opacity-50' : ''}`}
                  >
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-semibold ${
                          voiceLight
                            ? on
                              ? 'text-[color:var(--theme-accent)]'
                              : 'text-foreground'
                            : on
                              ? 'text-violet'
                              : 'text-white'
                        }`}
                      >
                        {a.displayName}
                      </p>
                      <p className="text-[11px] text-subtext">{a.description}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {a.inDev ? (
                        <span className="rounded-full bg-amber-400/10 px-2 py-0.5 text-[9px] font-bold uppercase text-amber-400">In dev</span>
                      ) : null}
                      {el ? <span className="text-[10px] text-subtext">Elite</span> : null}
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                          voiceLight && on
                            ? 'border-[color:var(--theme-accent)] bg-[color:var(--theme-accent)]'
                            : on
                              ? 'border-violet bg-violet'
                              : voiceLight
                                ? 'border-black/15'
                                : 'border-white/20'
                        }`}
                      >
                        {on ? <span className="h-2 w-2 rounded-sm bg-white" /> : null}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-4">
              <button
                type="button"
                onClick={savePicker}
                style={{ backgroundColor: theme.accent }}
                className={`w-full rounded-xl py-3 text-sm font-bold ${voiceLight ? 'text-white' : 'text-black'}`}
              >
                Save Loadout
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
