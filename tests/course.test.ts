import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import data from '../src/content/course/positions.json';
import { COURSE, COURSE_LESSONS, JUDGE, quickBlunderCheck } from '../src/content/course/chapters';
import { getLesson } from '../src/content/kids/lessons';

const THEMES: Record<string, string[]> = {
  loose: ['hangingPiece'], forks: ['fork'], pins: ['pin'], skewers: ['skewer', 'xRayAttack'],
  discovered: ['discoveredAttack', 'discoveredCheck', 'doubleCheck'], defender: ['capturingDefender', 'deflection', 'interference'],
  decoys: ['attraction'], intermezzo: ['intermezzo'], trapped: ['trappedPiece'], kingattack: ['kingsideAttack'],
  mates: ['backRankMate', 'smotheredMate', 'anastasiaMate', 'arabianMate', 'bodenMate', 'operaMate', 'hookMate', 'pillsburysMate', 'dovetailMate', 'doubleBishopMate'],
};
const replay = (fen: string, moves: string[]) => {
  const c = new Chess(fen);
  for (const u of moves) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || undefined });
  return c;
};

describe('middlegame course', () => {
  it('has 12 chapters, each with a coaching card and 12 positions', () => {
    expect(COURSE).toHaveLength(12);
    for (const l of COURSE_LESSONS) {
      expect(l.tasks.length, l.id).toBe(12);
      expect(l.card?.spot.length, l.id).toBeGreaterThanOrEqual(2);
      expect(getLesson(l.id)?.id).toBe(l.id);
    }
  });
  for (const [ch, list] of Object.entries(data.chapters)) {
    it(`${ch}: on-theme, middlegame, rising 1300→1800, legal`, () => {
      expect(list).toHaveLength(12);
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        expect(THEMES[ch].some((t) => p.themes.includes(t)), p.id).toBe(true);
        const move = Number(p.fen.split(' ')[5]);
        expect(move).toBeGreaterThanOrEqual(12);
        expect(move).toBeLessThanOrEqual(35);
        expect(p.rating).toBeGreaterThanOrEqual(1300);
        expect(p.rating).toBeLessThan(1800);
        if (i) expect(p.rating).toBeGreaterThanOrEqual(list[i - 1].rating);
        replay(p.fen, p.moves);
      }
    });
  }
  it('"Safe or blunder?" items are consistent and legal', () => {
    expect(JUDGE.length).toBeGreaterThanOrEqual(30);
    const kinds = new Set(JUDGE.map((j) => j.verdict));
    expect(kinds.has('safe') && kinds.has('blunder')).toBe(true);
    for (const j of JUDGE) {
      replay(j.fen, [j.candidate]);
      if (j.verdict === 'blunder') {
        expect(j.loss).toBeGreaterThanOrEqual(200);
        expect(j.refutation.length).toBeGreaterThan(0);
        replay(j.fen, [j.candidate, ...j.refutation]);
      } else {
        expect(j.loss).toBeLessThanOrEqual(30);
        expect(j.refutation).toHaveLength(0);
      }
    }
    expect(quickBlunderCheck().tasks).toHaveLength(6);
  });
});
