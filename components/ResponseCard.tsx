'use client';

import { useEffect, useRef, useState } from 'react';

import { useTheme } from '@/lib/theme-context';

type Props = {
  label: string;
  text: string;
  strategy?: string;
  selected?: boolean;
  onSelect: () => void;
  /** Server `isAdmin` — copy icon vs tap-to-edit vs strategy tap-to-use */
  secretAdminEdit?: boolean;
  onAdminBodyChange?: (next: string) => void;
};

export function ResponseCard({
  label,
  text,
  strategy,
  selected,
  onSelect,
  secretAdminEdit,
  onAdminBodyChange,
}: Props) {
  const { theme } = useTheme();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(text);
  const taRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!editing) setDraft(text);
  }, [text, editing]);

  useEffect(() => {
    if (editing && taRef.current) {
      taRef.current.focus();
      taRef.current.select();
    }
  }, [editing]);

  const commitEdit = () => {
    const next = draft.trim();
    setEditing(false);
    onAdminBodyChange?.(next);
  };

  const textStyle = { color: theme.textColor } as const;

  const cardStyle = {
    backgroundColor: selected ? `${theme.accent}18` : theme.replyCardBackground,
    borderColor: selected ? theme.accent : theme.replyCardBorder,
    color: theme.textColor,
    boxShadow: selected ? `0 0 12px ${theme.accent}22` : undefined,
  } as const;

  const copyIcon = (
    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
    </svg>
  );

  if (secretAdminEdit) {
    return (
      <div className="w-full rounded-2xl border p-4 text-left transition" style={cardStyle}>
        <div className="flex items-start justify-between gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: theme.subtextColor }}>
            {label}
          </span>
          <button
            type="button"
            className="shrink-0 rounded-md p-1 transition hover:opacity-90"
            style={{ color: theme.subtextColor }}
            aria-label={`Copy ${label}`}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              void navigator.clipboard.writeText(text);
            }}
          >
            {copyIcon}
          </button>
        </div>

        <div
          role="presentation"
          className={`mt-2 min-h-[1.25rem] ${!editing ? 'cursor-text' : ''}`}
          onClick={(e) => {
            if (editing) return;
            if (e.shiftKey) {
              onSelect();
              return;
            }
            setDraft(text);
            setEditing(true);
          }}
        >
          {editing ? (
            <textarea
              ref={taRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={() => commitEdit()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  (e.target as HTMLTextAreaElement).blur();
                }
              }}
              rows={Math.min(14, Math.max(3, draft.split('\n').length + 1))}
              className="w-full resize-none border-none bg-transparent p-0 text-sm leading-relaxed outline-none"
              style={textStyle}
              aria-label={`Edit ${label}`}
            />
          ) : (
            <p className="text-sm leading-relaxed" style={textStyle}>
              {text}
            </p>
          )}
        </div>

        {strategy ? (
          <button
            type="button"
            className="mt-2 w-full cursor-pointer text-left text-[10px] italic outline-none transition hover:brightness-110"
            style={{ color: theme.subtextColor }}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (editing) return;
              onSelect();
            }}
          >
            {strategy}
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <button type="button" onClick={onSelect} className="w-full rounded-2xl border p-4 text-left transition" style={cardStyle}>
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: theme.subtextColor }}>
          {label}
        </span>
        {copyIcon}
      </div>
      <p className="mt-2 text-sm leading-relaxed" style={textStyle}>
        {text}
      </p>
      {strategy ? (
        <p className="mt-2 text-[10px] italic" style={{ color: theme.subtextColor }}>
          {strategy}
        </p>
      ) : null}
    </button>
  );
}
