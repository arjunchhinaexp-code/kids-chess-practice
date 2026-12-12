import { Chess, type Move } from 'chess.js';
import type { Color, Square } from './chessUtil';

export type LineKind = 'main' | 'alt' | 'trap' | 'danger';

/** How an opening is written in src/content/openings/*.ts */
export interface OpeningSource {
  id: string;
  name: string;
  /** The side you play in this opening. */
  side: Color;
  emoji: string;
  summary: string;
  /** Big ideas, shown on the opening's intro card. */
  ideas: string[];
  lines: LineSource[];
}

export interface LineSource {
  id: string;
  name: string;
  kind: LineKind;
  /** One sentence shown on the line card. */
  summary: string;
  /** Shown as a banner at the end of the line. */
  result?: string;
  /** Groups lines on the opening page, e.g. "Advance (3.e5)" or "Traps: Exchange Variation". */
  chapter?: string;
  /** Link to the real game a trap came from. */
  source?: string;
  /**
   * PGN-like text: "1. e4 {comment} e5 2. Nf3 Nc6".
   * A move ending in "?" is a mistake, "!" is the key (strong) move.
   */
  pgn: string;
}

export interface TreeNode {
  id: string; // path of SANs joined by " "
  ply: number; // 0 = start position
  san: string | null;
  uci: string | null;
  from: Square | null;
  to: Square | null;
  color: Color | null; // who made this move
  fen: string;
  move: Move | null;
  note: string;
  mistake: boolean;
  key: boolean;
  parent: TreeNode | null;
  children: TreeNode[];
  lineIds: string[];
}

export interface Line {
  id: string;
  name: string;
  kind: LineKind;
  summary: string;
  result?: string;
  chapter: string;
  source?: string;
  nodes: TreeNode[]; // excludes root
  /** Index in nodes of the first mistake, if any. */
  mistakeIndex: number;
}

export interface Opening extends Omit<OpeningSource, 'lines'> {
  root: TreeNode;
  lines: Line[];
  nodesById: Map<string, TreeNode>;
}

const START = new Chess().fen();

interface Token {
  san: string;
  mistake: boolean;
  key: boolean;
  note: string;
}

export function tokenize(pgn: string): Token[] {
  const out: Token[] = [];
  const re = /\{([^}]*)\}|(\d+\.(?:\.\.)?)|([^\s{}]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(pgn))) {
    if (m[1] !== undefined) {
      if (out.length) out[out.length - 1].note = (out[out.length - 1].note + ' ' + m[1].trim()).trim();
    } else if (m[2]) {
      // move number, skip
    } else if (m[3]) {
      let san = m[3];
      let mistake = false;
      let key = false;
      while (/[?!]$/.test(san)) {
        if (san.endsWith('?')) mistake = true;
        if (san.endsWith('!')) key = true;
        san = san.slice(0, -1);
      }
      out.push({ san, mistake, key, note: '' });
    }
  }
  return out;
}

const KIND_RANK: Record<LineKind, number> = { main: 0, alt: 1, trap: 2, danger: 3 };

export function buildOpening(src: OpeningSource): Opening {
  const root: TreeNode = {
    id: '',
    ply: 0,
    san: null,
    uci: null,
    from: null,
    to: null,
    color: null,
    fen: START,
    move: null,
    note: '',
    mistake: false,
    key: false,
    parent: null,
    children: [],
    lineIds: [],
  };
  const nodesById = new Map<string, TreeNode>([['', root]]);
  const lines: Line[] = [];

  for (const ls of src.lines) {
    const tokens = tokenize(ls.pgn);
    const chess = new Chess();
    let node = root;
    const path: TreeNode[] = [];
    root.lineIds.push(ls.id);
    for (const t of tokens) {
      let mv: Move;
      try {
        mv = chess.move(t.san);
      } catch {
        throw new Error(`[${src.id}/${ls.id}] illegal move "${t.san}" after: ${path.map((p) => p.san).join(' ')}`);
      }
      const san = mv.san;
      let child = node.children.find((c) => c.san === san);
      if (!child) {
        child = {
          id: node.id ? `${node.id} ${san}` : san,
          ply: node.ply + 1,
          san,
          uci: `${mv.from}${mv.to}${mv.promotion ?? ''}`,
          from: mv.from as Square,
          to: mv.to as Square,
          color: mv.color,
          fen: chess.fen(),
          move: mv,
          note: t.note,
          mistake: t.mistake,
          key: t.key,
          parent: node,
          children: [],
          lineIds: [],
        };
        node.children.push(child);
        nodesById.set(child.id, child);
      } else {
        if (!child.note && t.note) child.note = t.note;
        child.mistake ||= t.mistake;
        child.key ||= t.key;
      }
      child.lineIds.push(ls.id);
      path.push(child);
      node = child;
    }
    lines.push({
      id: ls.id,
      name: ls.name,
      kind: ls.kind,
      summary: ls.summary,
      result: ls.result,
      chapter: ls.chapter ?? 'Main ideas',
      source: ls.source,
      nodes: path,
      mistakeIndex: path.findIndex((n) => n.mistake),
    });
  }

  // Order children: main first, then alt, trap, danger.
  const lineKind = new Map(lines.map((l) => [l.id, l.kind]));
  const bestRank = (n: TreeNode) => Math.min(...n.lineIds.map((id) => KIND_RANK[lineKind.get(id)!]));
  for (const n of nodesById.values()) n.children.sort((a, b) => bestRank(a) - bestRank(b));

  const { lines: _ignored, ...rest } = src;
  void _ignored;
  return { ...rest, root, lines, nodesById };
}

/** Arrow colour for a move in the explorer. */
export function moveColor(op: Opening, node: TreeNode): string {
  if (node.mistake) return '#e53935'; // red: mistake
  if (node.key) return '#f9a825'; // gold: the strong punishing move
  const ours = node.color === op.side;
  if (!ours) return '#fb8c00'; // orange: opponent's move
  const kinds = node.lineIds.map((id) => op.lines.find((l) => l.id === id)!.kind);
  if (kinds.includes('main')) return '#43a047'; // green: main line
  return '#1e88e5'; // blue: good alternative
}

/** All lines passing through a node. */
export function linesThrough(op: Opening, node: TreeNode): Line[] {
  return node.lineIds.map((id) => op.lines.find((l) => l.id === id)!);
}

export function pathTo(node: TreeNode): TreeNode[] {
  const out: TreeNode[] = [];
  let n: TreeNode | null = node;
  while (n && n.parent) {
    out.unshift(n);
    n = n.parent;
  }
  return out;
}

/** In a "danger" line where WE make the mistake, the safe answers at that point. */
export function safeAlternatives(op: Opening, line: Line): TreeNode[] {
  if (line.mistakeIndex < 0) return [];
  const m = line.nodes[line.mistakeIndex];
  if (m.color !== op.side) return [];
  return (m.parent?.children ?? []).filter((c) => !c.mistake);
}
