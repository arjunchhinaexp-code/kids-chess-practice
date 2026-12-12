import { Chess } from 'chess.js';
import { FILES } from './chessUtil';

/**
 * The kids' "Checkmate ladder": mate-in-1 positions generated on the fly,
 * from very simple (two rooks vs a lone king) to harder, one idea per level.
 */

export interface MateLevel {
  level: number;
  name: string;
  emoji: string;
  /** One sentence about the new idea, shown on the level-up card. */
  idea: string;
  /** Most mating moves allowed (keeps the answer clear). */
  maxMates: number;
  maxPieces: number;
  /** Levels 9–10 use real Lichess puzzles instead of generated ones. */
  lichess?: { maxPieces: number };
}

export const MATE_LEVELS: MateLevel[] = [
  { level: 1, name: 'Two rooks', emoji: '🏰', idea: 'One rook blocks a row, the other rook gives checkmate on the edge.', maxMates: 3, maxPieces: 4 },
  { level: 2, name: 'Queen + rook', emoji: '👑', idea: 'The queen and rook team up, just like two rooks.', maxMates: 4, maxPieces: 4 },
  { level: 3, name: 'Two queens', emoji: '👑👑', idea: 'Two queens are super strong. Find a checkmate!', maxMates: 16, maxPieces: 4 },
  { level: 4, name: 'Queen + king', emoji: '🤝', idea: 'Now your king helps! It protects the queen or guards the escape squares.', maxMates: 4, maxPieces: 3 },
  { level: 5, name: 'Rook + king', emoji: '♜', idea: 'Kings face each other, then the rook gives checkmate on the edge.', maxMates: 3, maxPieces: 3 },
  { level: 6, name: 'Pawn wall', emoji: '🧱', idea: 'The king is stuck behind its own pawns. Attack the back row!', maxMates: 3, maxPieces: 8 },
  { level: 7, name: 'Careful!', emoji: '🛡️', idea: 'Black has a helper now. Make sure it can’t capture or block your checkmate.', maxMates: 3, maxPieces: 5 },
  { level: 8, name: 'Helpers', emoji: '🐴', idea: 'A bishop or knight protects your queen right next to the king.', maxMates: 3, maxPieces: 5 },
  { level: 9, name: 'Real puzzles', emoji: '🧩', idea: 'Puzzles from real games, with only a few pieces.', maxMates: 9, maxPieces: 10, lichess: { maxPieces: 10 } },
  { level: 10, name: 'Real puzzles+', emoji: '🏆', idea: 'Real games with lots of pieces. You’re a checkmate expert!', maxMates: 9, maxPieces: 32, lichess: { maxPieces: 32 } },
];

export const MAX_LEVEL = MATE_LEVELS.length;
export const getLevel = (n: number) => MATE_LEVELS[Math.max(1, Math.min(MAX_LEVEL, n)) - 1];

export interface MatePosition {
  fen: string;
  /** All mating moves (uci). */
  mates: string[];
  level: number;
}

// ---------- random helpers ----------
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
type Rng = () => number;
const int = (rng: Rng, lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1)); // inclusive
const pick = <T,>(rng: Rng, xs: T[]) => xs[Math.floor(rng() * xs.length)];

// Board as map "f,r" (0-based file, 1-based rank) -> piece letter (uppercase = White).
type Pos = Map<string, string>;
const k = (f: number, r: number) => `${f},${r}`;
const free = (b: Pos, f: number, r: number) => f >= 0 && f < 8 && r >= 1 && r <= 8 && !b.has(k(f, r));
const dist = (a: [number, number], b: [number, number]) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

function randomFree(rng: Rng, b: Pos, ranks: [number, number], files: [number, number] = [0, 7], avoid: [number, number][] = [], minDist = 0) {
  for (let i = 0; i < 60; i++) {
    const f = int(rng, files[0], files[1]);
    const r = int(rng, ranks[0], ranks[1]);
    if (free(b, f, r) && avoid.every((a) => dist(a, [f, r]) >= minDist)) return [f, r] as [number, number];
  }
  return null;
}

// ---------- level recipes (Black king on the 8th rank, White to move) ----------
type Recipe = (rng: Rng) => Pos | null;

function edgeKing(rng: Rng, b: Pos, files: [number, number] = [0, 7]): [number, number] {
  const bk: [number, number] = [int(rng, files[0], files[1]), 8];
  b.set(k(...bk), 'k');
  return bk;
}
function farWhiteKing(rng: Rng, b: Pos, bk: [number, number]) {
  const wk = randomFree(rng, b, [1, 4], [0, 7], [bk], 4);
  if (!wk) return false;
  b.set(k(...wk), 'K');
  return true;
}
/** A piece that guards the 7th rank, far enough from the king not to be captured. */
function cutter(rng: Rng, b: Pos, bk: [number, number], piece: string) {
  const files = [...Array(8).keys()].filter((f) => Math.abs(f - bk[0]) >= 2);
  const f = pick(rng, files);
  if (!free(b, f, 7)) return false;
  b.set(k(f, 7), piece);
  return true;
}
function mover(rng: Rng, b: Pos, bk: [number, number], piece: string) {
  const sq = randomFree(rng, b, [1, 5], [0, 7], [bk], 3);
  if (!sq) return false;
  b.set(k(...sq), piece);
  return true;
}

const RECIPES: Record<number, Recipe> = {
  1: (rng) => {
    const b: Pos = new Map();
    const bk = edgeKing(rng, b);
    if (!cutter(rng, b, bk, 'R') || !mover(rng, b, bk, 'R') || !farWhiteKing(rng, b, bk)) return null;
    return b;
  },
  2: (rng) => {
    const b: Pos = new Map();
    const bk = edgeKing(rng, b);
    const [c, m] = rng() < 0.5 ? ['R', 'Q'] : ['Q', 'R'];
    if (!cutter(rng, b, bk, c) || !mover(rng, b, bk, m) || !farWhiteKing(rng, b, bk)) return null;
    return b;
  },
  3: (rng) => {
    const b: Pos = new Map();
    const bk = edgeKing(rng, b);
    if (!cutter(rng, b, bk, 'Q') || !mover(rng, b, bk, 'Q') || !farWhiteKing(rng, b, bk)) return null;
    return b;
  },
  4: (rng) => {
    const b: Pos = new Map();
    const bk = edgeKing(rng, b);
    const wkF = bk[0] + int(rng, -1, 1);
    if (!free(b, wkF, 6)) return null;
    b.set(k(wkF, 6), 'K');
    const q = randomFree(rng, b, [1, 6], [0, 7], [bk], 2);
    if (!q) return null;
    b.set(k(...q), 'Q');
    return b;
  },
  5: (rng) => {
    const b: Pos = new Map();
    const bk = edgeKing(rng, b, [1, 6]);
    b.set(k(bk[0], 6), 'K'); // opposition
    const r = randomFree(rng, b, [1, 4], [0, 7], [bk], 3);
    if (!r) return null;
    b.set(k(...r), 'R');
    return b;
  },
  6: (rng) => {
    const b: Pos = new Map();
    const bk = edgeKing(rng, b, [1, 7]);
    for (const df of [-1, 0, 1]) if (bk[0] + df >= 0 && bk[0] + df <= 7) b.set(k(bk[0] + df, 7), 'p');
    const wk = randomFree(rng, b, [1, 1], [0, 7]);
    if (!wk) return null;
    b.set(k(...wk), 'K');
    // White pawns in front of the white king (a safe king too).
    for (const df of [-1, 0, 1]) if (free(b, wk[0] + df, 2) && rng() < 0.7) b.set(k(wk[0] + df, 2), 'P');
    const piece = rng() < 0.5 ? 'R' : 'Q';
    const sq = randomFree(rng, b, [1, 5], [0, 7], [bk], 3);
    if (!sq) return null;
    b.set(k(...sq), piece);
    return b;
  },
  7: (rng) => {
    // A simple mate (levels 1, 2, 4 or 6) plus one black defender.
    const base = RECIPES[pick(rng, [1, 2, 4, 6])](rng);
    if (!base) return null;
    const bk = [...base.entries()].find(([, p]) => p === 'k')![0].split(',').map(Number) as [number, number];
    const sq = randomFree(rng, base, [2, 8], [0, 7], [bk], 1);
    if (!sq) return null;
    base.set(k(...sq), pick(rng, ['r', 'b']));
    return base;
  },
  8: (rng) => {
    // Build it backwards: pick the mating square next to the king, put a helper
    // that protects it, then a queen that can reach it.
    const b: Pos = new Map();
    const bk = edgeKing(rng, b, [1, 6]);
    const t: [number, number] = [bk[0] + int(rng, -1, 1), 7];
    const helper = rng() < 0.5 ? 'B' : 'N';
    const hOpts: [number, number][] =
      helper === 'N'
        ? [[1, -2], [-1, -2], [2, -1], [-2, -1]].map(([df, dr]) => [t[0] + df, t[1] + dr] as [number, number])
        : [[1, -1], [-1, -1]].flatMap(([df, dr]) =>
            [2, 3, 4].map((d) => [t[0] + df * d, t[1] + dr * d] as [number, number]),
          );
    const h = pick(rng, hOpts.filter(([f, r]) => free(b, f, r)));
    if (!h) return null;
    b.set(k(...h), helper);
    const dirs = [[0, -1], [1, -1], [-1, -1], [1, 0], [-1, 0]];
    const [df, dr] = pick(rng, dirs);
    const d = int(rng, 2, 5);
    const q: [number, number] = [t[0] + df * d, t[1] + dr * d];
    if (!free(b, ...q)) return null;
    b.set(k(...q), 'Q');
    return farWhiteKing(rng, b, bk) ? b : null;
  },
};

// ---------- symmetry + FEN ----------
function transform(b: Pos, rng: Rng, allowRotate: boolean, level: number): { pos: Pos; blackToMove: boolean } {
  // Levels 1–3: always White, king on the top edge (just mirrored left/right).
  // From level 4: the king can be on a side edge, and sometimes you play Black.
  const mirror = rng() < 0.5;
  const rotate = level >= 4 && allowRotate && rng() < 0.4;
  const swap = level >= 4 && rng() < 0.3;
  const out: Pos = new Map();
  for (const [key, p] of b) {
    let [f, r] = key.split(',').map(Number);
    if (mirror) f = 7 - f;
    if (rotate) [f, r] = [r - 1, 8 - f]; // rank 8 -> h-file
    let piece = p;
    if (swap) {
      r = 9 - r;
      piece = p === p.toUpperCase() ? p.toLowerCase() : p.toUpperCase();
    }
    out.set(k(f, r), piece);
  }
  return { pos: out, blackToMove: swap };
}

export function toFen(b: Pos, blackToMove: boolean): string {
  const rows: string[] = [];
  for (let r = 8; r >= 1; r--) {
    let row = '';
    let empty = 0;
    for (let f = 0; f < 8; f++) {
      const p = b.get(k(f, r));
      if (!p) empty++;
      else {
        if (empty) row += empty;
        empty = 0;
        row += p;
      }
    }
    rows.push(row + (empty ? empty : ''));
  }
  return `${rows.join('/')} ${blackToMove ? 'b' : 'w'} - - 0 1`;
}

/** Check a candidate position. Returns the mating moves, or null if it's not a good puzzle. */
export function validate(fen: string, lv: MateLevel): string[] | null {
  let c: Chess;
  try {
    c = new Chess(fen);
  } catch {
    return null;
  }
  if (c.inCheck() || c.isGameOver()) return null;
  // The side NOT to move must not be in check either.
  const parts = fen.split(' ');
  parts[1] = parts[1] === 'w' ? 'b' : 'w';
  try {
    if (new Chess(parts.join(' ')).inCheck()) return null;
  } catch {
    return null;
  }
  const moves = c.moves({ verbose: true });
  const mates = moves.filter((m) => m.san.endsWith('#'));
  if (mates.length < 1 || mates.length > lv.maxMates) return null;
  // No stalemate traps that a child might stumble into by accident is fine; just make sure
  // the board isn't overcrowded for the level.
  if (fen.split(' ')[0].replace(/[^a-zA-Z]/g, '').length > lv.maxPieces) return null;

  if (lv.level === 7) {
    // The defender must matter: some checking move is spoiled by it (captured or blocked).
    const spoiled = moves.some((m) => {
      if (!m.san.endsWith('+')) return false;
      const after = new Chess(c.fen());
      after.move(m.san);
      return after.moves({ verbose: true }).some((r) => r.piece !== 'k');
    });
    if (!spoiled) return null;
  }
  if (lv.level === 8) {
    // Every mate is the queen landing next to the king, protected by the helper.
    const kingSq = c
      .board()
      .flat()
      .find((p) => p && p.type === 'k' && p.color !== c.turn())!.square;
    const kf = FILES.indexOf(kingSq[0]);
    const kr = Number(kingSq[1]);
    const ok = mates.every(
      (m) => m.piece === 'q' && Math.max(Math.abs(FILES.indexOf(m.to[0]) - kf), Math.abs(Number(m.to[1]) - kr)) === 1,
    );
    if (!ok) return null;
  }
  return mates.map((m) => `${m.from}${m.to}${m.promotion ?? ''}`);
}

/** Generate a mate-in-1 for a level (1–8). Deterministic for a given seed. */
export function generateMate(level: number, seed: number): MatePosition {
  const lv = getLevel(level);
  if (lv.lichess) throw new Error(`level ${level} uses real puzzles`);
  const rng = mulberry32(seed);
  for (let attempt = 0; attempt < 5000; attempt++) {
    const b = RECIPES[lv.level](rng);
    if (!b) continue;
    const hasPawns = [...b.values()].some((p) => p.toLowerCase() === 'p');
    const { pos, blackToMove } = transform(b, rng, !hasPawns, lv.level);
    const fen = toFen(pos, blackToMove);
    const mates = validate(fen, lv);
    if (mates) return { fen, mates, level: lv.level };
  }
  throw new Error(`could not generate level ${level}`);
}

// ---------- progress rules ----------
export interface LadderState {
  level: number;
  streak: number;
  misses: number;
  best: number;
  updatedAt: number;
}
export const LEVEL_UP_STREAK = 5;
export const LEVEL_DOWN_MISSES = 3;
export const newLadder = (): LadderState => ({ level: 1, streak: 0, misses: 0, best: 1, updatedAt: Date.now() });

export type LadderOutcome = 'clean' | 'helped' | 'miss';
/**
 * clean  = solved with no wrong move and no hint → counts toward moving up
 * helped = solved after a small hint → no change
 * miss   = a wrong move or the arrow hint → counts toward moving down
 */
export function ladderStep(s: LadderState, outcome: LadderOutcome): { state: LadderState; change: 'up' | 'down' | null } {
  const n = { ...s, updatedAt: Date.now() };
  if (outcome === 'clean') {
    n.streak += 1;
    if (n.streak >= LEVEL_UP_STREAK && n.level < MAX_LEVEL) {
      n.level += 1;
      n.streak = 0;
      n.misses = 0;
      n.best = Math.max(n.best, n.level);
      return { state: n, change: 'up' };
    }
  } else if (outcome === 'miss') {
    n.streak = 0;
    n.misses += 1;
    if (n.misses >= LEVEL_DOWN_MISSES && n.level > 1) {
      n.level -= 1;
      n.misses = 0;
      return { state: n, change: 'down' };
    }
  }
  return { state: n, change: null };
}
