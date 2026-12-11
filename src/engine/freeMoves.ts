import { FILES, parsePlacement, type Square } from './chessUtil';

/**
 * Move rules for kid "eat the pawns" / "reach the star" exercises:
 * one side moves on its own, the other side's pieces just sit there.
 * Normal piece movement, no check rules, no kings required.
 */
export function freeDests(fen: string, from: Square): Square[] {
  const pieces = new Map(parsePlacement(fen).map((p) => [p.square, p.type]));
  const t = pieces.get(from);
  if (!t) return [];
  const color = t[0];
  const kind = t[1];
  const f0 = FILES.indexOf(from[0]);
  const r0 = Number(from[1]);
  const out: Square[] = [];
  const at = (f: number, r: number) => (f >= 0 && f < 8 && r >= 1 && r <= 8 ? (`${FILES[f]}${r}` as Square) : null);
  const tryAdd = (f: number, r: number) => {
    const sq = at(f, r);
    if (!sq) return false;
    const occ = pieces.get(sq);
    if (!occ) {
      out.push(sq);
      return true;
    }
    if (occ[0] !== color) out.push(sq);
    return false;
  };
  const slide = (dirs: number[][]) => {
    for (const [df, dr] of dirs) for (let i = 1; i < 8 && tryAdd(f0 + df * i, r0 + dr * i); i++);
  };
  const ROOK = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const BISHOP = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  switch (kind) {
    case 'r':
      slide(ROOK);
      break;
    case 'b':
      slide(BISHOP);
      break;
    case 'q':
      slide([...ROOK, ...BISHOP]);
      break;
    case 'n':
      for (const [df, dr] of [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) tryAdd(f0 + df, r0 + dr);
      break;
    case 'k':
      for (const [df, dr] of [...ROOK, ...BISHOP]) tryAdd(f0 + df, r0 + dr);
      break;
    case 'p': {
      const dir = color === 'w' ? 1 : -1;
      const one = at(f0, r0 + dir);
      if (one && !pieces.has(one)) {
        out.push(one);
        const start = color === 'w' ? 2 : 7;
        const two = at(f0, r0 + 2 * dir);
        if (r0 === start && two && !pieces.has(two)) out.push(two);
      }
      for (const df of [-1, 1]) {
        const c = at(f0 + df, r0 + dir);
        const occ = c && pieces.get(c);
        if (c && occ && occ[0] !== color) out.push(c);
      }
      break;
    }
  }
  return out;
}

/** Apply a free move to a FEN placement (keeps the rest of the FEN). */
export function applyFreeMove(fen: string, from: Square, to: Square): string {
  const pieces = new Map(parsePlacement(fen).map((p) => [p.square, p.type]));
  const t = pieces.get(from)!;
  pieces.delete(from);
  pieces.set(to, t);
  const rows: string[] = [];
  for (let r = 8; r >= 1; r--) {
    let row = '';
    let empty = 0;
    for (let f = 0; f < 8; f++) {
      const p = pieces.get(`${FILES[f]}${r}` as Square);
      if (!p) empty++;
      else {
        if (empty) row += empty;
        empty = 0;
        row += p[0] === 'w' ? p[1].toUpperCase() : p[1];
      }
    }
    if (empty) row += empty;
    rows.push(row);
  }
  const rest = fen.split(' ').slice(1);
  return [rows.join('/'), ...(rest.length ? rest : ['w', '-', '-', '0', '1'])].join(' ');
}

export function countColor(fen: string, color: 'w' | 'b'): number {
  return parsePlacement(fen).filter((p) => p.type[0] === color).length;
}
