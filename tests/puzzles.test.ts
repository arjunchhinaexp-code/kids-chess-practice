import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { Chess } from 'chess.js';
import { checkMove, choosePuzzle, toPuzzle, type PuzzleTuple } from '../src/engine/puzzles';
import { newRating, updateGlicko } from '../src/engine/glicko';

const band = (b: number) =>
  (JSON.parse(fs.readFileSync(`public/puzzles/r${b}.json`, 'utf8')) as PuzzleTuple[]).map(toPuzzle);

describe('puzzle data', () => {
  it('every puzzle in a sample band replays legally', () => {
    for (const p of band(1200).slice(0, 300)) {
      const c = new Chess(p.fen);
      for (const u of p.moves) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || undefined });
    }
  });
});

describe('checkMove', () => {
  it('accepts the solution and rejects other moves', () => {
    const p = band(1000).find((x) => x.moves.length >= 4)!;
    const c = new Chess(p.fen);
    const u0 = p.moves[0];
    c.move({ from: u0.slice(0, 2), to: u0.slice(2, 4), promotion: u0[4] || undefined });
    const u1 = p.moves[1];
    expect(checkMove(p, c.fen(), 1, u1.slice(0, 2) as never, u1.slice(2, 4) as never).verdict).toBe('correct');
    const other = c.moves({ verbose: true }).find((m) => m.from + m.to !== u1.slice(0, 4) && !m.san.endsWith('#'))!;
    expect(checkMove(p, c.fen(), 1, other.from, other.to).verdict).toBe('wrong');
  });
  it('accepts any mating move in mate-in-1', () => {
    const p = band(600).find((x) => x.themes.includes('mateIn1'))!;
    const c = new Chess(p.fen);
    const u0 = p.moves[0];
    c.move({ from: u0.slice(0, 2), to: u0.slice(2, 4), promotion: u0[4] || undefined });
    const mates = c.moves({ verbose: true }).filter((m) => m.san.endsWith('#'));
    for (const m of mates) expect(checkMove(p, c.fen(), 1, m.from, m.to).verdict).toBe('solved');
  });
});

describe('picker', () => {
  it('picks near the target and honours theme and recent', () => {
    const pool = band(1500);
    const p = choosePuzzle(pool, 1550, 'fork', new Set(), () => 0)!;
    expect(p.themes).toContain('fork');
    expect(Math.abs(p.rating - 1550)).toBeLessThanOrEqual(100);
    const again = choosePuzzle(pool, 1550, 'fork', new Set([p.id]), () => 0)!;
    expect(again.id).not.toBe(p.id);
  });
});

describe('glicko', () => {
  it('goes up on a win, down on a loss, and moves less as RD shrinks', () => {
    const r = newRating(1500);
    const win = updateGlicko(r, 1500, 75, 1);
    const loss = updateGlicko(r, 1500, 75, 0);
    expect(win.rating).toBeGreaterThan(1500);
    expect(loss.rating).toBeLessThan(1500);
    let s = r;
    for (let i = 0; i < 30; i++) s = updateGlicko(s, 1500, 75, i % 2 ? 1 : 0);
    const delta = updateGlicko(s, 1500, 75, 1).rating - s.rating;
    expect(delta).toBeLessThan(win.rating - 1500);
    expect(delta).toBeGreaterThan(0);
  });
});

describe('opening puzzle sets', () => {
  for (const [id, solver] of [['london', 'w'], ['caro', 'b']] as const) {
    it(`${id}: you solve from your side, early in the game, and every puzzle replays`, () => {
      const list = (JSON.parse(fs.readFileSync(`public/puzzles/open-${id}.json`, 'utf8')) as PuzzleTuple[]).map(toPuzzle);
      expect(list.length).toBeGreaterThan(3000);
      for (const p of list.slice(0, 400)) {
        const toMove = p.fen.split(' ')[1];
        expect(toMove === 'w' ? 'b' : 'w').toBe(solver);
        expect(Number(p.fen.split(' ')[5])).toBeLessThanOrEqual(25);
        const c = new Chess(p.fen);
        for (const u of p.moves) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || undefined });
      }
    });
  }
});
