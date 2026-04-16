'use client';

type Props = {
  label: string;
  text: string;
  strategy?: string;
  selected?: boolean;
  onSelect: () => void;
};

export function ResponseCard({ label, text, strategy, selected, onSelect }: Props) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full rounded-2xl border p-4 text-left transition ${
        selected
          ? 'border-accent bg-accent/10 shadow-glow-sm'
          : 'border-white/5 bg-card hover:border-accent/30'
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-subtext">{label}</span>
        <svg className="h-3.5 w-3.5 text-subtext" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-white">{text}</p>
      {strategy ? <p className="mt-2 text-[10px] text-subtext italic">{strategy}</p> : null}
    </button>
  );
}
