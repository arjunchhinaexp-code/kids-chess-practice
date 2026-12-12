import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { generateMate, ladderStep, MATE_LEVELS, newLadder, LEVEL_UP_STREAK, LEVEL_DOWN_MISSES } from '../src/engine/mateLadder';

const pieceCount = (fen: string) => fen.split(' ')[0].replace(/[^a-zA-Z]/g, '').length;

describe('mate ladder generator', () => {
  for (const lv of MATE_LEVELS.filter((l) => !l.lichess)) {
    it(`level ${lv.level} (${lv.name}): 200 valid mate-in-1 positions`, () => {
      const t0 = performance.now();
      const fens = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const p = generateMate(lv.level, seed * 7919);
        fens.add(p.fen);
        const c = new Chess(p.fen);
        expect(c.inCheck()).toBe(false);
        expect(c.isGameOver()).toBe(false);
        const flipped = p.fen.split(' ');
        flipped[1] = flipped[1] === 'w' ? 'b' : 'w';
        expect(new Chess(flipped.join(' ')).inCheck()).toBe(false);
        const mates = c.moves({ verbose: true }).filter((m) => m.san.endsWith('#'));
        expect(mates.length).toBeGreaterThan(0);
        expect(mates.length).toBeLessThanOrEqual(lv.maxMates);
        expect(p.mates.sort()).toEqual(mates.map((m) => m.from + m.to + (m.promotion ?? '')).sort());
        expect(pieceCount(p.fen)).toBeLessThanOrEqual(lv.maxPieces);
      }
      expect(fens.size).toBeGreaterThan(150); // lots of variety
      expect((performance.now() - t0) / 200).toBeLessThan(50);
    }, 30000);
  }
  it('level 1 is just kings and two rooks', () => {
    for (let s = 1; s < 50; s++) {
      const fen = generateMate(1, s).fen.split(' ')[0];
      expect(fen.replace(/[^a-zA-Z]/g, '').split('').sort().join('')).toMatch(/^(KRRk|Kkrr)$/);
    }
  });
  it('levels 1–3: always White with the king on the top edge', () => {
    for (const L of [1, 2, 3])
      for (let s = 1; s < 60; s++) {
        const fen = generateMate(L, s).fen;
        expect(fen.split(' ')[1]).toBe('w');
        expect(fen.split('/')[0]).toMatch(/k/);
      }
  });
  it('from level 4 you sometimes play Black', () => {
    const fens = Array.from({ length: 100 }, (_, i) => generateMate(4, i + 1).fen);
    expect(fens.some((f) => f.includes(' b '))).toBe(true);
    expect(fens.some((f) => f.includes(' w '))).toBe(true);
  });
});

describe('ladder rules', () => {
  it(`moves up after ${LEVEL_UP_STREAK} clean solves`, () => {
    let s = newLadder();
    let change = null;
    for (let i = 0; i < LEVEL_UP_STREAK; i++) ({ state: s, change } = ladderStep(s, 'clean'));
    expect(change).toBe('up');
    expect(s.level).toBe(2);
    expect(s.best).toBe(2);
  });
  it('a hint does not count, a miss resets the streak', () => {
    let s = newLadder();
    for (let i = 0; i < 4; i++) s = ladderStep(s, 'clean').state;
    s = ladderStep(s, 'helped').state;
    expect(s.streak).toBe(4);
    s = ladderStep(s, 'miss').state;
    expect(s.streak).toBe(0);
  });
  it(`moves down after ${LEVEL_DOWN_MISSES} misses, never below 1`, () => {
    let s = { ...newLadder(), level: 3 };
    let change = null;
    for (let i = 0; i < LEVEL_DOWN_MISSES; i++) ({ state: s, change } = ladderStep(s, 'miss'));
    expect(change).toBe('down');
    expect(s.level).toBe(2);
    let one = newLadder();
    for (let i = 0; i < 10; i++) one = ladderStep(one, 'miss').state;
    expect(one.level).toBe(1);
  });
});
