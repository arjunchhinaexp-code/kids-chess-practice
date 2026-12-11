/** Simple spaced repetition (Leitner boxes). */
export interface ReviewState {
  box: number; // 0 = new/learning
  lastCorrectDay?: string; // YYYY-MM-DD
  due?: string; // YYYY-MM-DD
  seen: number;
  correct: number;
  updatedAt: number;
}

export const INTERVAL_DAYS = [0, 1, 3, 7, 14, 30];
export const MASTERED_BOX = 3;

export function dayStr(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  return dayStr(new Date(y, m - 1, d + n));
}

export function emptyReview(): ReviewState {
  return { box: 0, seen: 0, correct: 0, updatedAt: Date.now() };
}

/**
 * Record an attempt. The box only goes up once per day, so "mastered"
 * (box 3) needs correct recalls on 3 different days.
 */
export function review(prev: ReviewState | undefined, correct: boolean, today = dayStr()): ReviewState {
  const s = { ...(prev ?? emptyReview()) };
  s.seen += 1;
  s.updatedAt = Date.now();
  if (correct) {
    s.correct += 1;
    if (s.lastCorrectDay !== today) s.box = Math.min(s.box + 1, INTERVAL_DAYS.length - 1);
    s.lastCorrectDay = today;
  } else {
    s.box = Math.max(0, s.box - 1);
  }
  s.due = addDays(today, correct ? INTERVAL_DAYS[s.box] : 1);
  return s;
}

export type MasteryLevel = 'new' | 'learning' | 'mastered';
export function mastery(s: ReviewState | undefined): MasteryLevel {
  if (!s || s.seen === 0) return 'new';
  return s.box >= MASTERED_BOX ? 'mastered' : 'learning';
}

export function isDue(s: ReviewState | undefined, today = dayStr()): boolean {
  return !!s && !!s.due && s.due <= today;
}
