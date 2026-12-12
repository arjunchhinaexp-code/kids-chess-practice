import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { OPENING_SOURCES } from '../src/content/openings';
import { buildOpening, safeAlternatives } from '../src/engine/openingTree';

describe('opening trees', () => {
  for (const src of OPENING_SOURCES) {
    describe(src.name, () => {
      const op = buildOpening(src);
      it('every line is legal', () => {
        expect(op.lines.length).toBe(src.lines.length);
        for (const l of op.lines) expect(l.nodes.length).toBeGreaterThan(3);
      });
      it('line ids are unique', () => {
        expect(new Set(op.lines.map((l) => l.id)).size).toBe(op.lines.length);
      });
      it('danger lines have a safe alternative in the tree', () => {
        for (const l of op.lines.filter((l) => l.kind === 'danger')) {
          expect(l.mistakeIndex, l.id).toBeGreaterThanOrEqual(0);
          expect(l.nodes[l.mistakeIndex].color, l.id).toBe(op.side);
          expect(safeAlternatives(op, l).length, l.id).toBeGreaterThan(0);
        }
      });
      it('trap lines contain an opponent mistake', () => {
        for (const l of op.lines.filter((l) => l.kind === 'trap')) {
          expect(l.mistakeIndex, l.id).toBeGreaterThanOrEqual(0);
          expect(l.nodes[l.mistakeIndex].color, l.id).not.toBe(op.side);
        }
      });
      it('mates claimed in notes really are mate', () => {
        for (const l of op.lines) {
          const last = l.nodes[l.nodes.length - 1];
          if (last.san?.endsWith('#')) expect(new Chess(last.fen).isCheckmate()).toBe(true);
        }
      });
    });
  }
  it('known checkmates', () => {
    const ops = OPENING_SOURCES.map(buildOpening);
    const mates = ops.flatMap((o) => o.lines).filter((l) => !/^[tbs]-/.test(l.id) && l.nodes.at(-1)!.san!.endsWith('#'));
    expect(mates.map((l) => l.id).sort()).toEqual(['legal-mate', 'ne6-danger', 'shilling-danger', 'smothered-danger']);
  });
});
