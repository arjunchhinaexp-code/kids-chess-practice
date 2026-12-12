import { describe, expect, it } from 'vitest';
import { getOpening } from '../src/content/openings';
import { caroTraps, londonTraps } from '../src/content/openings/generatedTraps';
import { safeAlternatives } from '../src/engine/openingTree';
import { chaptersOf, linesIn } from '../src/modes/Openings/chapters';

describe('grown-up repertoire', () => {
  for (const [id, gen] of [['london', londonTraps], ['caro-kann', caroTraps]] as const) {
    const op = getOpening(id)!;
    it(`${id}: generated traps and blunders are in the tree (replayed legally by buildOpening)`, () => {
      expect(gen.length).toBeGreaterThan(10);
      const inTree = op.lines.filter((l) => /^[tbs]-/.test(l.id));
      expect(inTree.length).toBeGreaterThan(10);
      // Everything in the tree came from the curated set (the repertoire filter may drop some).
      for (const l of inTree) expect(gen.some((g) => g.id === l.id)).toBe(true);
    });
    it(`${id}: traps = opponent's mistake, blunders = our mistake with a safe alternative`, () => {
      for (const l of op.lines.filter((x) => x.chapter.startsWith('Traps:') && x.kind === 'trap')) {
        expect(l.mistakeIndex, l.id).toBeGreaterThanOrEqual(0);
        expect(l.nodes[l.mistakeIndex].color, l.id).not.toBe(op.side);
        expect(l.nodes[l.mistakeIndex + 1]?.key, l.id).toBe(true);
      }
      for (const l of op.lines.filter((x) => x.kind === 'danger')) {
        expect(l.nodes[l.mistakeIndex].color, l.id).toBe(op.side);
        expect(safeAlternatives(op, l).length, l.id).toBeGreaterThan(0);
      }
    });
    it(`${id}: chapters group every line exactly once and the filter works`, () => {
      const ch = chaptersOf(op);
      expect(ch.reduce((n, c) => n + c.lines.length, 0)).toBe(op.lines.length);
      for (const c of ch) expect(linesIn(op, c.name).every((l) => l.chapter === c.name)).toBe(true);
      expect(ch.some((c) => c.group === 'traps')).toBe(true);
      expect(ch.some((c) => c.group === 'blunders')).toBe(true);
    });
    it(`${id}: every line starts with the repertoire moves`, () => {
      for (const l of op.lines) {
        const first = l.nodes.slice(0, 2).map((n) => n.san);
        if (id === 'london') expect(first[0], l.id).toBe('d4');
        else expect(first, l.id).toEqual(['e4', 'c6']);
      }
    });
  }
});
