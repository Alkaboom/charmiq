'use client';

export type HistoryMessage = {
  id: string;
  their_message: string;
  chosen_response: string | null;
  avatar_used?: string | null;
  created_at: string;
};

type Props = {
  messages: HistoryMessage[];
  characterName?: string;
  onReply?: (messageText: string) => void;
  replyDisabled?: boolean;
};

export function ConversationHistory({ messages, characterName, onReply, replyDisabled }: Props) {
  if (messages.length === 0) return null;

  return (
    <div className="space-y-2">
      {messages.map((m) => (
        <div key={m.id} className="space-y-1.5">
          {/* Her message — LEFT */}
          <div className="flex items-end justify-start gap-2">
            <div className="max-w-[78%]">
              {characterName ? (
                <p className="mb-1 pl-1 text-[10px] font-medium text-subtext/60">{characterName}</p>
              ) : null}
              <div className="rounded-2xl rounded-tl-sm bg-card px-3 py-2">
                <div className="flex items-baseline gap-1">
                  <p className="text-sm text-white">{m.their_message}</p>
                  <span className="shrink-0 text-[9px] text-white/30">
                    {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            </div>
            {onReply ? (
              <ReplyButton
                disabled={replyDisabled}
                onClick={() => onReply(m.their_message)}
                title={m.chosen_response ? 'Generate new replies for this message' : 'Generate replies for this message'}
              />
            ) : null}
          </div>

          {/* His chosen response — RIGHT */}
          {m.chosen_response ? (
            <div className="flex justify-end">
              <div className="max-w-[78%] rounded-2xl rounded-tr-sm bg-accent/15 px-3 py-2">
                <p className="text-sm text-white">{m.chosen_response}</p>
              </div>
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}

function ReplyButton({
  onClick,
  disabled,
  title,
}: {
  onClick: () => void;
  disabled?: boolean;
  title: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={title}
      title={title}
      className="mb-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-accent/30 bg-accent/10 text-accent transition hover:border-accent/60 hover:bg-accent/20 hover:shadow-[0_0_14px_rgba(0,255,127,0.35)] disabled:pointer-events-none disabled:opacity-30"
    >
      <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M11.27 3.77a.75.75 0 011.46 0l.74 2.59a4.5 4.5 0 003.17 3.17l2.59.74a.75.75 0 010 1.46l-2.59.74a4.5 4.5 0 00-3.17 3.17l-.74 2.59a.75.75 0 01-1.46 0l-.74-2.59a4.5 4.5 0 00-3.17-3.17l-2.59-.74a.75.75 0 010-1.46l2.59-.74a4.5 4.5 0 003.17-3.17l.74-2.59z" />
        <path d="M18.75 2.25a.5.5 0 01.96 0l.3 1.04a2 2 0 001.4 1.4l1.04.3a.5.5 0 010 .96l-1.04.3a2 2 0 00-1.4 1.4l-.3 1.04a.5.5 0 01-.96 0l-.3-1.04a2 2 0 00-1.4-1.4l-1.04-.3a.5.5 0 010-.96l1.04-.3a2 2 0 001.4-1.4l.3-1.04z" />
      </svg>
    </button>
  );
}
