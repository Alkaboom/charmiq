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
};

export function ConversationHistory({ messages, characterName }: Props) {
  if (messages.length === 0) return null;

  return (
    <div className="space-y-4">
      {messages.map((m) => (
        <div key={m.id} className="space-y-2">
          {/* Her message — LEFT */}
          <div className="flex justify-start">
            <div className="max-w-[78%]">
              {characterName ? (
                <p className="mb-1 pl-1 text-[10px] font-medium text-subtext/60">{characterName}</p>
              ) : null}
              <div className="rounded-2xl rounded-tl-sm bg-card px-4 py-2.5">
                <p className="text-sm text-white">{m.their_message}</p>
                <p className="mt-1 text-[10px] text-subtext/40">
                  {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          </div>

          {/* His chosen response — RIGHT */}
          {m.chosen_response ? (
            <div className="flex justify-end">
              <div className="max-w-[78%] rounded-2xl rounded-tr-sm bg-accent/15 px-4 py-2.5">
                <p className="text-sm text-white">{m.chosen_response}</p>
              </div>
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}
