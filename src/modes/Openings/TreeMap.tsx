import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { chaptersOf, linesIn } from './chapters';
import { MiniBoard } from '../../board/MiniBoard';
import { getOpening } from '../../content/openings';
import { colorName, shortMove } from '../../engine/chessUtil';
import { mastery, type MasteryLevel } from '../../engine/leitner';
import { moveColor, type Opening, type TreeNode } from '../../engine/openingTree';
import { lineKey, useReviews } from '../../data/store';
import { TopBar } from '../../ui/TopBar';

interface MapNode {
  node: TreeNode;
  depth: number;
  y: number;
  /** Moves between the parent map node and this one. */
  steps: number;
  children: MapNode[];
  endsLines: string[];
}

const COL_W = 150;
const ROW_H = 132;
const BOX = 92;

function buildMap(op: Opening, chapter: string | null): { root: MapNode; all: MapNode[]; maxDepth: number; rows: number } {
  const lines = linesIn(op, chapter);
  const inChapter = new Set(lines.map((l) => l.id));
  const lineEnds = new Map<string, string[]>();
  for (const l of lines) {
    const last = l.nodes[l.nodes.length - 1].id;
    lineEnds.set(last, [...(lineEnds.get(last) ?? []), l.id]);
  }
  const all: MapNode[] = [];
  let row = 0;
  let maxDepth = 0;
  function visit(node: TreeNode, depth: number, steps: number): MapNode {
    const m: MapNode = { node, depth, y: 0, steps, children: [], endsLines: lineEnds.get(node.id) ?? [] };
    maxDepth = Math.max(maxDepth, depth);
    all.push(m);
    for (const c of node.children.filter((ch) => ch.lineIds.some((id) => inChapter.has(id)))) {
      let n = c;
      let s = 1;
      const kids = (x: TreeNode) => x.children.filter((ch) => ch.lineIds.some((id) => inChapter.has(id)));
      while (kids(n).length === 1 && !lineEnds.has(n.id)) {
        n = kids(n)[0];
        s++;
      }
      m.children.push(visit(n, depth + 1, s));
    }
    if (!m.children.length) m.y = row++;
    else m.y = (m.children[0].y + m.children[m.children.length - 1].y) / 2;
    return m;
  }
  const root = visit(op.root, 0, 0);
  return { root, all, maxDepth, rows: row };
}

const MASTERY_COLOR: Record<MasteryLevel, string> = { new: '#9e9e9e', learning: '#fbc02d', mastered: '#43a047' };
const RANK: Record<MasteryLevel, number> = { new: 0, learning: 1, mastered: 2 };

export function TreeMap() {
  const { openingId = '' } = useParams();
  const op = getOpening(openingId);
  const nav = useNavigate();
  const reviews = useReviews();
  const [scale, setScale] = useState(() => (window.innerWidth < 700 ? 0.6 : 0.85));
  const scrollRef = useRef<HTMLDivElement>(null);
  const [params, setParams] = useSearchParams();
  const chapter = params.get('chapter');
  const map = useMemo(() => (op ? buildMap(op, chapter) : null), [op, chapter]);
  // Start with the first position in view.
  useEffect(() => {
    const el = scrollRef.current;
    if (el && map) el.scrollTop = Math.max(0, (20 + map.root.y * ROW_H) * scale - el.clientHeight / 2 + 60);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map]);
  if (!op || !map) return <div className="page">Opening not found.</div>;

  const width = (map.maxDepth + 1) * COL_W + 40;
  const height = map.rows * ROW_H + 40;
  const pos = (m: MapNode) => ({ x: 20 + m.depth * COL_W, y: 20 + m.y * ROW_H });
  const edges: { a: MapNode; b: MapNode }[] = [];
  map.all.forEach((m) => m.children.forEach((c) => edges.push({ a: m, b: c })));

  const lineMastery = (ids: string[]): MasteryLevel | null => {
    if (!ids.length) return null;
    return ids
      .map((id) => mastery(reviews[lineKey(op.id, id)]))
      .sort((a, b) => RANK[a] - RANK[b])[0];
  };

  return (
    <div className="page treemap-page">
      <TopBar
        title={`${op.emoji} ${op.name} map`}
        back={`/openings/${op.id}`}
        right={
          <div className="row tight">
            <button className="btn small" onClick={() => setScale((s) => Math.max(0.4, s - 0.15))}>
              −
            </button>
            <button className="btn small" onClick={() => setScale((s) => Math.min(1.4, s + 0.15))}>
              +
            </button>
          </div>
        }
      />
      <div className="pad">
        <select
          className="chapter-select"
          value={chapter ?? ''}
          onChange={(e) => setParams(e.target.value ? { chapter: e.target.value } : {}, { replace: true })}
        >
          <option value="">All chapters</option>
          {chaptersOf(op).map((c) => (
            <option key={c.name} value={c.name}>
              {c.name} ({c.lines.length})
            </option>
          ))}
        </select>
      </div>
      <p className="hint pad">
        Every branch of the opening, as pictures. Tap a board to open it in the explorer. Line ends show how well you
        know them: <b style={{ color: MASTERY_COLOR.new }}>grey</b> not seen,{' '}
        <b style={{ color: MASTERY_COLOR.learning }}>yellow</b> learning,{' '}
        <b style={{ color: MASTERY_COLOR.mastered }}>green</b> mastered.
      </p>
      <div className="treemap-scroll" ref={scrollRef}>
        <div style={{ width: width * scale, height: height * scale }}>
          <div className="treemap" style={{ width, height, transform: `scale(${scale})` }}>
            <svg width={width} height={height} className="treemap-edges">
              {edges.map(({ a, b }) => {
                const pa = pos(a);
                const pb = pos(b);
                const x1 = pa.x + BOX;
                const y1 = pa.y + BOX / 2;
                const x2 = pb.x;
                const y2 = pb.y + BOX / 2;
                const mx = (x1 + x2) / 2;
                return (
                  <g key={b.node.id}>
                    <path
                      d={`M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`}
                      stroke={b.node.mistake || b.node.lineIds.every((id) => op.lines.find((l) => l.id === id)!.kind === 'danger') ? '#e53935' : '#90a4ae'}
                      strokeWidth={3}
                      fill="none"
                    />
                    {b.steps > 1 && (
                      <text x={mx} y={(y1 + y2) / 2 - 6} textAnchor="middle" className="edge-label">
                        {b.steps} moves
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
            {map.all.map((m) => {
              const p = pos(m);
              const ml = lineMastery(m.endsLines);
              const names = m.endsLines.map((id) => op.lines.find((l) => l.id === id)!.name);
              return (
                <button
                  key={m.node.id || 'root'}
                  className="treemap-node"
                  style={{ left: p.x, top: p.y, width: BOX, borderColor: ml ? MASTERY_COLOR[ml] : 'transparent' }}
                  onClick={() => nav(`/openings/${op.id}${m.node.id ? `?n=${encodeURIComponent(m.node.id)}` : ''}`)}
                >
                  <MiniBoard
                    fen={m.node.fen}
                    orientation={op.side === 'w' ? 'white' : 'black'}
                    arrow={m.node.from ? { from: m.node.from, to: m.node.to!, color: moveColor(op, m.node) } : null}
                  />
                  <span className="treemap-label">
                    {names.length ? names.join(' / ') : m.node.move ? `${colorName(m.node.move.color)}: ${shortMove(m.node.move)}` : 'Start'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
