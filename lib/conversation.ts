export type MessageRow = {
  id: string;
  their_message: string;
  chosen_response: string | null;
  created_at: string;
};

/**
 * Full conversation history for the AI: each past exchange is
 * user = their message, assistant = the reply the user chose.
 * Incomplete rows (no chosen_response yet) are omitted — the current
 * turn is supplied separately to the generator.
 */
export function messageRowsToHistoryPairs(
  messages: MessageRow[]
): Array<{ role: 'user' | 'assistant'; content: string }> {
  const out: Array<{ role: 'user' | 'assistant'; content: string }> = [];
  for (const m of messages) {
    if (!m.chosen_response) continue;
    out.push({ role: 'user', content: m.their_message });
    out.push({ role: 'assistant', content: m.chosen_response });
  }
  return out;
}
