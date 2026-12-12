import type { ReviewState } from '../engine/leitner';
import type { PuzzleTuple } from '../engine/puzzles';
import type { LessonResult, Profile, Rating, Settings } from './store';
import type { LadderState } from '../engine/mateLadder';

/** Everything about one player, as stored in the cloud. */
export interface ProfileDoc {
  profile: Profile & { deleted?: boolean };
  reviews: Record<string, ReviewState>;
  lessons: Record<string, LessonResult>;
  ratings: Record<string, Rating>;
  stickers: string[];
  settings?: Settings;
  savedPuzzles: Record<string, PuzzleTuple>;
  recentPuzzles: string[];
  mateLadder?: LadderState;
}

/** The slice of app state that sync reads and writes. */
export interface SyncableState {
  profiles: Profile[];
  reviews: Record<string, Record<string, ReviewState>>;
  lessons: Record<string, Record<string, LessonResult>>;
  ratings: Record<string, Record<string, Rating>>;
  stickers: Record<string, string[]>;
  settings: Record<string, Settings>;
  savedPuzzles: Record<string, Record<string, PuzzleTuple>>;
  recentPuzzles: Record<string, string[]>;
  deletedProfiles: Record<string, number>;
  mateLadder: Record<string, LadderState>;
}

export function extractDoc(s: SyncableState, pid: string): ProfileDoc | null {
  const profile = s.profiles.find((p) => p.id === pid);
  if (!profile) return null;
  return {
    profile,
    reviews: s.reviews[pid] ?? {},
    lessons: s.lessons[pid] ?? {},
    ratings: s.ratings[pid] ?? {},
    stickers: s.stickers[pid] ?? [],
    settings: s.settings[pid],
    savedPuzzles: s.savedPuzzles[pid] ?? {},
    recentPuzzles: s.recentPuzzles[pid] ?? [],
    mateLadder: s.mateLadder?.[pid],
  };
}

function newestByKey<T extends { updatedAt?: number }>(a: Record<string, T>, b: Record<string, T>) {
  const out: Record<string, T> = { ...a };
  for (const [k, v] of Object.entries(b)) {
    const mine = out[k];
    if (!mine || (v.updatedAt ?? 0) > (mine.updatedAt ?? 0)) out[k] = v;
  }
  return out;
}

/** Merge two copies of the same player's document. Each record keeps its newest version. */
export function mergeDocs(a: ProfileDoc, b: ProfileDoc): ProfileDoc {
  const profile = (b.profile.updatedAt ?? 0) > (a.profile.updatedAt ?? 0) ? b.profile : a.profile;
  const settingsA = a.settings as (Settings & { updatedAt?: number }) | undefined;
  const settingsB = b.settings as (Settings & { updatedAt?: number }) | undefined;
  const settings = !settingsA
    ? settingsB
    : !settingsB
      ? settingsA
      : (settingsB.updatedAt ?? 0) > (settingsA.updatedAt ?? 0)
        ? settingsB
        : settingsA;
  const recent = [...a.recentPuzzles];
  for (const id of b.recentPuzzles) if (!recent.includes(id)) recent.push(id);
  return {
    profile: { ...profile, deleted: a.profile.deleted || b.profile.deleted || undefined },
    reviews: newestByKey(a.reviews, b.reviews),
    lessons: newestByKey(a.lessons, b.lessons),
    ratings: newestByKey(a.ratings, b.ratings),
    // stickers only ever get added, so the longer list is the newer one
    stickers: b.stickers.length > a.stickers.length ? b.stickers : a.stickers,
    settings,
    savedPuzzles: { ...a.savedPuzzles, ...b.savedPuzzles },
    recentPuzzles: recent.slice(-500),
    mateLadder:
      !a.mateLadder || (b.mateLadder && b.mateLadder.updatedAt > a.mateLadder.updatedAt) ? b.mateLadder : a.mateLadder,
  };
}

export function tombstone(id: string, at: number): ProfileDoc {
  return {
    profile: { id, name: '', avatar: '', track: 'adult', createdAt: at, updatedAt: at, deleted: true },
    reviews: {},
    lessons: {},
    ratings: {},
    stickers: [],
    savedPuzzles: {},
    recentPuzzles: [],
  };
}

/** Write merged docs back into state (returns only the changed slices). */
export function applyDocs(s: SyncableState, docs: ProfileDoc[]): Partial<SyncableState> {
  const out: SyncableState = {
    profiles: [...s.profiles],
    reviews: { ...s.reviews },
    lessons: { ...s.lessons },
    ratings: { ...s.ratings },
    stickers: { ...s.stickers },
    settings: { ...s.settings },
    savedPuzzles: { ...s.savedPuzzles },
    recentPuzzles: { ...s.recentPuzzles },
    deletedProfiles: { ...s.deletedProfiles },
    mateLadder: { ...s.mateLadder },
  };
  for (const d of docs) {
    const pid = d.profile.id;
    if (d.profile.deleted) {
      out.profiles = out.profiles.filter((p) => p.id !== pid);
      out.deletedProfiles[pid] = d.profile.updatedAt;
      continue;
    }
    const { deleted: _d, ...profile } = d.profile;
    void _d;
    const i = out.profiles.findIndex((p) => p.id === pid);
    if (i >= 0) out.profiles[i] = profile;
    else out.profiles.push(profile);
    out.reviews[pid] = d.reviews;
    out.lessons[pid] = d.lessons;
    out.ratings[pid] = d.ratings;
    out.stickers[pid] = d.stickers;
    if (d.settings) out.settings[pid] = d.settings;
    out.savedPuzzles[pid] = d.savedPuzzles;
    out.recentPuzzles[pid] = d.recentPuzzles;
    if (d.mateLadder) out.mateLadder[pid] = d.mateLadder;
  }
  return out;
}
