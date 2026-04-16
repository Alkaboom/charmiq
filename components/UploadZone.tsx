'use client';

import { useCallback, useRef, useState } from 'react';

type Props = {
  min: number;
  max: number;
  count: number;
  onFilesAdded: (files: File[]) => void | Promise<void>;
  disabled?: boolean;
};

export function UploadZone({ min, max, count, onFilesAdded, disabled }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const handle = useCallback(
    (files: FileList | null) => {
      if (!files?.length) return;
      onFilesAdded(Array.from(files));
    },
    [onFilesAdded]
  );

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => { e.preventDefault(); setDragOver(false); handle(e.dataTransfer.files); }}
      onClick={() => inputRef.current?.click()}
      className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10 transition ${
        dragOver ? 'border-accent bg-accent/5' : 'border-white/10 hover:border-accent/30'
      } ${disabled ? 'pointer-events-none opacity-50' : ''}`}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => handle(e.target.files)}
        disabled={disabled}
      />
      <svg className="h-8 w-8 text-subtext" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
      </svg>
      <p className="mt-3 text-sm text-white">Tap to select screenshots</p>
      <p className="mt-1 text-xs text-subtext">{count}/{max} uploaded (min {min})</p>
    </div>
  );
}
