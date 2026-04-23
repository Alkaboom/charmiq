'use client';

import { useEffect, useState } from 'react';

import {
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import Image from 'next/image';

import { ScreenshotLightbox } from '@/components/ScreenshotLightbox';

export type ScreenshotItem = { path: string; preview: string };

type Props = {
  items: ScreenshotItem[];
  onReorder: (items: ScreenshotItem[]) => void;
  /** Optional: remove a screenshot (DB + storage handled by parent). */
  onRemove?: (index: number) => void;
};

function DragHandleIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="text-white drop-shadow-md"
      aria-hidden
    >
      <path
        d="M9 6h2v2H9V6zm4 0h2v2h-2V6zM9 11h2v2H9v-2zm4 0h2v2h-2v-2zM9 16h2v2H9v-2zm4 0h2v2h-2v-2z"
        fill="currentColor"
      />
    </svg>
  );
}

function SortableThumbnail({
  item,
  index,
  onImageClick,
  onRemove,
}: {
  item: ScreenshotItem;
  index: number;
  onImageClick: (index: number) => void;
  onRemove?: (index: number) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.path,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`relative aspect-square overflow-hidden rounded-lg border border-white/10 bg-card ${
        isDragging ? 'z-20 scale-[1.02] shadow-glow ring-2 ring-accent/60' : ''
      }`}
    >
      {item.preview ? (
        <button
          type="button"
          className="absolute inset-0 z-[1] cursor-zoom-in"
          onClick={() => onImageClick(index)}
          aria-label={`View screenshot ${index + 1} full size`}
        >
          <Image
            src={item.preview}
            alt=""
            fill
            className="pointer-events-none object-cover"
            unoptimized
            sizes="(max-width: 640px) 33vw, 25vw"
          />
        </button>
      ) : null}
      {onRemove ? (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onRemove(index);
          }}
          className="absolute right-1 top-1 z-[4] flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-black/70 text-white shadow-md transition hover:border-red-400/60 hover:bg-red-500/30 hover:text-red-200"
          aria-label={`Remove screenshot ${index + 1}`}
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      ) : null}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[2] flex justify-center bg-gradient-to-b from-black/60 to-transparent p-1.5">
        <button
          type="button"
          className="pointer-events-auto cursor-grab touch-none rounded-md bg-black/40 p-1.5 ring-1 ring-white/20 active:cursor-grabbing"
          aria-label="Drag to reorder"
          {...attributes}
          {...listeners}
        >
          <DragHandleIcon />
        </button>
      </div>
    </div>
  );
}

export function SortableScreenshotGrid({ items, onReorder, onRemove }: Props) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const ids = items.map((i) => i.path);

  useEffect(() => {
    if (items.length === 0) {
      setLightboxIndex(null);
      return;
    }
    setLightboxIndex((prev) => (prev !== null && prev >= items.length ? items.length - 1 : prev));
  }, [items.length]);

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = items.findIndex((i) => i.path === active.id);
    const newIndex = items.findIndex((i) => i.path === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    onReorder(arrayMove(items, oldIndex, newIndex));
  }

  if (items.length === 0) {
    return null;
  }

  return (
    <div className="mt-8">
      <ScreenshotLightbox
        items={items}
        index={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onIndexChange={setLightboxIndex}
      />

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={ids} strategy={rectSortingStrategy}>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {items.map((item, index) => (
              <SortableThumbnail
                key={item.path}
                item={item}
                index={index}
                onImageClick={setLightboxIndex}
                onRemove={onRemove}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
      <p className="mt-4 text-center text-xs text-subtext">
        Tap an image to zoom · Use × to remove a shot · Drag the handle to arrange in conversation order — oldest first
      </p>
    </div>
  );
}
