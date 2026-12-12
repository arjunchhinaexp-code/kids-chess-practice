import { describe, expect, it } from 'vitest';
import { dailyStats, mistakes, summarize } from '../src/engine/activity';
import type { Attempt } from '../src/data/store';

const now = new Date(2026, 11, 12, 18, 0);
const at = (daysAgo: number, over: Partial<Attempt>): Attempt => ({
  id: Math.random().toString(36),
  profileId: 'kid',
  itemType: 'mate',
  itemId: 'L1',
  correct: true,
  hintsUsed: 0,
  ms: 30_000,
  createdAt: new Date(2026, 11, 12 - daysAgo, 10, 0).getTime(),
  ...over,
});

describe('activity summary', () => {
  const log: Attempt[] = [
    at(0, {}),
    at(0, { correct: false, fen: '8/8/8/8/8/8/8/8 w - - 0 1', wrong: ['a1a2'], answer: 'a1a8' }),
    at(0, { detail: 'level up to 2' }),
    at(1, { itemType: 'lesson', itemId: 'forks#1' }),
    at(3, { itemType: 'line', itemId: 'kia/main', ms: 60 * 60_000 }),
    at(20, {}), // outside the window
    at(0, { profileId: 'dad' }), // someone else
  ];
  const days = dailyStats(log, 'kid', 14, now);
  it('buckets by local day, oldest first, only for that player', () => {
    expect(days).toHaveLength(14);
    expect(days.at(-1)!.total).toBe(3);
    expect(days.at(-1)!.mates).toBe(3);
    expect(days.at(-1)!.matesFirstTry).toBe(2);
    expect(days.at(-1)!.levelChanges).toEqual(['level up to 2']);
    expect(days.at(-2)!.lessonTasks).toBe(1);
    expect(days.at(-4)!.openingDrills).toBe(1);
  });
  it('caps idle time and summarises the week', () => {
    expect(days.at(-4)!.minutes).toBe(5);
    const w = summarize(days.slice(-7));
    expect(w.activeDays).toBe(3);
    expect(w.total).toBe(5);
    expect(w.firstTryPct).toBe(80);
  });
  it('lists reviewable mistakes newest first', () => {
    const m = mistakes(log, 'kid');
    expect(m).toHaveLength(1);
    expect(m[0].answer).toBe('a1a8');
  });
});
