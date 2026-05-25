'use client';

import { useState } from 'react';
import { toast } from 'sonner';

import { DASHBOARD_LIST, DASHBOARD_LIST_DIVIDE, DASHBOARD_SECTION_LABEL } from '@/lib/dashboard-ui';

export type TrainingCharacter = {
  id: string;
  name: string;
  is_trained: boolean;
  last_trained_at: string | null;
  training_screenshot_count: number | null;
  personality_notes: string | null;
};

type Props = {
  characters: TrainingCharacter[];
  onRetrained: () => void;
  onDeleteRequest: (c: TrainingCharacter) => void;
};

export function TrainingStatus({ characters, onRetrained, onDeleteRequest }: Props) {
  const [retraining, setRetraining] = useState<string | null>(null);

  const needsTraining = characters.filter((c) => !c.is_trained);
  if (needsTraining.length === 0) return null;

  async function retrain(id: string) {
    setRetraining(id);
    try {
      const res = await fetch('/api/train', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ characterId: id }),
      });
      if (!res.ok) throw new Error('Training failed');
      toast.success('Re-training complete');
      onRetrained();
    } catch {
      toast.error('Training failed. Try again.');
    } finally {
      setRetraining(null);
    }
  }

  return (
    <section className="mt-10">
      <h3 className={DASHBOARD_SECTION_LABEL}>Needs training</h3>
      <div className={`mt-2 ${DASHBOARD_LIST} ${DASHBOARD_LIST_DIVIDE}`}>
        {needsTraining.map((c) => (
          <div key={c.id} className="flex items-center justify-between gap-3 px-4 py-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <div className="h-2 w-2 shrink-0 rounded-full bg-amber-500/80" />
              <span className="truncate text-sm font-medium text-foreground">{c.name}</span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                disabled={retraining === c.id}
                onClick={() => void retrain(c.id)}
                className="rounded-lg border border-[color:var(--surface-border)] px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-[color:var(--input-bg)] disabled:opacity-50"
              >
                {retraining === c.id ? 'Training…' : 'Retrain'}
              </button>
              <button
                type="button"
                onClick={() => onDeleteRequest(c)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-subtext transition hover:bg-red-500/10 hover:text-red-500"
                aria-label={`Delete ${c.name}`}
              >
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
