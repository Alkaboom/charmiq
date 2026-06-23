'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

import type { AdminUserRow } from '@/app/api/admin/users/route';
import { AdminAnalyticsDashboard } from '@/components/admin/AdminAnalyticsDashboard';
import { AdminStatCard } from '@/components/admin/AdminStatCard';
import type { AdminAnalyticsPayload } from '@/lib/admin-analytics-types';

const PLAN_OPTIONS = [
  { value: 'free', label: 'Free' },
  { value: 'starter', label: 'Starter ($5.99/wk)' },
  { value: 'pro', label: 'Pro ($15.99/wk)' },
  { value: 'elite', label: 'Elite ($29.99/mo)' },
] as const;

const DURATION_OPTIONS = [
  { value: '1week', label: '1 Week' },
  { value: '2weeks', label: '2 Weeks' },
  { value: '3weeks', label: '3 Weeks' },
  { value: '1month', label: '1 Month' },
] as const;

type Filter = 'all' | 'paid' | 'free' | 'trial';

function fmtDate(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' });
}

function relTime(iso: string | null): string {
  if (!iso) return 'never';
  const d = new Date(iso).getTime();
  if (Number.isNaN(d)) return 'never';
  const diff = Date.now() - d;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  return `${months}mo ago`;
}

function planBadge(plan: string): string {
  switch (plan) {
    case 'elite': return 'bg-violet/15 text-violet';
    case 'pro': return 'bg-emerald-500/15 text-emerald-400';
    case 'starter': return 'bg-amber-500/15 text-amber-300';
    default: return 'bg-white/5 text-subtext';
  }
}

type AdminTab = 'analytics' | 'users';

export default function AdminView() {
  const [tab, setTab] = useState<AdminTab>('analytics');
  const [analytics, setAnalytics] = useState<AdminAnalyticsPayload | null>(null);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [editing, setEditing] = useState<AdminUserRow | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AdminUserRow | null>(null);

  const loadAnalytics = useCallback(async () => {
    setAnalyticsLoading(true);
    setAnalyticsError(null);
    try {
      const res = await fetch('/api/admin/analytics');
      const data = (await res.json()) as AdminAnalyticsPayload & { error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Failed to load analytics');
      setAnalytics(data);
    } catch (e) {
      setAnalyticsError(e instanceof Error ? e.message : 'Failed to load analytics');
      setAnalytics(null);
    } finally {
      setAnalyticsLoading(false);
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/users');
      const data = (await res.json()) as { users?: AdminUserRow[]; error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Failed to load users');
      setUsers(data.users ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshAll = useCallback(() => {
    void loadAnalytics();
    void load();
  }, [loadAnalytics, load]);

  useEffect(() => {
    void loadAnalytics();
    void load();
  }, [loadAnalytics, load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (q && !u.email.toLowerCase().includes(q) && !u.id.includes(q)) return false;
      if (filter === 'paid' && (u.plan === 'free' || !u.plan)) return false;
      if (filter === 'free' && u.plan !== 'free') return false;
      if (filter === 'trial' && u.productPlan !== 'trial') return false;
      return true;
    });
  }, [users, search, filter]);

  const stats = useMemo(() => {
    const total = users.length;
    const paid = users.filter((u) => u.plan && u.plan !== 'free').length;
    const trial = users.filter((u) => u.productPlan === 'trial').length;
    const active7d = users.filter((u) => u.promptsUsed7d > 0).length;
    return { total, paid, trial, active7d };
  }, [users]);

  async function handleDelete(u: AdminUserRow) {
    try {
      const res = await fetch(`/api/admin/users/${u.id}`, { method: 'DELETE' });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Delete failed');
      toast.success(`Deleted ${u.email}`);
      setConfirmDelete(null);
      void load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Delete failed');
    }
  }

  return (
    <div className="min-h-screen bg-background px-4 pb-24 pt-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">Admin</h1>
            <p className="mt-1 font-sans text-sm text-subtext">
              Analytics, funnel, and user management — admin only.
            </p>
          </div>
          <Link href="/settings" className="font-sans text-sm text-subtext hover:text-foreground">
            ← Settings
          </Link>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <div className="flex gap-1 rounded-xl border border-white/10 bg-card p-1 font-sans text-xs">
            {(['analytics', 'users'] as AdminTab[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`rounded-lg px-4 py-2 font-semibold capitalize transition ${
                  tab === t ? 'bg-violet text-white' : 'text-subtext hover:text-foreground'
                }`}
              >
                {t === 'analytics' ? 'Analytics' : 'Users'}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => refreshAll()}
            className="rounded-xl border border-white/10 bg-card px-4 py-2.5 font-sans text-xs font-semibold text-foreground transition hover:border-violet/30"
          >
            Refresh all
          </button>
        </div>

        {tab === 'analytics' ? (
          <div
            className="mt-6 rounded-[14px] p-4 sm:p-5"
            style={{ backgroundColor: '#FAFAFA' }}
          >
            {analyticsLoading ? (
              <p className="text-sm" style={{ color: '#6B6B6B' }}>Loading analytics…</p>
            ) : analyticsError ? (
              <div
                className="rounded-[14px] border px-4 py-3 text-sm"
                style={{ borderColor: '#F5D0A0', backgroundColor: '#FFF8ED', color: '#8A5A00' }}
              >
                {analyticsError}
              </div>
            ) : analytics ? (
              <AdminAnalyticsDashboard data={analytics} />
            ) : null}
          </div>
        ) : null}

        {tab === 'users' ? (
          <>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <AdminStatCard label="Total users" value={stats.total} />
          <AdminStatCard label="Paid" value={stats.paid} accent="text-emerald-400" />
          <AdminStatCard label="On trial" value={stats.trial} accent="text-amber-300" />
          <AdminStatCard label="Active (7d)" value={stats.active7d} accent="text-violet" />
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by email or user id…"
            className="flex-1 min-w-[220px] rounded-xl border border-white/10 bg-card px-4 py-2.5 text-sm text-white placeholder:text-subtext/50 outline-none focus:border-violet/40"
          />
          <div className="flex gap-1 rounded-xl border border-white/10 bg-card p-1 text-xs">
            {(['all', 'paid', 'free', 'trial'] as Filter[]).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`rounded-lg px-3 py-1.5 font-medium capitalize transition ${
                  filter === f ? 'bg-violet text-white' : 'text-subtext hover:text-white'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          <button
            onClick={() => void load()}
            className="rounded-xl border border-white/10 bg-card px-4 py-2.5 text-xs font-semibold text-white transition hover:border-violet/30"
          >
            Refresh
          </button>
        </div>

        {/* Table */}
        <div className="mt-4 overflow-hidden rounded-2xl border border-white/[0.06] bg-card">
          {error ? (
            <div className="p-6 text-center text-sm text-red-300">{error}</div>
          ) : loading ? (
            <div className="p-12 text-center text-sm text-subtext">Loading users…</div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center text-sm text-subtext">No users match.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/[0.06] bg-white/[0.02]">
                  <tr className="text-[10px] uppercase tracking-wider text-subtext">
                    <th className="px-4 py-3 font-medium">User</th>
                    <th className="px-4 py-3 font-medium">Plan</th>
                    <th className="px-4 py-3 font-medium">Expires</th>
                    <th className="px-4 py-3 font-medium">Last sign-in</th>
                    <th className="px-4 py-3 font-medium">Last gen</th>
                    <th className="px-4 py-3 font-medium">7d</th>
                    <th className="px-4 py-3 font-medium">Chars</th>
                    <th className="px-4 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((u) => (
                    <tr key={u.id} className="border-b border-white/[0.04] hover:bg-white/[0.02]">
                      <td className="px-4 py-3">
                        <div className="font-medium text-white">{u.email}</div>
                        <div className="text-[10px] font-mono text-subtext">{u.id.slice(0, 8)}…</div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${planBadge(u.plan)}`}>
                          {u.plan}
                        </span>
                        {u.productPlan ? (
                          <span className="ml-1 text-[10px] text-subtext">/ {u.productPlan}</span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-xs text-subtext">{fmtDate(u.expiresAt)}</td>
                      <td className="px-4 py-3 text-xs text-subtext" title={fmtDate(u.lastSignInAt)}>{relTime(u.lastSignInAt)}</td>
                      <td className="px-4 py-3 text-xs text-subtext" title={fmtDate(u.lastGenerationAt)}>{relTime(u.lastGenerationAt)}</td>
                      <td className="px-4 py-3 text-xs text-white">{u.promptsUsed7d}</td>
                      <td className="px-4 py-3 text-xs text-white">{u.characterCount}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <button
                            onClick={() => setEditing(u)}
                            className="rounded-lg border border-white/10 px-2.5 py-1 text-[11px] font-medium text-white transition hover:border-violet/40 hover:bg-violet/10"
                          >
                            Edit plan
                          </button>
                          {u.stripeCustomerId ? (
                            <a
                              href={`https://dashboard.stripe.com/customers/${u.stripeCustomerId}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-lg border border-white/10 px-2.5 py-1 text-[11px] font-medium text-white transition hover:border-emerald-400/40 hover:bg-emerald-500/10"
                            >
                              Stripe ↗
                            </a>
                          ) : (
                            <span className="rounded-lg border border-white/5 px-2.5 py-1 text-[11px] text-subtext/50">No Stripe</span>
                          )}
                          <button
                            onClick={() => setConfirmDelete(u)}
                            className="rounded-lg border border-red-500/30 px-2.5 py-1 text-[11px] font-medium text-red-300 transition hover:border-red-500 hover:bg-red-500/10"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
          </>
        ) : null}
      </div>

      {/* Edit plan modal */}
      {editing ? (
        <EditPlanModal
          user={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            void load();
          }}
        />
      ) : null}

      {/* Delete confirm modal */}
      {confirmDelete ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-red-500/30 bg-card p-6 shadow-xl">
            <h2 className="font-display text-lg font-semibold text-white">Delete this account?</h2>
            <p className="mt-2 text-sm text-subtext">
              This permanently removes <span className="font-semibold text-white">{confirmDelete.email}</span>{' '}
              and all their data (characters, messages, training, usage). This can&apos;t be undone.
            </p>
            <p className="mt-2 text-xs text-amber-300">
              Tip: refund them in Stripe first if needed.
            </p>
            <div className="mt-6 flex flex-col gap-2">
              <button
                onClick={() => void handleDelete(confirmDelete)}
                className="rounded-xl bg-red-500 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-red-400"
              >
                Yes, delete account
              </button>
              <button
                onClick={() => setConfirmDelete(null)}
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

function EditPlanModal({
  user,
  onClose,
  onSaved,
}: {
  user: AdminUserRow;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [plan, setPlan] = useState(user.plan ?? 'free');
  const [duration, setDuration] = useState('1month');
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      const body = { plan, duration };
      const res = await fetch(`/api/admin/users/${user.id}/grant`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        const errMsg = data.error ?? 'Failed to update';
        throw new Error(errMsg);
      }
      const durationLabel = DURATION_OPTIONS.find(d => d.value === duration)?.label ?? duration;
      toast.success(`${user.email} gifted ${plan} plan for ${durationLabel}! 🎉`);
      onSaved();
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to update';
      console.error('Grant error:', msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md rounded-2xl border border-violet/30 bg-card p-6 shadow-xl">
        <h2 className="font-display text-lg font-semibold text-foreground">Gift a Plan</h2>
        <p className="mt-1 text-xs text-subtext">{user.email}</p>

        <div className="mt-5 space-y-4">
          <div>
            <label className="text-[10px] font-medium uppercase tracking-wider text-subtext">Select Plan</label>
            <select
              value={plan}
              onChange={(e) => setPlan(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-background px-3 py-2.5 text-sm text-white outline-none focus:border-violet/40"
            >
              <option value="free">Free (no expiry)</option>
              <option value="starter">Starter</option>
              <option value="pro">Pro</option>
              <option value="elite">Elite</option>
            </select>
          </div>
          
          {plan !== 'free' && (
            <div>
              <label className="text-[10px] font-medium uppercase tracking-wider text-subtext">Duration</label>
              <select
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-background px-3 py-2.5 text-sm text-white outline-none focus:border-violet/40"
              >
                {DURATION_OPTIONS.map((d) => (
                  <option key={d.value} value={d.value}>{d.label}</option>
                ))}
              </select>
            </div>
          )}
          
          <p className="text-[10px] text-amber-300">✨ User will receive a notification when they sign in!</p>
        </div>

        <div className="mt-6 flex gap-2">
          <button
            onClick={() => void save()}
            disabled={saving}
            className="flex-1 rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-black transition hover:brightness-110 disabled:opacity-50"
          >
            {saving ? 'Gifting…' : 'Gift Plan'}
          </button>
          <button
            onClick={onClose}
            className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/5"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
