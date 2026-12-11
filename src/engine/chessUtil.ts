import { Chess, type Move, type Square, type PieceSymbol, type Color } from 'chess.js';

export type { Square, Color, PieceSymbol, Move };

export const FILES = 'abcdefgh';

export const PIECE_NAMES: Record<PieceSymbol, string> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
};

export const colorName = (c: Color) => (c === 'w' ? 'White' : 'Black');

export function squareXY(sq: Square): { f: number; r: number } {
  return { f: FILES.indexOf(sq[0]), r: Number(sq[1]) };
}

export function xyToSquare(f: number, r: number): Square | null {
  if (f < 0 || f > 7 || r < 1 || r > 8) return null;
  return `${FILES[f]}${r}` as Square;
}

/** Parse a "e2e4" / "e7e8q" UCI string. */
export function parseUci(uci: string): { from: Square; to: Square; promotion?: PieceSymbol } {
  return {
    from: uci.slice(0, 2) as Square,
    to: uci.slice(2, 4) as Square,
    promotion: (uci[4] as PieceSymbol) || undefined,
  };
}

export const moveToUci = (m: { from: string; to: string; promotion?: string }) =>
  `${m.from}${m.to}${m.promotion ?? ''}`;

/** Try a move on a copy of the position. Returns null if illegal. */
export function tryMove(
  fen: string,
  move: string | { from: string; to: string; promotion?: string },
): { fen: string; move: Move } | null {
  const c = new Chess(fen);
  try {
    const m = c.move(move as never);
    return { fen: c.fen(), move: m };
  } catch {
    return null;
  }
}

/**
 * Plain-English description of a move, e.g.
 * "White's knight takes the pawn on e5 — check!"
 */
export function describeMove(m: Move): string {
  const who = `${colorName(m.color)}'s`;
  const piece = PIECE_NAMES[m.piece];
  let s: string;
  if (m.isKingsideCastle()) s = `${colorName(m.color)} castles on the king's side (short castle)`;
  else if (m.isQueensideCastle()) s = `${colorName(m.color)} castles on the queen's side (long castle)`;
  else if (m.isEnPassant()) s = `${who} pawn takes the pawn en passant, landing on ${m.to}`;
  else if (m.captured) s = `${who} ${piece} takes the ${PIECE_NAMES[m.captured]} on ${m.to}`;
  else s = `${who} ${piece} moves to ${m.to}`;
  if (m.promotion) s += ` and becomes a ${PIECE_NAMES[m.promotion]}`;
  if (m.san.endsWith('#')) s += ' — checkmate!';
  else if (m.san.endsWith('+')) s += ' — check!';
  return s;
}

/** Short version for cards: "Knight takes e5", "Pawn to d4". */
export function shortMove(m: Move): string {
  const p = PIECE_NAMES[m.piece];
  const P = p[0].toUpperCase() + p.slice(1);
  if (m.isKingsideCastle()) return 'Castle short';
  if (m.isQueensideCastle()) return 'Castle long';
  let s = m.captured ? `${P} takes ${m.to}` : `${P} to ${m.to}`;
  if (m.san.endsWith('#')) s += ' (mate!)';
  else if (m.san.endsWith('+')) s += ' (check)';
  return s;
}

export function kingInCheckSquare(fen: string): Square | null {
  const c = new Chess(fen);
  if (!c.inCheck()) return null;
  const turn = c.turn();
  for (const row of c.board())
    for (const p of row) if (p && p.type === 'k' && p.color === turn) return p.square;
  return null;
}

export function turnOf(fen: string): Color {
  return fen.split(' ')[1] as Color;
}

/** Set the side to move in a FEN (used for "free move" exercises with one side only). */
export function withTurn(fen: string, turn: Color): string {
  const parts = fen.split(' ');
  parts[1] = turn;
  parts[3] = '-';
  return parts.join(' ');
}

export function parsePlacement(fen: string): { type: string; square: Square }[] {
  const out: { type: string; square: Square }[] = [];
  const rows = fen.split(' ')[0].split('/');
  rows.forEach((row, i) => {
    let f = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) f += Number(ch);
      else {
        const color = ch === ch.toUpperCase() ? 'w' : 'b';
        out.push({ type: color + ch.toLowerCase(), square: `${FILES[f]}${8 - i}` as Square });
        f++;
      }
    }
  });
  return out;
}
