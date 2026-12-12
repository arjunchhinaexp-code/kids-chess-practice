import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { review, type ReviewState } from '../engine/leitner';
import type { PuzzleTuple } from '../engine/puzzles';
import { ladderStep, newLadder, type LadderOutcome, type LadderState } from '../engine/mateLadder';

export type Track = 'kid' | 'adult';

export interface Profile {
  id: string;
  name: string;
  avatar: string;
  track: Track;
  createdAt: number;
  updatedAt: number;
}

export interface Rating {
  rating: number;
  rd: number;
  vol: number;
  updatedAt: number;
}

export interface LessonResult {
  stars: number; // best stars 0..3
  updatedAt: number;
}

export interface Settings {
  speak: boolean;
  sounds: boolean;
  showNotation: boolean;
}

export interface Attempt {
  id: string;
  profileId: string;
  itemType: 'line' | 'lesson' | 'puzzle' | 'spot' | 'mate' | 'check';
  itemId: string;
  correct: boolean;
  hintsUsed: number;
  ms: number;
  createdAt: number;
  /** For reviewing mistakes: the position, the wrong moves tried (uci) and the right answer (uci). */
  fen?: string;
  wrong?: string[];
  answer?: string;
  /** Short human text: the task prompt, the drill mode, "won in 4 moves (best 3)"… */
  detail?: string;
}

export type AttemptInfo = Pick<Attempt, 'fen' | 'wrong' | 'answer' | 'detail'> & { ms?: number; hintsUsed?: number };

interface State {
  profiles: Profile[];
  activeId: string | null;
  /** profileId -> key -> review state ("line:italian/fried-liver", "puzzle:00sHx") */
  reviews: Record<string, Record<string, ReviewState>>;
  /** profileId -> lessonId -> result */
  lessons: Record<string, Record<string, LessonResult>>;
  /** profileId -> theme ("overall", "fork", ...) -> rating */
  ratings: Record<string, Record<string, Rating>>;
  /** profileId -> sticker ids */
  stickers: Record<string, string[]>;
  settings: Record<string, Settings>;
  /** Attempts not yet uploaded. */
  outbox: Attempt[];
  /** Puzzle ids recently played per profile (avoid repeats). */
  recentPuzzles: Record<string, string[]>;
  /** Puzzles kept for the review queue (missed ones). profileId -> id -> tuple */
  savedPuzzles: Record<string, Record<string, PuzzleTuple>>;
  /** Deleted profile ids -> when (so deletions sync too). */
  deletedProfiles: Record<string, number>;
  /** Kids' checkmate ladder progress per player. */
  mateLadder: Record<string, LadderState>;

  addProfile(p: Pick<Profile, 'name' | 'avatar' | 'track'>): Profile;
  updateProfile(id: string, patch: Partial<Profile>): void;
  removeProfile(id: string): void;
  setActive(id: string | null): void;
  recordReview(key: string, correct: boolean, meta?: AttemptInfo): ReviewState;
  logAttempt(itemType: Attempt['itemType'], itemId: string, correct: boolean, info?: AttemptInfo): void;
  recordLesson(lessonId: string, stars: number): void;
  setRating(theme: string, r: Rating): void;
  addSticker(id: string): void;
  updateSettings(patch: Partial<Settings>): void;
  markPuzzlePlayed(id: string): void;
  savePuzzle(t: PuzzleTuple): void;
  recordLadder(outcome: LadderOutcome, info?: AttemptInfo): { state: LadderState; change: 'up' | 'down' | null };
  setLadderLevel(level: number): void;
}

/** Activity log kept on the device (all players together). */
export const OUTBOX_MAX = 6000;

export const DEFAULT_SETTINGS: Settings = { speak: true, sounds: true, showNotation: false };

const uid = () =>
  (globalThis.crypto?.randomUUID?.() as string | undefined) ??
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      profiles: [],
      activeId: null,
      reviews: {},
      lessons: {},
      ratings: {},
      stickers: {},
      settings: {},
      outbox: [],
      recentPuzzles: {},
      savedPuzzles: {},
      deletedProfiles: {},
      mateLadder: {},

      addProfile(p) {
        const now = Date.now();
        const profile: Profile = { id: uid(), createdAt: now, updatedAt: now, ...p };
        set((s) => ({
          profiles: [...s.profiles, profile],
          settings: {
            ...s.settings,
            [profile.id]: { ...DEFAULT_SETTINGS, speak: p.track === 'kid' },
          },
        }));
        return profile;
      },
      updateProfile(id, patch) {
        set((s) => ({
          profiles: s.profiles.map((p) => (p.id === id ? { ...p, ...patch, updatedAt: Date.now() } : p)),
        }));
      },
      removeProfile(id) {
        set((s) => ({
          profiles: s.profiles.filter((p) => p.id !== id),
          activeId: s.activeId === id ? null : s.activeId,
          deletedProfiles: { ...s.deletedProfiles, [id]: Date.now() },
        }));
      },
      setActive(id) {
        set({ activeId: id });
      },
      recordReview(key, correct, meta) {
        const pid = get().activeId;
        if (!pid) throw new Error('no active profile');
        const prev = get().reviews[pid]?.[key];
        const next = review(prev, correct);
        const [itemType, ...rest] = key.split(':');
        const attempt: Attempt = {
          id: uid(),
          profileId: pid,
          itemType: itemType as Attempt['itemType'],
          itemId: rest.join(':'),
          correct,
          hintsUsed: meta?.hintsUsed ?? 0,
          ms: meta?.ms ?? 0,
          createdAt: Date.now(),
          fen: meta?.fen,
          wrong: meta?.wrong,
          answer: meta?.answer,
          detail: meta?.detail,
        };
        set((s) => ({
          reviews: { ...s.reviews, [pid]: { ...s.reviews[pid], [key]: next } },
          outbox: [...s.outbox, attempt].slice(-OUTBOX_MAX),
        }));
        return next;
      },
      recordLesson(lessonId, stars) {
        const pid = get().activeId;
        if (!pid) return;
        const prev = get().lessons[pid]?.[lessonId]?.stars ?? 0;
        set((s) => ({
          lessons: {
            ...s.lessons,
            [pid]: { ...s.lessons[pid], [lessonId]: { stars: Math.max(prev, stars), updatedAt: Date.now() } },
          },
        }));
      },
      setRating(theme, r) {
        const pid = get().activeId;
        if (!pid) return;
        set((s) => ({ ratings: { ...s.ratings, [pid]: { ...s.ratings[pid], [theme]: r } } }));
      },
      addSticker(id) {
        const pid = get().activeId;
        if (!pid) return;
        set((s) => ({ stickers: { ...s.stickers, [pid]: [...(s.stickers[pid] ?? []), id] } }));
      },
      updateSettings(patch) {
        const pid = get().activeId;
        if (!pid) return;
        set((s) => ({
          settings: {
            ...s.settings,
            [pid]: { ...DEFAULT_SETTINGS, ...s.settings[pid], ...patch, updatedAt: Date.now() } as Settings,
          },
        }));
      },
      markPuzzlePlayed(id) {
        const pid = get().activeId;
        if (!pid) return;
        set((s) => ({
          recentPuzzles: { ...s.recentPuzzles, [pid]: [...(s.recentPuzzles[pid] ?? []), id].slice(-500) },
        }));
      },
      recordLadder(outcome, info) {
        const pid = get().activeId!;
        const before = get().mateLadder[pid] ?? newLadder();
        const res = ladderStep(before, outcome);
        const attempt: Attempt = {
          id: uid(),
          profileId: pid,
          itemType: 'mate',
          itemId: `L${before.level}`, // the level the puzzle was played at
          correct: outcome !== 'miss',
          hintsUsed: outcome === 'clean' ? 0 : 1,
          ms: info?.ms ?? 0,
          createdAt: Date.now(),
          fen: info?.fen,
          wrong: info?.wrong,
          answer: info?.answer,
          detail: res.change ? `level ${res.change === 'up' ? 'up' : 'down'} to ${res.state.level}` : info?.detail,
        };
        set((s) => ({
          mateLadder: { ...s.mateLadder, [pid]: res.state },
          outbox: [...s.outbox, attempt].slice(-OUTBOX_MAX),
        }));
        return res;
      },
      logAttempt(itemType, itemId, correct, info) {
        const pid = get().activeId;
        if (!pid) return;
        const attempt: Attempt = {
          id: uid(),
          profileId: pid,
          itemType,
          itemId,
          correct,
          hintsUsed: info?.hintsUsed ?? 0,
          ms: info?.ms ?? 0,
          createdAt: Date.now(),
          fen: info?.fen,
          wrong: info?.wrong,
          answer: info?.answer,
          detail: info?.detail,
        };
        set((s) => ({ outbox: [...s.outbox, attempt].slice(-OUTBOX_MAX) }));
      },
      setLadderLevel(level) {
        const pid = get().activeId;
        if (!pid) return;
        const prev = get().mateLadder[pid] ?? newLadder();
        set((s) => ({
          mateLadder: {
            ...s.mateLadder,
            [pid]: { ...prev, level, streak: 0, misses: 0, best: Math.max(prev.best, level), updatedAt: Date.now() },
          },
        }));
      },
      savePuzzle(t) {
        const pid = get().activeId;
        if (!pid) return;
        set((s) => ({ savedPuzzles: { ...s.savedPuzzles, [pid]: { ...s.savedPuzzles[pid], [t[0]]: t } } }));
      },
    }),
    {
      name: 'kcp-store',
      version: 2,
      migrate: (persisted, version) => {
        const st = persisted as State;
        // v2: grown-ups' puzzle ratings start at 1700 (1400 was too easy for a ~1300–1400 player).
        if (version < 2 && st?.profiles) {
          for (const p of st.profiles) {
            const r = st.ratings?.[p.id]?.overall;
            if (p.track === 'adult' && r && r.rating < 1700) {
              st.ratings[p.id] = { ...st.ratings[p.id], overall: { ...r, rating: 1700, rd: Math.max(r.rd, 200) } };
            }
          }
        }
        return st;
      },
    },
  ),
);

// Convenience hooks
export const useActiveProfile = () => useStore((s) => s.profiles.find((p) => p.id === s.activeId) ?? null);
export const useSettings = (): Settings =>
  useStore((s) => (s.activeId ? s.settings[s.activeId] : undefined) ?? DEFAULT_SETTINGS);
export const useReviews = (): Record<string, ReviewState> =>
  useStore((s) => (s.activeId ? s.reviews[s.activeId] : undefined) ?? EMPTY);
const EMPTY = {};

export const lineKey = (openingId: string, lineId: string) => `line:${openingId}/${lineId}`;
