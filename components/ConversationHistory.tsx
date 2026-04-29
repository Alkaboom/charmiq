'use client';

import { useMemo } from 'react';

import { useTheme } from '@/lib/theme-context';

export type HistoryMessage = {
  id: string;
  their_message: string;
  chosen_response: string | null;
  avatar_used?: string | null;
  created_at: string;
};

type Atom = {
  role: 'them' | 'me';
  text: string;
  created_at: string;
};

type Props = {
  messages: HistoryMessage[];
  onReply?: (messageText: string) => void;
  replyDisabled?: boolean;
};

function hexToRgba(hex: string, alpha: number): string {
  const h = hex.replace('#', '');
  if (h.length !== 6) return hex;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function startOfDayMs(d: Date): number {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x.getTime();
}

/** Returns centered timestamp label between atomic messages, or null */
export function formatTimestampDivider(prev: Date | null, curr: Date): string | null {
  if (!prev) return null;

  const diffMs = curr.getTime() - prev.getTime();
  const sameDay = startOfDayMs(curr) === startOfDayMs(prev);

  if (sameDay && diffMs < 60 * 60 * 1000) {
    return null;
  }

  if (sameDay) {
    return curr.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  yesterday.setHours(0, 0, 0, 0);
  const currDay = startOfDayMs(curr);
  if (currDay === yesterday.getTime()) {
    return `Yesterday ${curr.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
  }

  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  if (curr.getTime() > weekAgo) {
    const day = curr.toLocaleDateString([], { weekday: 'short' });
    const time = curr.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    return `${day} ${time}`;
  }

  const datePart = curr.toLocaleDateString([], { month: 'short', day: 'numeric' });
  const timePart = curr.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  return `${datePart}, ${timePart}`;
}

function flatten(messages: HistoryMessage[]): Atom[] {
  const out: Atom[] = [];
  for (const m of messages) {
    out.push({ role: 'them', text: m.their_message, created_at: m.created_at });
    if (m.chosen_response) {
      out.push({ role: 'me', text: m.chosen_response, created_at: m.created_at });
    }
  }
  return out;
}

export function ConversationHistory({ messages, onReply, replyDisabled }: Props) {
  const { theme } = useTheme();

  const atoms = useMemo(() => flatten(messages), [messages]);

  if (atoms.length === 0) return null;

  return (
    <div className="flex flex-col">
      {atoms.map((atom, i) => {
        const prevAtom = i > 0 ? atoms[i - 1] : null;
        const prevDate = prevAtom ? new Date(prevAtom.created_at) : null;
        const currDate = new Date(atom.created_at);
        const divider = formatTimestampDivider(prevDate, currDate);

        const sameRoleChain =
          prevAtom !== null &&
          prevAtom.role === atom.role &&
          divider === null;

        const gapClass =
          i === 0 ? '' : divider ? 'mt-2' : sameRoleChain ? 'mt-0.5' : 'mt-2';

        return (
          <div key={`chat-${i}-${atom.role}-${atom.text.slice(0, 12)}`}>
            {divider ? (
              <p
                className="py-2 text-center text-xs"
                style={{ color: theme.timestampColor }}
              >
                {divider}
              </p>
            ) : null}

            {atom.role === 'them' ? (
              <div className={`flex items-end justify-start gap-2 ${gapClass}`}>
                <div className="max-w-[75%]">
                  <div
                    className="px-4 py-2.5"
                    style={{
                      backgroundColor: theme.receivedBubble,
                      color: theme.receivedText,
                      borderRadius: '18px 18px 18px 4px',
                    }}
                  >
                    <p className="text-sm leading-snug">{atom.text}</p>
                  </div>
                </div>
                {onReply ? (
                  <ReplyButton
                    disabled={replyDisabled}
                    onClick={() => onReply(atom.text)}
                    title="Generate replies for this message"
                    accent={theme.accent}
                  />
                ) : null}
              </div>
            ) : (
              <div className={`flex justify-end ${gapClass}`}>
                <div
                  className="max-w-[75%] px-4 py-2.5"
                  style={{
                    backgroundColor: theme.sentBubble,
                    color: theme.sentText,
                    borderRadius: '18px 18px 4px 18px',
                  }}
                >
                  <p className="text-sm leading-snug">{atom.text}</p>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function ReplyButton({
  onClick,
  disabled,
  title,
  accent,
}: {
  onClick: () => void;
  disabled?: boolean;
  title: string;
  accent: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={title}
      title={title}
      style={{
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: hexToRgba(accent, 0.35),
        backgroundColor: hexToRgba(accent, 0.12),
        color: accent,
      }}
      className="mb-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition hover:brightness-125 disabled:pointer-events-none disabled:opacity-30"
    >
      <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M11.27 3.77a.75.75 0 011.46 0l.74 2.59a4.5 4.5 0 003.17 3.17l2.59.74a.75.75 0 010 1.46l-2.59.74a4.5 4.5 0 00-3.17 3.17l-.74 2.59a.75.75 0 01-1.46 0l-.74-2.59a4.5 4.5 0 00-3.17-3.17l-2.59-.74a.75.75 0 010-1.46l2.59-.74a4.5 4.5 0 003.17-3.17l.74-2.59z" />
        <path d="M18.75 2.25a.5.5 0 01.96 0l.3 1.04a2 2 0 001.4 1.4l1.04.3a.5.5 0 010 .96l-1.04.3a2 2 0 00-1.4 1.4l-.3 1.04a.5.5 0 01-.96 0l-.3-1.04a2 2 0 00-1.4-1.4l-1.04-.3a.5.5 0 010-.96l1.04-.3a2 2 0 001.4-1.4l.3-1.04z" />
      </svg>
    </button>
  );
}
