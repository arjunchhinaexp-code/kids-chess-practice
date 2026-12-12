import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { Chess } from 'chess.js';
import type { Color, Square } from '../engine/chessUtil';
import { FILES, kingInCheckSquare, parsePlacement, turnOf } from '../engine/chessUtil';
import './board.css';

export interface BoardArrow {
  from: Square;
  to: Square;
  color: string;
  /** Anything the caller wants back on click. */
  id?: string;
  width?: number;
  dashed?: boolean;
}

export interface BoardHighlight {
  square: Square;
  color: string;
}

export interface BoardMark {
  square: Square;
  kind: 'star' | 'dot' | 'cross' | 'ring';
  color?: string;
}

export interface BoardProps {
  fen: string;
  orientation?: 'white' | 'black';
  /** Which colour the user may move. `false` = no moves. */
  movable?: Color | 'both' | false;
  /** Called with a legal move. Return false to snap the piece back. */
  onMove?: (from: Square, to: Square) => void;
  arrows?: BoardArrow[];
  onArrowClick?: (a: BoardArrow) => void;
  highlights?: BoardHighlight[];
  marks?: BoardMark[];
  lastMove?: [Square, Square] | null;
  onSquareClick?: (sq: Square) => void;
  coordinates?: boolean;
  showLegal?: boolean;
  /** Custom move rules (e.g. kid exercises without kings). Replaces chess.js legality. */
  dests?: (from: Square) => Square[];
  className?: string;
  theme?: 'kid' | 'adult';
}

const SQ = 100;

interface PieceOnBoard {
  key: string;
  type: string; // e.g. "wn"
  square: Square;
}

function toXY(sq: Square, flip: boolean) {
  const f = FILES.indexOf(sq[0]);
  const r = Number(sq[1]);
  return flip ? { x: (7 - f) * SQ, y: (r - 1) * SQ } : { x: f * SQ, y: (8 - r) * SQ };
}

function fromXY(x: number, y: number, flip: boolean): Square | null {
  const col = Math.floor(x / SQ);
  const row = Math.floor(y / SQ);
  if (col < 0 || col > 7 || row < 0 || row > 7) return null;
  const f = flip ? 7 - col : col;
  const r = flip ? row + 1 : 8 - row;
  return `${FILES[f]}${r}` as Square;
}

let keyCounter = 0;

/** Give pieces stable keys across positions so moves animate smoothly. */
function assignKeys(prev: PieceOnBoard[], fen: string): PieceOnBoard[] {
  const next = parsePlacement(fen);
  const unused = [...prev];
  const out: PieceOnBoard[] = [];
  const pending: { type: string; square: Square }[] = [];
  // Pass 1: pieces that did not move keep their key.
  for (const p of next) {
    const i = unused.findIndex((u) => u.type === p.type && u.square === p.square);
    if (i >= 0) {
      out.push(unused[i]);
      unused.splice(i, 1);
    } else pending.push(p);
  }
  // Pass 2: moved pieces take the key of the nearest vanished piece of the same type.
  for (const p of pending) {
    let best = -1;
    let bestD = Infinity;
    unused.forEach((u, i) => {
      if (u.type !== p.type) return;
      const a = toXY(u.square, false);
      const b = toXY(p.square, false);
      const d = Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    if (best >= 0) {
      out.push({ ...unused[best], square: p.square });
      unused.splice(best, 1);
    } else out.push({ key: `p${keyCounter++}`, ...p });
  }
  return out;
}

export function Board({
  fen,
  orientation = 'white',
  movable = false,
  onMove,
  arrows = [],
  onArrowClick,
  highlights = [],
  marks = [],
  lastMove,
  onSquareClick,
  coordinates = true,
  showLegal = true,
  dests,
  className,
  theme = 'adult',
}: BoardProps) {
  const flip = orientation === 'black';
  const svgRef = useRef<SVGSVGElement>(null);
  const [selected, setSelected] = useState<Square | null>(null);
  const [drag, setDrag] = useState<{ from: Square; x: number; y: number; active: boolean } | null>(null);
  const downInfo = useRef<{ sq: Square; x: number; y: number; wasSelected: boolean } | null>(null);
  const piecesRef = useRef<PieceOnBoard[]>([]);

  const pieces = useMemo(() => {
    piecesRef.current = assignKeys(piecesRef.current, fen);
    return piecesRef.current;
  }, [fen]);

  useEffect(() => {
    setSelected(null);
  }, [fen]);

  const chess = useMemo(() => {
    try {
      return new Chess(fen);
    } catch {
      return null;
    }
  }, [fen]);
  const turn = turnOf(fen);
  const canMoveColor = (c: Color) => movable === 'both' || movable === c;
  const occupied = useMemo(() => new Map(pieces.map((p) => [p.square, p.type])), [pieces]);

  function legalDestsFor(from: Square): Square[] {
    if (dests) return dests(from);
    if (!chess) return [];
    return chess.moves({ square: from, verbose: true }).map((m) => m.to as Square);
  }

  const legalDests = useMemo(() => {
    if (!selected) return [] as { to: Square; capture: boolean }[];
    return legalDestsFor(selected).map((to) => ({ to, capture: occupied.has(to) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chess, selected, dests, occupied]);

  const checkSq = useMemo(() => {
    try {
      return kingInCheckSquare(fen);
    } catch {
      return null;
    }
  }, [fen]);

  function pointToBoard(e: { clientX: number; clientY: number }) {
    const svg = svgRef.current!;
    const rect = svg.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 8 * SQ,
      y: ((e.clientY - rect.top) / rect.height) * 8 * SQ,
    };
  }

  function canPick(sq: Square) {
    const t = occupied.get(sq);
    if (!t || !onMove) return false;
    const c = t[0] as Color;
    return (dests ? true : c === turn) && canMoveColor(c);
  }

  function tryDest(from: Square, to: Square) {
    if (legalDestsFor(from).includes(to)) {
      onMove?.(from, to);
      setSelected(null);
      return true;
    }
    return false;
  }

  function onPointerDown(e: RPointerEvent<SVGSVGElement>) {
    const { x, y } = pointToBoard(e);
    const sq = fromXY(x, y, flip);
    if (!sq) return;
    onSquareClick?.(sq);
    if (selected && selected !== sq && tryDest(selected, sq)) {
      downInfo.current = null;
      return;
    }
    if (canPick(sq)) {
      downInfo.current = { sq, x, y, wasSelected: selected === sq };
      setSelected(sq);
      setDrag({ from: sq, x, y, active: false });
      svgRef.current?.setPointerCapture?.(e.pointerId);
    } else {
      setSelected(null);
      downInfo.current = null;
    }
  }

  function onPointerMove(e: RPointerEvent<SVGSVGElement>) {
    if (!drag) return;
    const { x, y } = pointToBoard(e);
    const d = downInfo.current;
    const active = drag.active || (!!d && Math.hypot(x - d.x, y - d.y) > 12);
    setDrag({ ...drag, x, y, active });
  }

  function onPointerUp(e: RPointerEvent<SVGSVGElement>) {
    const d = downInfo.current;
    if (drag?.active) {
      const { x, y } = pointToBoard(e);
      const sq = fromXY(x, y, flip);
      if (sq && sq !== drag.from) tryDest(drag.from, sq);
    } else if (d && d.wasSelected) {
      setSelected(null);
    }
    setDrag(null);
    downInfo.current = null;
  }

  const light = theme === 'kid' ? '#fbe8c8' : '#eeeed2';
  const dark = theme === 'kid' ? '#e3a05c' : '#769656';

  return (
    <div className={`board-wrap ${className ?? ''}`} data-fen={fen}>
      <svg
        ref={svgRef}
        className="board-svg"
        viewBox={`0 0 ${8 * SQ} ${8 * SQ}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          setDrag(null);
          downInfo.current = null;
        }}
      >
        {/* squares */}
        {Array.from({ length: 64 }, (_, i) => {
          const col = i % 8;
          const row = Math.floor(i / 8);
          const isLight = (col + row) % 2 === 0;
          return (
            <rect key={i} x={col * SQ} y={row * SQ} width={SQ} height={SQ} fill={isLight ? light : dark} />
          );
        })}
        {coordinates &&
          Array.from({ length: 8 }, (_, i) => {
            const fileLabel = flip ? FILES[7 - i] : FILES[i];
            const rankLabel = flip ? i + 1 : 8 - i;
            const bottomIsLight = (i + 7) % 2 === 0;
            const leftIsLight = i % 2 === 0;
            return (
              <g key={`c${i}`} className="coord">
                <text x={i * SQ + SQ - 6} y={8 * SQ - 6} textAnchor="end" fill={bottomIsLight ? dark : light}>
                  {fileLabel}
                </text>
                <text x={5} y={i * SQ + 20} fill={leftIsLight ? dark : light}>
                  {rankLabel}
                </text>
              </g>
            );
          })}
        {lastMove &&
          lastMove.map((sq) => {
            const { x, y } = toXY(sq, flip);
            return <rect key={`lm${sq}`} x={x} y={y} width={SQ} height={SQ} fill="rgba(255,235,59,0.45)" />;
          })}
        {highlights.map((h, i) => {
          const { x, y } = toXY(h.square, flip);
          return <rect key={`h${i}`} x={x} y={y} width={SQ} height={SQ} fill={h.color} />;
        })}
        {selected &&
          (() => {
            const { x, y } = toXY(selected, flip);
            return <rect x={x} y={y} width={SQ} height={SQ} fill="rgba(20,85,30,0.45)" />;
          })()}
        {checkSq &&
          (() => {
            const { x, y } = toXY(checkSq, flip);
            return <circle cx={x + SQ / 2} cy={y + SQ / 2} r={SQ * 0.5} fill="url(#checkGrad)" />;
          })()}
        <defs>
          <radialGradient id="checkGrad">
            <stop offset="0%" stopColor="rgba(255,0,0,1)" />
            <stop offset="45%" stopColor="rgba(231,0,0,0.8)" />
            <stop offset="100%" stopColor="rgba(169,0,0,0)" />
          </radialGradient>
        </defs>
        {/* pieces */}
        {pieces.map((p) => {
          const dragging = drag?.active && drag.from === p.square;
          const { x, y } = toXY(p.square, flip);
          return (
            <g
              key={p.key}
              className="piece"
              opacity={dragging ? 0.35 : 1}
              style={{ transform: `translate(${x}px, ${y}px)` }}
            >
              <use href={`#${p.type}`} transform={`scale(${SQ / 40})`} />
            </g>
          );
        })}
        {/* legal move dots */}
        {showLegal &&
          legalDests.map((d) => {
            const { x, y } = toXY(d.to, flip);
            return d.capture ? (
              <circle
                key={`ld${d.to}`}
                cx={x + SQ / 2}
                cy={y + SQ / 2}
                r={SQ * 0.44}
                fill="none"
                stroke="rgba(20,85,30,0.5)"
                strokeWidth={8}
              />
            ) : (
              <circle key={`ld${d.to}`} cx={x + SQ / 2} cy={y + SQ / 2} r={SQ * 0.16} fill="rgba(20,85,30,0.5)" />
            );
          })}
        {marks.map((m, i) => {
          const { x, y } = toXY(m.square, flip);
          const cx = x + SQ / 2;
          const cy = y + SQ / 2;
          if (m.kind === 'star')
            return (
              <text key={`m${i}`} x={cx} y={cy + 24} textAnchor="middle" fontSize={70} className="mark-star">
                ⭐
              </text>
            );
          if (m.kind === 'cross')
            return (
              <text key={`m${i}`} x={cx} y={cy + 24} textAnchor="middle" fontSize={70} fill={m.color ?? '#d00'}>
                ✕
              </text>
            );
          if (m.kind === 'ring')
            return (
              <circle
                key={`m${i}`}
                cx={cx}
                cy={cy}
                r={SQ * 0.44}
                fill="none"
                stroke={m.color ?? '#1e88e5'}
                strokeWidth={8}
              />
            );
          return <circle key={`m${i}`} cx={cx} cy={cy} r={SQ * 0.16} fill={m.color ?? '#1e88e5'} />;
        })}
        {/* arrows */}
        {arrows.map((a, i) => (
          <ArrowShape key={`a${i}${a.from}${a.to}`} a={a} flip={flip} onClick={onArrowClick} />
        ))}
        {/* dragged piece on top */}
        {drag?.active &&
          (() => {
            const p = pieces.find((pp) => pp.square === drag.from);
            if (!p) return null;
            return (
              <g style={{ transform: `translate(${drag.x - SQ / 2}px, ${drag.y - SQ / 2 - 30}px)` }} className="piece dragging">
                <use href={`#${p.type}`} transform={`scale(${(SQ / 40) * 1.15})`} />
              </g>
            );
          })()}
      </svg>
    </div>
  );
}

function ArrowShape({
  a,
  flip,
  onClick,
}: {
  a: BoardArrow;
  flip: boolean;
  onClick?: (a: BoardArrow) => void;
}) {
  const f = toXY(a.from, flip);
  const t = toXY(a.to, flip);
  const x1 = f.x + SQ / 2;
  const y1 = f.y + SQ / 2;
  const x2 = t.x + SQ / 2;
  const y2 = t.y + SQ / 2;
  const w = a.width ?? 18;
  const head = w * 2.2;
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const len = Math.hypot(x2 - x1, y2 - y1);
  // Knight moves: draw an L.
  const fd = Math.abs(t.x - f.x);
  const rd = Math.abs(t.y - f.y);
  const isKnight = (fd === SQ && rd === 2 * SQ) || (fd === 2 * SQ && rd === SQ);
  let d: string;
  let hx: number, hy: number, hang: number;
  if (isKnight) {
    // go the long way first, then turn
    const midX = fd > rd ? x2 : x1;
    const midY = fd > rd ? y1 : y2;
    const ang2 = Math.atan2(y2 - midY, x2 - midX);
    hx = x2 - Math.cos(ang2) * head;
    hy = y2 - Math.sin(ang2) * head;
    const sx = x1 + Math.cos(Math.atan2(midY - y1, midX - x1)) * 20;
    const sy = y1 + Math.sin(Math.atan2(midY - y1, midX - x1)) * 20;
    d = `M${sx},${sy} L${midX},${midY} L${hx},${hy}`;
    hang = ang2;
  } else {
    const sx = x1 + Math.cos(ang) * 20;
    const sy = y1 + Math.sin(ang) * 20;
    hx = x1 + Math.cos(ang) * (len - head);
    hy = y1 + Math.sin(ang) * (len - head);
    d = `M${sx},${sy} L${hx},${hy}`;
    hang = ang;
  }
  const tip = { x: hx + Math.cos(hang) * head, y: hy + Math.sin(hang) * head };
  const p1 = { x: hx + Math.cos(hang + Math.PI / 2) * head * 0.6, y: hy + Math.sin(hang + Math.PI / 2) * head * 0.6 };
  const p2 = { x: hx + Math.cos(hang - Math.PI / 2) * head * 0.6, y: hy + Math.sin(hang - Math.PI / 2) * head * 0.6 };
  return (
    <g
      className={`arrow ${onClick ? 'clickable' : ''}`}
      opacity={0.85}
      onPointerDown={
        onClick
          ? (e) => {
              e.stopPropagation();
            }
          : undefined
      }
      onClick={
        onClick
          ? (e) => {
              e.stopPropagation();
              onClick(a);
            }
          : undefined
      }
      style={{ pointerEvents: onClick ? 'auto' : 'none' }}
    >
      <path
        d={d}
        stroke={a.color}
        strokeWidth={w}
        fill="none"
        strokeLinejoin="round"
        strokeDasharray={a.dashed ? `${w * 1.2} ${w}` : undefined}
      />
      <polygon points={`${tip.x},${tip.y} ${p1.x},${p1.y} ${p2.x},${p2.y}`} fill={a.color} />
      {onClick && (
        <>
          <path d={d} stroke="transparent" strokeWidth={60} fill="none" />
          <circle cx={tip.x - Math.cos(hang) * 30} cy={tip.y - Math.sin(hang) * 30} r={45} fill="transparent" />
        </>
      )}
    </g>
  );
}
