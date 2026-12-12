import { useMemo } from 'react';
import { Chess } from 'chess.js';
import { FILES, type Square } from '../engine/chessUtil';

interface Props {
  fen: string;
  orientation?: 'white' | 'black';
  arrow?: { from: Square; to: Square; color: string } | null;
  arrows?: { from: Square; to: Square; color: string }[];
  lastMove?: { from: Square; to: Square } | null;
  className?: string;
}

const SQ = 40;

function xy(sq: Square, flip: boolean) {
  const f = FILES.indexOf(sq[0]);
  const r = Number(sq[1]);
  return flip ? { x: (7 - f) * SQ, y: (r - 1) * SQ } : { x: f * SQ, y: (8 - r) * SQ };
}

/** Small, static board used for thumbnails. */
export function MiniBoard({ fen, orientation = 'white', arrow, arrows = [], lastMove, className }: Props) {
  const flip = orientation === 'black';
  const pieces = useMemo(() => {
    const out: { t: string; sq: Square }[] = [];
    for (const row of new Chess(fen).board()) for (const p of row) if (p) out.push({ t: p.color + p.type, sq: p.square });
    return out;
  }, [fen]);
  return (
    <svg viewBox={`0 0 ${SQ * 8} ${SQ * 8}`} className={`mini-board ${className ?? ''}`}>
      {Array.from({ length: 64 }, (_, i) => {
        const c = i % 8;
        const r = Math.floor(i / 8);
        return (
          <rect key={i} x={c * SQ} y={r * SQ} width={SQ} height={SQ} fill={(c + r) % 2 ? '#b58863' : '#f0d9b5'} />
        );
      })}
      {lastMove &&
        [lastMove.from, lastMove.to].map((s) => {
          const p = xy(s, flip);
          return <rect key={s} x={p.x} y={p.y} width={SQ} height={SQ} fill="rgba(255,235,59,0.5)" />;
        })}
      {pieces.map((p) => {
        const { x, y } = xy(p.sq, flip);
        return <use key={p.sq} href={`#${p.t}`} x={x} y={y} />;
      })}
      {[...(arrow ? [arrow] : []), ...arrows].map((ar, i) => {
          const a = xy(ar.from, flip);
          const b = xy(ar.to, flip);
          const x1 = a.x + SQ / 2,
            y1 = a.y + SQ / 2,
            x2 = b.x + SQ / 2,
            y2 = b.y + SQ / 2;
          const ang = Math.atan2(y2 - y1, x2 - x1);
          const hl = 14;
          const hx = x2 - Math.cos(ang) * hl;
          const hy = y2 - Math.sin(ang) * hl;
          const p1 = `${hx + Math.cos(ang + Math.PI / 2) * 9},${hy + Math.sin(ang + Math.PI / 2) * 9}`;
          const p2 = `${hx + Math.cos(ang - Math.PI / 2) * 9},${hy + Math.sin(ang - Math.PI / 2) * 9}`;
          return (
            <g key={i} opacity={0.85}>
              <line x1={x1} y1={y1} x2={hx} y2={hy} stroke={ar.color} strokeWidth={7} />
              <polygon points={`${x2},${y2} ${p1} ${p2}`} fill={ar.color} />
            </g>
          );
        })}
    </svg>
  );
}
