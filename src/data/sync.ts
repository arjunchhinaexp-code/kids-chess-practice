import { createClient, type SupabaseClient, type Session } from '@supabase/supabase-js';
import { create } from 'zustand';
import { useStore } from './store';
import { applyDocs, extractDoc, mergeDocs, tombstone, type ProfileDoc, type SyncableState } from './syncDoc';

const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase: SupabaseClient | null = URL && KEY ? createClient(URL, KEY) : null;
export const syncConfigured = !!supabase;

type SyncStatus = 'off' | 'signed-out' | 'syncing' | 'ok' | 'error';
export const useSync = create<{ status: SyncStatus; email: string | null; lastSync: number | null; error: string | null }>(
  () => ({ status: supabase ? 'signed-out' : 'off', email: null, lastSync: null, error: null }),
);

let session: Session | null = null;
let applying = false;
let running: Promise<void> | null = null;
let timer: number | undefined;

function syncable(): SyncableState {
  return useStore.getState();
}

async function doSync() {
  if (!supabase || !session) return;
  useSync.setState({ status: 'syncing', error: null });
  const owner = session.user.id;
  const { data, error } = await supabase.from('sync_docs').select('profile_id, doc').eq('owner_id', owner);
  if (error) throw error;
  const remote = new Map<string, ProfileDoc>((data ?? []).map((r) => [r.profile_id as string, r.doc as ProfileDoc]));
  const state = syncable();
  const local = new Map<string, ProfileDoc>();
  for (const p of state.profiles) local.set(p.id, extractDoc(state, p.id)!);
  for (const [id, at] of Object.entries(state.deletedProfiles ?? {})) local.set(id, tombstone(id, at));

  const merged: ProfileDoc[] = [];
  const uploads: ProfileDoc[] = [];
  for (const id of new Set([...local.keys(), ...remote.keys()])) {
    const l = local.get(id);
    const r = remote.get(id);
    const m = l && r ? mergeDocs(l, r) : (l ?? r)!;
    merged.push(m);
    if (!r || JSON.stringify(r) !== JSON.stringify(m)) uploads.push(m);
  }

  // Apply to this device only if something changed.
  const next = applyDocs(state, merged);
  const changed = (Object.keys(next) as (keyof SyncableState)[]).some(
    (k) => JSON.stringify(next[k]) !== JSON.stringify(state[k]),
  );
  if (changed) {
    applying = true;
    useStore.setState(next);
    applying = false;
    const active = useStore.getState().activeId;
    if (active && !useStore.getState().profiles.some((p) => p.id === active)) useStore.setState({ activeId: null });
  }

  if (uploads.length) {
    const { error: upErr } = await supabase.from('sync_docs').upsert(
      uploads.map((d) => ({ owner_id: owner, profile_id: d.profile.id, doc: d, updated_at: new Date().toISOString() })),
    );
    if (upErr) throw upErr;
  }
  useSync.setState({ status: 'ok', lastSync: Date.now() });
}

export function syncNow(): Promise<void> {
  if (!supabase || !session) return Promise.resolve();
  if (running) return running;
  running = doSync()
    .catch((e: unknown) => {
      useSync.setState({ status: 'error', error: e instanceof Error ? e.message : String(e) });
    })
    .finally(() => {
      running = null;
    });
  return running;
}

function schedule(ms = 4000) {
  clearTimeout(timer);
  timer = window.setTimeout(() => void syncNow(), ms);
}

let started = false;
/** Call once at app start. */
export function startSync() {
  if (!supabase || started) return;
  started = true;
  supabase.auth.getSession().then(({ data }) => setSession(data.session));
  supabase.auth.onAuthStateChange((_e, s) => setSession(s));
  useStore.subscribe(() => {
    if (!applying && session) schedule();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void syncNow();
  });
  window.addEventListener('online', () => void syncNow());
}

function setSession(s: Session | null) {
  session = s;
  useSync.setState({ email: s?.user.email ?? null, status: s ? 'ok' : 'signed-out' });
  if (s) void syncNow();
}

export async function sendMagicLink(email: string) {
  if (!supabase) throw new Error('Sync is not set up');
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: window.location.origin },
  });
  if (error) throw error;
}

export async function signOut() {
  await supabase?.auth.signOut();
}
