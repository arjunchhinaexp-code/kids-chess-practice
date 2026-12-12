import { buildOpening, tokenize, type Opening, type OpeningSource, type LineSource } from '../../engine/openingTree';
import { Chess } from 'chess.js';
import { italian } from './italian';
import { london } from './london';
import { caroKann } from './caroKann';
import { qgd } from './qgd';
import { kia } from './kia';
import { londonTraps, caroTraps } from './generatedTraps';

/**
 * Keep only real-game lines where *your* side followed your repertoire:
 * while the position is still in the hand-written tree, every move by your
 * side must be one of the tree's moves. Once the opponent leaves theory, anything goes.
 */
export function followsRepertoire(src: OpeningSource, line: LineSource): boolean {
  const tree = buildOpening(src);
  let node: Opening['root'] | null = tree.root;
  const c = new Chess();
  for (const t of tokenize(line.pgn)) {
    const turn = c.turn();
    let san: string;
    try {
      san = c.move(t.san).san;
    } catch {
      return false;
    }
    if (t.mistake) break; // the trap itself starts here
    if (!node) continue;
    const next: Opening['root'] | undefined = node.children.find((ch) => ch.san === san);
    if (turn === src.side && node.children.some((ch) => ch.color === src.side) && !next) return false;
    node = next ?? null;
  }
  return true;
}

// The London is a flexible set-up (Nf3/e3/c3 in any order), so its real-game lines are only
// required to start 1.d4 with an early Bf4 and to contain no bad moves by you (checked when built).
// The Caro-Kann must follow your exact repertoire moves.
const withTraps = (src: OpeningSource, traps: LineSource[], strict: boolean): OpeningSource => {
  const ok = traps.filter((l) => l.kind === 'alt' || !strict || followsRepertoire(src, l));
  const keptIds = new Set(ok.filter((l) => l.kind !== 'alt').map((l) => l.id.slice(2)));
  return { ...src, lines: [...src.lines, ...ok.filter((l) => l.kind !== 'alt' || keptIds.has(l.id.slice(2)))] };
};

export const OPENING_SOURCES = [kia, italian, withTraps(london, londonTraps, false), withTraps(caroKann, caroTraps, true), qgd];

/** Kids learn one opening (their coach's choice): the King's Indian Attack. */
export const KID_OPENING_IDS = ['kia'];
/** The grown-up's repertoire: London as White, Caro-Kann as Black. */
export const ADULT_OPENING_IDS = ['london', 'caro-kann'];

let cache: Opening[] | null = null;
export function getOpenings(): Opening[] {
  return (cache ??= OPENING_SOURCES.map(buildOpening));
}
export function openingsFor(track: 'kid' | 'adult'): Opening[] {
  const ids = track === 'kid' ? KID_OPENING_IDS : ADULT_OPENING_IDS;
  return ids.map((id) => getOpenings().find((o) => o.id === id)!);
}
export function getOpening(id: string): Opening | undefined {
  return getOpenings().find((o) => o.id === id);
}
