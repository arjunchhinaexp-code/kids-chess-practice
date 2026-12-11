import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { LESSONS } from '../src/content/kids/lessons';
import { applyFreeMove, countColor, freeDests } from '../src/engine/freeMoves';
import { parsePlacement, type Square } from '../src/engine/chessUtil';

function bfsSolve(fen: string, done: (fen: string) => boolean, maxDepth: number): number {
  let frontier = [fen];
  const seen = new Set([fen.split(' ')[0]]);
  for (let d = 0; d <= maxDepth; d++) {
    if (frontier.some(done)) return d;
    const next: string[] = [];
    for (const f of frontier)
      for (const p of parsePlacement(f).filter((p) => p.type[0] === 'w'))
        for (const to of freeDests(f, p.square)) {
          const nf = applyFreeMove(f, p.square, to);
          const key = nf.split(' ')[0];
          if (!seen.has(key)) {
            seen.add(key);
            next.push(nf);
          }
        }
    frontier = next;
  }
  return Infinity;
}

describe('kid lessons', () => {
  for (const lesson of LESSONS) {
    describe(lesson.title, () => {
      lesson.tasks.forEach((t, i) => {
        it(`task ${i + 1}: ${t.prompt}`, () => {
          if (t.kind === 'eat') {
            expect(bfsSolve(t.fen, (f) => countColor(f, 'b') === 0, t.par)).toBe(t.par);
          } else if (t.kind === 'reach') {
            const piece = parsePlacement(t.fen).find((p) => p.type[0] === 'w')!;
            const done = (f: string) => parsePlacement(f).some((p) => p.square === t.target && p.type === piece.type);
            expect(bfsSolve(t.fen, done, t.par)).toBe(t.par);
          } else if (t.kind === 'play') {
            const c = new Chess(t.fen);
            // the side NOT to move must not be in check
            const parts = t.fen.split(' ');
            parts[1] = parts[1] === 'w' ? 'b' : 'w';
            expect(new Chess(parts.join(' ')).inCheck(), 'other side in check').toBe(false);
            if (t.mate) {
              const mates = c.moves({ verbose: true }).filter((m) => m.san.endsWith('#'));
              expect(mates.length).toBeGreaterThan(0);
            } else if (t.anyMove) {
              expect(c.moves().length).toBeGreaterThan(0);
            } else {
              expect(t.line?.length).toBeTruthy();
              for (const step of t.line!) {
                const alts = step.split('|');
                for (const uci of alts) {
                  const probe = new Chess(c.fen());
                  probe.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || undefined });
                }
                const uci = alts[0];
                c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || undefined });
              }
            }
          } else if (t.kind === 'choice' && t.options.includes('Checkmate!')) {
            const c = new Chess(t.fen);
            expect(c.inCheck()).toBe(true);
            expect(t.answer).toBe(c.isCheckmate() ? 1 : 0);
          } else if (t.kind === 'tap') {
            const c = new Chess(t.fen);
            for (const sq of t.answers) expect(c.get(sq as Square)).toBeTruthy();
          }
        });
      });
    });
  }
  it('free-piece lessons: the answer is a capture of an undefended piece', () => {
    const lesson = LESSONS.find((l) => l.id === 'free-pieces')!;
    for (const t of lesson.tasks) {
      if (t.kind !== 'play') continue;
      const c = new Chess(t.fen);
      const uci = t.line![0];
      const m = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4) });
      expect(m.captured).toBeTruthy();
      // no black recapture on that square
      const recaptures = c.moves({ verbose: true }).filter((x) => x.to === m.to);
      expect(recaptures, t.prompt).toHaveLength(0);
    }
  });
});
