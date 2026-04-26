'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { LoadingAnimation } from '@/components/LoadingAnimation';
import { SortableScreenshotGrid, type ScreenshotItem } from '@/components/SortableScreenshotGrid';
import { UploadZone } from '@/components/UploadZone';
import { PLATFORMS } from '@/constants/platforms';
import { RELATIONSHIP_TAGS } from '@/constants/tags';
import { formatApiErrorForToast, parseFetchJson } from '@/lib/api/parse-fetch-json';
import { charEmojiStorageKey, DEFAULT_CHAR_EMOJI } from '@/lib/character-emoji';
import { createClient } from '@/lib/supabase/client';
import { isMissingColumnError } from '@/lib/supabase/schema-errors';
import type { UsageCheckResult } from '@/lib/usage';

const MIN = 1;
const MAX = 20;

type Step = 1 | 2 | 3;

const DEFAULT_EMOJI = DEFAULT_CHAR_EMOJI;

const EMOJI_GRID = [
  '🔥','👑','💎','🌹','⚡','🎭','🌙','☀️',
  '🦋','🌊','🎯','💫','🌸','🍀','🦅','🐉',
  '🌺','🎪','🏹','💜','🦁','🐺','🦊','🐻',
  '🌴','🍓','🎶','💥','✨','🌈','🎠','🦋',
  '🐱','🐸','🦄','🐼','🐯','🐻‍❄️','🦊','🐶',
  '💀','🎃','👻','🤖','👾','🎮','🎲','🎰',
];

type CreateViewProps = {
  existingCharacterId?: string;
};

export default function CreateView({ existingCharacterId }: CreateViewProps) {
  const router = useRouter();
  const supabase = createClient();

  const [step, setStep] = useState<Step>(1);
  const [name, setName] = useState('');
  const [platform, setPlatform] = useState<string>(PLATFORMS[0]);
  const [context, setContext] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [characterId, setCharacterId] = useState<string | null>(existingCharacterId ?? null);
  const [files, setFiles] = useState<ScreenshotItem[]>([]);
  const [training, setTraining] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [step1Error, setStep1Error] = useState<string | null>(null);
  const [chatLog, setChatLog] = useState('');
  const [trainingMode, setTrainingMode] = useState<'screenshots' | 'chatlog'>('screenshots');
  const [limitError, setLimitError] = useState<{ plan: string; limit: number } | null>(null);
  const [usage, setUsage] = useState<UsageCheckResult | null>(null);

  useEffect(() => {
    void (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUserId(user?.id ?? null);
    })();
  }, [supabase]);

  // Load existing character if existingCharacterId is provided
  useEffect(() => {
    if (!existingCharacterId) return;
    void (async () => {
      const { data: char, error } = await supabase
        .from('characters')
        .select('*')
        .eq('id', existingCharacterId)
        .maybeSingle();
      
      if (error || !char) {
        console.error('Failed to load character:', error);
        return;
      }
      
      // Populate form with existing character data
      setName(char.name || '');
      setPlatform(char.platform || PLATFORMS[0]);
      setContext(char.context || '');
      setTags((char.tags as string[]) || []);
      setCharacterId(char.id);
      
      // If character is not trained, start at step 2 (upload screenshots)
      if (!char.is_trained) {
        setStep(2);
      }
      
      // Load existing emoji from localStorage if available
      const storedEmoji = localStorage.getItem(charEmojiStorageKey(char.id));
      if (storedEmoji) setSelectedEmoji(storedEmoji);
    })();
  }, [existingCharacterId, supabase]);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch('/api/usage');
        if (res.ok) setUsage((await res.json()) as UsageCheckResult);
      } catch { /* */ }
    })();
  }, []);

  // Free users can create profiles to explore the flow, but they hit the paywall
  // when they actually run training (the first AI call). The block at this step
  // is purely about per-plan character count.
  const blockedFromCreating = false;
  // Free users can't generate (responsesPerDay = 0) — block training.
  const blockedFromTraining = Boolean(
    usage && !usage.isAdmin && !usage.unlimited && usage.allowed === false
  );
  const planLabel = usage?.plan ? String(usage.plan) : 'free';
  const [trainingPaywall, setTrainingPaywall] = useState(false);

  const [nameError, setNameError] = useState<string | null>(null);
  const [tagError, setTagError] = useState<string | null>(null);
  const [selectedEmoji, setSelectedEmoji] = useState(DEFAULT_EMOJI);
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);

  const toggleTag = (t: string) => {
    setTagError(null);
    setTags((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  };

  const addFiles = useCallback(
    async (newFiles: File[]) => {
      const { data: { user }, error: authErr } = await supabase.auth.getUser();
      if (authErr || !user) {
        toast.error('You must be signed in to upload screenshots.');
        return;
      }
      if (!characterId) {
        toast.error('Character is not ready yet. Go back to step 1.');
        return;
      }
      const uid = user.id;
      const room = MAX - files.length;
      const take = newFiles.slice(0, Math.max(0, room));
      const next = [...files];
      for (const file of take) {
        const ext = file.name.split('.').pop() || 'jpg';
        const path = `${uid}/${characterId}/${crypto.randomUUID()}.${ext}`;
        const sortOrder = next.length;
        const { error: upErr } = await supabase.storage.from('training').upload(path, file, { upsert: false });
        if (upErr) {
          const msg = upErr.message ?? 'Upload failed';
          if (msg.toLowerCase().includes('bucket') || msg.toLowerCase().includes('not found')) {
            toast.error('Storage bucket "training" is missing. Create it in Supabase.');
          } else {
            toast.error(msg);
          }
          continue;
        }
        const baseRow = { character_id: characterId, user_id: uid, image_url: path, sort_order: sortOrder };
        let insErr = (await supabase.from('training_screenshots').insert({ ...baseRow, upload_order: sortOrder, file_name: file.name })).error;
        if (insErr && isMissingColumnError(insErr)) {
          insErr = (await supabase.from('training_screenshots').insert(baseRow)).error;
        }
        if (insErr) {
          toast.error(insErr.message);
          try { await supabase.storage.from('training').remove([path]); } catch {}
          continue;
        }
        const { data: signed } = await supabase.storage.from('training').createSignedUrl(path, 3600);
        next.push({ path, preview: signed?.signedUrl ?? '' });
      }
      setFiles(next);
    },
    [characterId, files, supabase]
  );

  const persistSortOrder = useCallback(
    async (ordered: ScreenshotItem[]) => {
      if (!characterId) return;
      const results = await Promise.all(
        ordered.map(async (f, i) => {
          const full = await supabase.from('training_screenshots').update({ sort_order: i, upload_order: i }).eq('character_id', characterId).eq('image_url', f.path);
          if (full.error && isMissingColumnError(full.error)) {
            return supabase.from('training_screenshots').update({ sort_order: i }).eq('character_id', characterId).eq('image_url', f.path);
          }
          return full;
        })
      );
      const err = results.find((r) => r.error)?.error;
      if (err) toast.error(err.message);
    },
    [characterId, supabase]
  );

  const handleReorder = useCallback(
    (next: ScreenshotItem[]) => {
      setFiles(next);
      void persistSortOrder(next);
    },
    [persistSortOrder]
  );

  const removeFileAt = useCallback(
    async (index: number) => {
      if (!characterId) return;
      const item = files[index];
      if (!item) return;
      const { data: { user }, error: authErr } = await supabase.auth.getUser();
      if (authErr || !user) {
        toast.error('You must be signed in.');
        return;
      }
      const { error: dbErr } = await supabase
        .from('training_screenshots')
        .delete()
        .eq('character_id', characterId)
        .eq('image_url', item.path);
      if (dbErr) {
        toast.error(dbErr.message);
        return;
      }
      const { error: stErr } = await supabase.storage.from('training').remove([item.path]);
      if (stErr) {
        toast.error(stErr.message);
        return;
      }
      const next = files.filter((_, i) => i !== index);
      setFiles(next);
      void persistSortOrder(next);
    },
    [characterId, files, supabase, persistSortOrder]
  );

  async function submitStep1() {
    // JS-only validation — never relies on native browser form validation
    let valid = true;
    setNameError(null);
    setTagError(null);
    setStep1Error(null);

    if (!name.trim()) {
      setNameError('Please enter a name.');
      valid = false;
    }
    if (tags.length === 0) {
      setTagError('Please select at least one tag.');
      valid = false;
    }
    if (!valid) return;

    let res: Response;
    try {
      res = await fetch('/api/characters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), platform, context: context.trim(), tags }),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error';
      setStep1Error(msg);
      toast.error(`Network: ${msg}`);
      return;
    }
    const parsed = await parseFetchJson<{ id: string; code?: string; plan?: string; limit?: number }>(res);
    if (!parsed.ok) {
      if (parsed.error?.code === 'LIMIT') {
        setLimitError({ 
          plan: parsed.error.plan ?? 'your', 
          limit: parsed.error.limit ?? 0 
        });
        return;
      }
      const msg = formatApiErrorForToast(parsed.error);
      setStep1Error(msg);
      toast.error(msg);
      return;
    }
    const newId = parsed.data.id;
    setCharacterId(newId);
    // Persist emoji choice
    try { localStorage.setItem(charEmojiStorageKey(newId), selectedEmoji); } catch {}
    setStep(2);
  }

  async function goTrain() {
    if (!characterId) return;
    if (blockedFromTraining) {
      setTrainingPaywall(true);
      return;
    }
    if (trainingMode === 'screenshots' && files.length < MIN) {
      toast.error(`Upload at least ${MIN} screenshots.`);
      return;
    }
    if (trainingMode === 'chatlog' && chatLog.trim().length < 100) {
      toast.error('Paste a chat log with at least 100 characters.');
      return;
    }
    setStep(3);
    setTraining(true);
    try {
      const payload: Record<string, string> = { characterId };
      if (trainingMode === 'chatlog') payload.chatLog = chatLog;
      const res = await fetch('/api/train', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const parsed = await parseFetchJson<{ ok?: boolean; code?: string }>(res);
      if (!parsed.ok) {
        if (parsed.error?.code === 'PAYWALL' || res.status === 402) {
          setTrainingPaywall(true);
          setStep(2);
          return;
        }
        throw new Error(formatApiErrorForToast(parsed.error));
      }
      toast.success(`${name} is ready.`);
      router.push(`/chat/${characterId}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Training failed');
      setStep(2);
    } finally {
      setTraining(false);
    }
  }

  const handleChatLogFile = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setChatLog(reader.result as string);
      toast.success(`Loaded ${file.name} (${Math.round(file.size / 1024)}KB)`);
    };
    reader.readAsText(file);
  }, []);

  return (
    // suppressHydrationWarning prevents mismatches between SSR and client from
    // causing React to lose track of DOM nodes and throw removeChild errors.
    <div suppressHydrationWarning className="min-h-screen bg-background px-4 pb-24 pt-8">
      <div className="mx-auto max-w-2xl">

        {/* Header — always rendered, never conditional */}
        <div className="flex items-center justify-between">
          <Link href="/dashboard" className="text-sm text-subtext hover:text-white">
            <svg className="mr-1 inline h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </Link>
          <span className="text-xs text-subtext">Step {step} of 3</span>
        </div>

        {/* Step indicator — always rendered */}
        <div className="mt-6 flex items-center justify-center gap-2">
          {([1, 2, 3] as const).map((s) => (
            <div
              key={s}
              className={`h-1.5 rounded-full transition-all ${
                s <= step ? 'w-8 bg-accent' : 'w-4 bg-white/10'
              }`}
            />
          ))}
        </div>

        {/*
          All three step panels are always present in the DOM.
          Visibility is toggled via the `hidden` class so React never
          removes / re-inserts nodes, eliminating removeChild errors.
        */}

        {/* ── Step 1: Basic info ─────────────────────────────────────── */}
        <div key="create-form-step1" className={step === 1 ? 'mt-8 space-y-5' : 'hidden'}>
          <h1 className="text-2xl font-bold text-white">Create Profile</h1>

          {/* Heads-up banner for free users — training requires paid plan */}
          {blockedFromTraining ? (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="flex-1">
                  <p className="text-sm font-semibold text-white">Subscription required to train</p>
                  <p className="mt-0.5 text-xs text-subtext">You can build a profile now. Training and chatting unlocks with any paid plan.</p>
                </div>
                <Link href="/upgrade" className="shrink-0 rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-bold text-black shadow-lg transition hover:bg-amber-400">
                  Upgrade
                </Link>
              </div>
            </div>
          ) : null}

          {/* Name + Emoji */}
          <div>
            <label className="text-xs font-medium text-subtext">Name</label>
            <div className="mt-1.5 flex items-center gap-2">
              {/* Emoji avatar button */}
              <button
                type="button"
                onClick={() => setEmojiPickerOpen(true)}
                className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/10 bg-card text-2xl transition hover:border-violet/40"
                aria-label="Pick emoji avatar"
              >
                {selectedEmoji}
                <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-violet text-[8px] text-white">✏️</span>
              </button>
              <input
                type="text"
                value={name}
                onChange={(e) => { setName(e.target.value); setNameError(null); }}
                onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }}
                className={`flex-1 rounded-xl border bg-card px-4 py-3 text-sm text-white outline-none transition focus:border-accent ${nameError ? 'border-red-500/60' : 'border-white/10'}`}
                placeholder="e.g. Emily"
              />
            </div>
            <div className="mt-1.5 min-h-[1rem]">
              {nameError ? <p className="text-xs text-red-400">{nameError}</p> : null}
            </div>
          </div>

          {/* Emoji picker modal */}
          {emojiPickerOpen ? (
            <div
              className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 backdrop-blur-sm"
              onClick={() => setEmojiPickerOpen(false)}
            >
              <div
                className="animate-slide-up w-full max-w-lg rounded-t-3xl border border-white/10 bg-card p-5 pb-8 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-base font-semibold text-white">Pick an avatar emoji</h3>
                  <button
                    type="button"
                    onClick={() => setEmojiPickerOpen(false)}
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 text-subtext transition hover:text-white"
                  >
                    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                <div className="grid grid-cols-8 gap-1.5">
                  {EMOJI_GRID.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => { setSelectedEmoji(em); setEmojiPickerOpen(false); }}
                      className={`flex h-10 w-full items-center justify-center rounded-xl text-xl transition hover:bg-white/10 ${selectedEmoji === em ? 'bg-violet/20 ring-1 ring-violet' : ''}`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          {/* Platform */}
          <div>
            <label className="text-xs font-medium text-subtext">Platform</label>
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-card px-4 py-3 text-sm text-white outline-none transition focus:border-accent"
            >
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>

          {/* Relationship context */}
          <div>
            <label className="text-xs font-medium text-subtext">Relationship context</label>
            <textarea
              value={context}
              onChange={(e) => setContext(e.target.value)}
              rows={4}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-card px-4 py-3 text-sm text-white outline-none transition focus:border-accent"
              placeholder="How you met, vibe so far, what you want from the chat."
            />
          </div>

          {/* Relationship tags */}
          <div>
            <p className="text-xs font-medium text-subtext">Tags</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {RELATIONSHIP_TAGS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={(e) => { e.preventDefault(); toggleTag(t); }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                    tags.includes(t) ? 'bg-accent text-black' : 'bg-white/5 text-subtext hover:bg-white/10'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            {/* Reserve space so DOM structure doesn't shift when error appears */}
            <div className="mt-1.5 min-h-[1rem]">
              {tagError ? <p className="text-xs text-red-400">{tagError}</p> : null}
            </div>
          </div>

          {/* API / network error */}
          <div className="min-h-[1rem]">
            {step1Error ? (
              <p className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">{step1Error}</p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => void submitStep1()}
            className="w-full rounded-xl bg-accent py-3.5 text-sm font-bold text-black transition hover:shadow-glow"
          >
            Continue
          </button>
        </div>

        {/* ── Step 2: Training data ───────────────────────────────────── */}
        <div key="create-form-step2" className={step === 2 ? 'mt-8' : 'hidden'}>
          <h1 className="text-2xl font-bold text-white">Train the AI</h1>
          <p className="mt-2 text-sm text-subtext">
            Provide training data so CharmIQ learns the conversation style.
          </p>

          {/* Tips card */}
          <div className="mt-5 rounded-xl border border-accent/20 bg-accent/5 p-4">
            <p className="text-xs font-semibold text-accent">Tips for better training</p>
            <ul className="mt-2 space-y-1.5 text-xs text-subtext">
              <li className="flex items-start gap-2">
                <svg className="mt-0.5 h-3 w-3 shrink-0 text-accent" viewBox="0 0 24 24" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" /></svg>
                Include a variety of conversation types
              </li>
              <li className="flex items-start gap-2">
                <svg className="mt-0.5 h-3 w-3 shrink-0 text-accent" viewBox="0 0 24 24" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" /></svg>
                More data means better responses
              </li>
              <li className="flex items-start gap-2">
                <svg className="mt-0.5 h-3 w-3 shrink-0 text-accent" viewBox="0 0 24 24" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" /></svg>
                Show how they handle different situations
              </li>
            </ul>
          </div>

          {/* Mode toggle */}
          <div className="mt-5 flex gap-2">
            <button
              type="button"
              onClick={() => setTrainingMode('screenshots')}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                trainingMode === 'screenshots' ? 'bg-accent text-black' : 'border border-white/10 text-subtext hover:text-white'
              }`}
            >
              Screenshots
            </button>
            <button
              type="button"
              onClick={() => setTrainingMode('chatlog')}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                trainingMode === 'chatlog' ? 'bg-accent text-black' : 'border border-white/10 text-subtext hover:text-white'
              }`}
            >
              Chat Log
            </button>
          </div>

          {/* Screenshots mode — always in DOM, shown/hidden via class */}
          <div className={trainingMode === 'screenshots' ? 'mt-5' : 'hidden'}>
            <p className="text-sm text-subtext">Upload {MIN}–{MAX} screenshots of past chats.</p>
            {!userId ? <p className="mt-2 text-xs text-amber-200/90">Loading session...</p> : null}
            <UploadZone min={MIN} max={MAX} count={files.length} onFilesAdded={addFiles} disabled={!userId || !characterId} />
            <SortableScreenshotGrid items={files} onReorder={handleReorder} onRemove={removeFileAt} />
          </div>

          {/* Chat log mode — always in DOM, shown/hidden via class */}
          <div className={trainingMode === 'chatlog' ? 'mt-5 space-y-3' : 'hidden'}>
            <p className="text-sm text-subtext">Paste an exported chat log or upload a .txt file.</p>
            <div>
              <label className="inline-block cursor-pointer rounded-xl border border-white/10 px-4 py-2 text-sm text-white transition hover:bg-white/5">
                Upload .txt file
                <input type="file" accept=".txt,.log,.csv,.json" onChange={handleChatLogFile} className="hidden" />
              </label>
              {chatLog.length > 0 ? (
                <span className="ml-3 text-xs text-accent">{chatLog.length.toLocaleString()} characters loaded</span>
              ) : null}
            </div>
            <textarea
              value={chatLog}
              onChange={(e) => setChatLog(e.target.value)}
              rows={10}
              placeholder="Paste the full chat log here..."
              className="w-full rounded-xl border border-white/10 bg-card px-4 py-3 text-sm text-white outline-none transition focus:border-accent"
            />
          </div>

          <button
            type="button"
            disabled={
              blockedFromTraining ||
              (trainingMode === 'screenshots' ? files.length < MIN : chatLog.trim().length < 100)
            }
            onClick={() => void goTrain()}
            className="mt-8 w-full rounded-xl bg-accent py-3.5 text-sm font-bold text-black transition hover:shadow-glow disabled:opacity-40"
          >
            {blockedFromTraining ? 'Subscribe to Train' : 'Start Training'}
          </button>
        </div>

        {/* ── Step 3: Training in progress ───────────────────────────── */}
        <div key="create-form-step3" className={step === 3 ? 'mt-10' : 'hidden'}>
          <h1 className="text-2xl font-bold text-white">Training...</h1>
          <LoadingAnimation />
        </div>

      </div>

      {/* Training Paywall Modal */}
      {trainingPaywall ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl border border-violet/30 bg-card p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-white">Subscription required</h2>
            <p className="mt-2 text-sm text-subtext">
              Training your character uses our AI engine — that&apos;s a paid feature. Pick a plan to keep going.
            </p>
            <div className="mt-6 flex flex-col gap-2">
              <Link
                href="/upgrade"
                className="rounded-xl bg-accent px-4 py-2.5 text-center text-sm font-bold text-black transition hover:brightness-110"
              >
                View Plans
              </Link>
              <button
                type="button"
                onClick={() => setTrainingPaywall(false)}
                className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/5"
              >
                Maybe Later
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Character Limit Modal */}
      {limitError ? (
        <div 
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center" 
          role="dialog" 
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl border border-violet/30 bg-card p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-white">
              {limitError.limit === 0 ? 'Subscription required' : 'Character limit reached'}
            </h2>
            <p className="mt-2 text-sm text-subtext">
              {limitError.limit === 0 ? (
                <>Free accounts can&apos;t create profiles. Upgrade to a paid plan to start building.</>
              ) : (
                <>
                  You&apos;ve reached your character limit on the{' '}
                  <span className="font-semibold text-white capitalize">{limitError.plan}</span> plan.
                  Upgrade to add more characters.
                </>
              )}
            </p>
            <div className="mt-6 flex flex-col gap-2">
              <Link
                href="/upgrade"
                className="rounded-xl bg-accent px-4 py-2.5 text-center text-sm font-bold text-black transition hover:brightness-110"
              >
                Upgrade Plan
              </Link>
              <button
                type="button"
                onClick={() => setLimitError(null)}
                className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/5"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
