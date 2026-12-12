import type { Attempt } from '../data/store';
import { dayStr } from './leitner';

export interface DayStats {
  day: string; // YYYY-MM-DD (local)
  total: number;
  firstTry: number;
  minutes: number;
  mates: number;
  matesFirstTry: number;
  lessonTasks: number;
  lessonsFirstTry: number;
  openingDrills: number;
  puzzles: number;
  levelChanges: string[]; // e.g. "level up to 3"
}

const MAX_MS = 5 * 60_000; // ignore idle time: one attempt counts for at most 5 minutes

export function emptyDay(day: string): DayStats {
  return { day, total: 0, firstTry: 0, minutes: 0, mates: 0, matesFirstTry: 0, lessonTasks: 0, lessonsFirstTry: 0, openingDrills: 0, puzzles: 0, levelChanges: [] };
}

/** One entry per calendar day for the last `days` days (oldest first), for one player. */
export function dailyStats(attempts: Attempt[], profileId: string, days: number, now = new Date()): DayStats[] {
  const out: DayStats[] = [];
  const index = new Map<string, DayStats>();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const s = emptyDay(dayStr(d));
    out.push(s);
    index.set(s.day, s);
  }
  for (const a of attempts) {
    if (a.profileId !== profileId) continue;
    const s = index.get(dayStr(new Date(a.createdAt)));
    if (!s) continue;
    s.total++;
    if (a.correct && !a.hintsUsed) s.firstTry++;
    s.minutes += Math.min(a.ms || 0, MAX_MS) / 60_000;
    if (a.itemType === 'mate') {
      s.mates++;
      if (a.correct) s.matesFirstTry++;
      if (a.detail?.startsWith('level ')) s.levelChanges.push(a.detail);
    } else if (a.itemType === 'lesson') {
      s.lessonTasks++;
      if (a.correct) s.lessonsFirstTry++;
    } else if (a.itemType === 'line' || a.itemType === 'check') s.openingDrills++;
    else s.puzzles++;
  }
  for (const s of out) s.minutes = Math.round(s.minutes);
  return out;
}

export interface WeekSummary {
  activeDays: number;
  minutes: number;
  total: number;
  firstTryPct: number | null;
  mates: number;
  lessonTasks: number;
  openingDrills: number;
}

export function summarize(days: DayStats[]): WeekSummary {
  const sum = (f: (d: DayStats) => number) => days.reduce((n, d) => n + f(d), 0);
  const total = sum((d) => d.total);
  return {
    activeDays: days.filter((d) => d.total > 0).length,
    minutes: sum((d) => d.minutes),
    total,
    firstTryPct: total ? Math.round((sum((d) => d.firstTry) / total) * 100) : null,
    mates: sum((d) => d.mates),
    lessonTasks: sum((d) => d.lessonTasks),
    openingDrills: sum((d) => d.openingDrills),
  };
}

/** Recent mistakes that can be shown on a board (newest first). */
export function mistakes(attempts: Attempt[], profileId: string, limit = 24): Attempt[] {
  return attempts
    .filter((a) => a.profileId === profileId && !a.correct && a.fen && (a.wrong?.length || a.answer))
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, limit);
}
