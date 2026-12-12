import { Chess } from 'chess.js';
import { parsePlacement, parseUci, type Square } from './chessUtil';

/** [id, fen, moves (uci, space separated), rating, themes] as stored in public/puzzles/r<band>.json */
export type PuzzleTuple = [string, string, string, number, string] | [string, string, string, number, string, string];

export interface Puzzle {
  id: string;
  fen: string; // position before the opponent's first move
  moves: string[]; // moves[0] = opponent, then you, opponent, you...
  rating: number;
  themes: string[];
  /** For opening puzzles: the variation it came from, e.g. "Advance Variation". */
  variation?: string;
}

export const toPuzzle = (t: PuzzleTuple): Puzzle => ({
  id: t[0],
  fen: t[1],
  moves: t[2].split(' '),
  rating: t[3],
  themes: t[4].split(' '),
  variation: t[5] || undefined,
});

export interface ThemeDef {
  id: string;
  label: string;
  kid?: boolean;
}

export const THEMES: ThemeDef[] = [
  { id: 'all', label: 'Mixed', kid: true },
  { id: 'op:london:early', label: '♙ London traps (≤ move 12)' },
  { id: 'op:london:mid', label: '♙ London middlegame' },
  { id: 'op:caro:early', label: '♟ Caro-Kann traps (≤ move 12)' },
  { id: 'op:caro:mid', label: '♟ Caro-Kann middlegame' },
  { id: 'mateIn1', label: 'Mate in 1', kid: true },
  { id: 'mateIn2', label: 'Mate in 2', kid: true },
  { id: 'mateIn3', label: 'Mate in 3' },
  { id: 'hangingPiece', label: 'Free piece', kid: true },
  { id: 'fork', label: 'Fork', kid: true },
  { id: 'pin', label: 'Pin' },
  { id: 'skewer', label: 'Skewer' },
  { id: 'discoveredAttack', label: 'Discovered attack' },
  { id: 'backRankMate', label: 'Back rank', kid: true },
  { id: 'sacrifice', label: 'Sacrifice' },
  { id: 'deflection', label: 'Deflection' },
  { id: 'endgame', label: 'Endgame' },
  { id: 'opening', label: 'Opening traps' },
  { id: 'defensiveMove', label: 'Defend!' },
];

export const BANDS = Array.from({ length: 21 }, (_, i) => 400 + i * 100);
export const bandOf = (r: number) => Math.max(400, Math.min(2400, Math.floor(r / 100) * 100));

const bandCache = new Map<number, Promise<Puzzle[]>>();
export function loadBand(band: number): Promise<Puzzle[]> {
  let p = bandCache.get(band);
  if (!p) {
    p = fetch(`/puzzles/r${band}.json`)
      .then((r) => {
        if (!r.ok) throw new Error(`puzzles ${band}: ${r.status}`);
        return r.json() as Promise<PuzzleTuple[]>;
      })
      .then((list) => list.map(toPuzzle));
    p.catch(() => bandCache.delete(band));
    bandCache.set(band, p);
  }
  return p;
}

/** Choose a puzzle near the target rating, for a theme, avoiding recently played ones. */
export function choosePuzzle(
  pool: Puzzle[],
  target: number,
  theme: string,
  recent: Set<string>,
  rnd = Math.random,
  maxPieces = 32,
): Puzzle | null {
  const ok = pool.filter(
    (p) =>
      !recent.has(p.id) &&
      (theme === 'all' || p.themes.includes(theme)) &&
      (maxPieces >= 32 || parsePlacement(p.fen).length <= maxPieces),
  );
  for (const win of [100, 200, 350, 600, 2000]) {
    const near = ok.filter((p) => Math.abs(p.rating - target) <= win);
    if (near.length) return near[Math.floor(rnd() * near.length)];
  }
  return null;
}

const openingCache = new Map<string, Promise<Puzzle[]>>();
/** Real tactics from one of your openings (built from Lichess opening tags). */
export function loadOpeningSet(id: string): Promise<Puzzle[]> {
  let p = openingCache.get(id);
  if (!p) {
    p = fetch(`/puzzles/open-${id}.json`)
      .then((r) => {
        if (!r.ok) throw new Error(`opening puzzles ${id}: ${r.status}`);
        return r.json() as Promise<PuzzleTuple[]>;
      })
      .then((l) => l.map(toPuzzle));
    p.catch(() => openingCache.delete(id));
    openingCache.set(id, p);
  }
  return p;
}

export async function nextPuzzle(
  target: number,
  theme: string,
  recent: Set<string>,
  maxPieces = 32,
): Promise<Puzzle | null> {
  if (theme.startsWith('op:')) {
    // op:<london|caro>[:early|:mid]
    const [, set, phase] = theme.split(':');
    const pool = (await loadOpeningSet(set)).filter((p) => {
      const move = Number(p.fen.split(' ')[5]);
      return phase === 'early' ? move <= 12 : phase === 'mid' ? move > 12 : true;
    });
    return choosePuzzle(pool, target, 'all', recent);
  }
  const b = bandOf(target);
  const bands = [b, b - 100, b + 100, b - 200, b + 200].filter((x) => BANDS.includes(x));
  // Load the closest band first; widen only if needed (rare themes).
  let pool: Puzzle[] = [];
  for (let i = 0; i < bands.length; i++) {
    pool = pool.concat(await loadBand(bands[i]));
    if (i >= 2 || theme === 'all') {
      const p = choosePuzzle(pool, target, theme, recent, Math.random, maxPieces);
      if (p) return p;
    }
  }
  return choosePuzzle(pool, target, theme, recent, Math.random, maxPieces);
}

export type MoveVerdict = 'correct' | 'solved' | 'wrong';

/**
 * Check the user's move at solution index `idx` (odd index).
 * Any move that gives checkmate also counts (like on Lichess).
 */
export function checkMove(p: Puzzle, fenBefore: string, idx: number, from: Square, to: Square): {
  verdict: MoveVerdict;
  fen?: string;
  san?: string;
} {
  const expected = parseUci(p.moves[idx]);
  const c = new Chess(fenBefore);
  let m;
  try {
    m = c.move({ from, to, promotion: expected.from === from && expected.to === to ? expected.promotion ?? 'q' : 'q' });
  } catch {
    return { verdict: 'wrong' };
  }
  const isExpected = expected.from === from && expected.to === to;
  if (c.isCheckmate()) return { verdict: 'solved', fen: c.fen(), san: m.san };
  if (!isExpected) return { verdict: 'wrong' };
  return { verdict: idx + 1 >= p.moves.length ? 'solved' : 'correct', fen: c.fen(), san: m.san };
}

export const userColor = (p: Puzzle): 'w' | 'b' => (p.fen.split(' ')[1] === 'w' ? 'b' : 'w');
