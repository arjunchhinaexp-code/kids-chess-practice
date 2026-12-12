/**
 * Builds the "traps you can set" and "blunders to avoid" libraries for the
 * grown-up repertoire (London as White, Caro-Kann as Black) from REAL games:
 *
 *  1. Pick popular opening-phase puzzles from the Lichess puzzle DB (CC0).
 *  2. Download each puzzle's game from lichess.org to get the exact move order.
 *  3. Check every move with Stockfish and keep only clean examples.
 *
 *   STOCKFISH_JS=/path/to/stockfish-17.1-lite-single.js npx tsx scripts/build-traps.mts
 *
 * Needs: zstd, scripts/.cache/lichess_db_puzzle.csv.zst (see README), network access to lichess.org.
 */
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { spawn, execFileSync } from 'node:child_process';
import { Chess } from 'chess.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CACHE = path.join(ROOT, 'scripts/.cache');
const GAMES = path.join(CACHE, 'games');
const OUT = path.join(ROOT, 'src/content/openings/generated');
const SF = process.env.STOCKFISH_JS;
const DEPTH = Number(process.env.DEPTH ?? 14);
const PER_GROUP = Number(process.env.PER_GROUP ?? 6); // per (opening, kind, variation)
const ONLY = (process.env.OPENINGS ?? 'london,caro').split(','); // which openings to (re)build
if (!SF) throw new Error('Set STOCKFISH_JS to a stockfish.js file (npm i stockfish)');
fs.mkdirSync(GAMES, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });

type Kind = 'trap' | 'danger';
interface Cand {
  id: string;
  fen: string;
  moves: string[];
  rating: number;
  plays: number;
  themes: string[];
  gameUrl: string;
  opening: 'london' | 'caro';
  kind: Kind;
  variation: string;
}

// ---------- 1. candidates ----------
function variationOf(tags: string[], op: 'london' | 'caro') {
  const mine = tags
    .filter((x) => (op === 'london' ? /London_System/.test(x) : x.startsWith('Caro-Kann_Defense_')))
    .filter((x) => !/Other_variations/.test(x))
    .sort((a, b) => b.length - a.length);
  const t = mine[0];
  if (op === 'london') return t && /Accelerated/.test(t) ? 'Accelerated London' : 'London';
  return t ? t.replace(/^Caro-Kann_Defense_/, '').replace(/_/g, ' ') : 'Other lines';
}

async function candidates(): Promise<Cand[]> {
  const proc = spawn('zstd', ['-dc', path.join(CACHE, 'lichess_db_puzzle.csv.zst')]);
  const rl = readline.createInterface({ input: proc.stdout });
  const groups = new Map<string, Cand[]>();
  let header = true;
  for await (const line of rl) {
    if (header) {
      header = false;
      continue;
    }
    const [id, fen, moves, rating, rd, pop, plays, themes, gameUrl, tagsStr] = line.split(',');
    if (!tagsStr || !/London_System|Caro-Kann_Defense/.test(tagsStr) || /English/.test(tagsStr)) continue;
    const fm = Number(fen.split(' ')[5]);
    const r = Number(rating);
    if (fm > 14 || r < 900 || r > 2000 || Number(rd) > 90 || Number(pop) < 85 || Number(plays) < 500) continue;
    const op = /London/.test(tagsStr) ? 'london' : 'caro';
    if (!ONLY.includes(op)) continue;
    const solver = fen.split(' ')[1] === 'w' ? 'b' : 'w';
    const ourSide = op === 'london' ? 'w' : 'b';
    const kind: Kind = solver === ourSide ? 'trap' : 'danger';
    const variation = variationOf(tagsStr.split(' '), op);
    const c: Cand = { id, fen, moves: moves.split(' '), rating: r, plays: Number(plays), themes: themes.split(' '), gameUrl, opening: op, kind, variation };
    const key = `${op}|${kind}|${variation}`;
    const list = groups.get(key) ?? [];
    list.push(c);
    groups.set(key, list);
  }
  const out: Cand[] = [];
  for (const [, list] of groups) {
    // Earliest (most opening-like) first, then most played. Take 3x so filtering can drop some.
    list.sort((a, b) => Number(a.fen.split(' ')[5]) - Number(b.fen.split(' ')[5]) || b.plays - a.plays);
    out.push(...list.slice(0, PER_GROUP * 3));
  }
  return out;
}

// ---------- 2. games ----------
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function gamePgn(gameUrl: string): Promise<string | null> {
  const gid = gameUrl.match(/lichess\.org\/(?:game\/)?([A-Za-z0-9]{8})/)?.[1];
  if (!gid) return null;
  const file = path.join(GAMES, `${gid}.pgn`);
  if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8');
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const pgn = execFileSync(
        'curl',
        ['-sSf', `https://lichess.org/game/export/${gid}?moves=true&clocks=false&evals=false&tags=false`],
        { encoding: 'utf8' },
      );
      fs.writeFileSync(file, pgn);
      await sleep(1100);
      return pgn;
    } catch {
      await sleep(60_000); // rate limited: back off
    }
  }
  return null;
}

/** Game moves (SAN) before the puzzle position, if this is a real repertoire game. */
function prefixFor(c: Cand, pgn: string): string[] | null {
  const g = new Chess();
  try {
    g.loadPgn(pgn);
  } catch {
    return null;
  }
  const all = g.history();
  const replay = new Chess();
  const prefix: string[] = [];
  const target = c.fen.split(' ').slice(0, 4).join(' ');
  for (const san of all) {
    if (replay.fen().split(' ').slice(0, 4).join(' ') === target) break;
    replay.move(san);
    prefix.push(san);
    if (prefix.length > 40) return null;
  }
  if (replay.fen().split(' ').slice(0, 4).join(' ') !== target) return null;
  // Repertoire checks.
  if (c.opening === 'caro' && !(prefix[0] === 'e4' && prefix[1] === 'c6')) return null;
  if (c.opening === 'london') {
    if (prefix[0] !== 'd4') return null;
    const whiteMoves = prefix.filter((_, i) => i % 2 === 0).slice(0, 4);
    if (!whiteMoves.includes('Bf4')) return null;
  }
  return prefix;
}

// ---------- 3. engine ----------
const eng = spawn('node', [SF]);
let ebuf = '';
let waiter: ((b: string) => void) | null = null;
let lastScore = 0;
eng.stdout.on('data', (d) => {
  ebuf += d.toString();
  let i;
  while ((i = ebuf.indexOf('\n')) >= 0) {
    const l = ebuf.slice(0, i);
    ebuf = ebuf.slice(i + 1);
    const m = l.match(/score (cp|mate) (-?\d+)/);
    if (m) lastScore = m[1] === 'cp' ? Number(m[2]) : Number(m[2]) > 0 ? 10000 : -10000;
    if (l.startsWith('bestmove') && waiter) {
      const w = waiter;
      waiter = null;
      w(l.split(' ')[1]);
    }
  }
});
const send = (s: string) => eng.stdin.write(s + '\n');
send('uci');
const evCache = new Map<string, { cp: number; best: string }>();
async function ev(fen: string) {
  const hit = evCache.get(fen);
  if (hit) return hit;
  const best: string = await new Promise((r) => {
    waiter = r;
    send(`position fen ${fen}`);
    send(`go depth ${DEPTH}`);
  });
  const cp = fen.split(' ')[1] === 'w' ? lastScore : -lastScore; // White POV
  const res = { cp: Math.max(-10000, Math.min(10000, cp)), best };
  evCache.set(fen, res);
  return res;
}

// ---------- notes ----------
const MOTIFS: [string, string][] = [
  ['mateIn1', 'checkmate'],
  ['mateIn2', 'checkmate in 2'],
  ['mateIn3', 'checkmate in 3'],
  ['smotheredMate', 'smothered mate'],
  ['backRankMate', 'back-rank mate'],
  ['fork', 'fork'],
  ['pin', 'pin'],
  ['skewer', 'skewer'],
  ['discoveredAttack', 'discovered attack'],
  ['doubleCheck', 'double check'],
  ['trappedPiece', 'trapped piece'],
  ['hangingPiece', 'free piece'],
  ['deflection', 'deflection'],
  ['attraction', 'decoy'],
  ['intermezzo', 'in-between move'],
  ['sacrifice', 'sacrifice'],
  ['capturingDefender', 'remove the defender'],
  ['exposedKing', 'king hunt'],
  ['advancedPawn', 'pawn breakthrough'],
];
const motifOf = (themes: string[]) => MOTIFS.find(([t]) => themes.includes(t))?.[1] ?? 'tactic';
const swingText = (cp: number) =>
  Math.abs(cp) >= 9000 ? 'mate' : `about ${(Math.abs(cp) / 100).toFixed(1)} pawns`;

interface LineOut {
  id: string;
  name: string;
  kind: Kind;
  chapter: string;
  summary: string;
  result: string;
  pgn: string;
  source: string;
  rating: number;
}

function movePgn(sans: string[], notes: Map<number, string>, marks: Map<number, string>) {
  return sans
    .map((s, i) => {
      const num = i % 2 === 0 ? `${i / 2 + 1}. ` : '';
      const mk = marks.get(i) ?? '';
      const note = notes.get(i) ? ` {${notes.get(i)!.replace(/[{}]/g, '')}}` : '';
      return `${num}${s}${mk}${note}`;
    })
    .join(' ');
}

async function buildLine(c: Cand, prefix: string[]): Promise<LineOut | null> {
  const ourSide = c.opening === 'london' ? 'w' : 'b';
  const ours = (i: number) => (i % 2 === 0 ? 'w' : 'b') === ourSide;
  // Full SAN sequence: prefix + mistake + solution.
  const ch = new Chess();
  for (const s of prefix) ch.move(s);
  const sans = [...prefix];
  for (const u of c.moves) {
    const m = ch.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || undefined });
    sans.push(m.san);
  }
  const mistakeIdx = prefix.length;
  // Engine pass over the whole line.
  const replay = new Chess();
  let prev = (await ev(replay.fen())).cp;
  const loss: number[] = [];
  const evs: number[] = [];
  for (const s of sans) {
    const mover = replay.turn() === 'w' ? 1 : -1;
    replay.move(s);
    const e = await ev(replay.fen());
    loss.push((prev - e.cp) * mover);
    evs.push(e.cp);
    prev = e.cp;
  }
  // Our play before the mistake must be sound (not losing big).
  for (let i = 0; i < mistakeIdx; i++) if (ours(i) && loss[i] > 80) return null;
  if (loss[mistakeIdx] < 150) return null; // the mistake must really hurt
  const sign = ourSide === 'w' ? 1 : -1;
  const finalForUs = evs[evs.length - 1] * sign;
  if (c.kind === 'trap' && finalForUs < 150) return null;
  if (c.kind === 'danger' && finalForUs > -150) return null;

  const motif = motifOf(c.themes);
  const notes = new Map<number, string>();
  const marks = new Map<number, string>([[mistakeIdx, '?'], [mistakeIdx + 1, '!']]);
  const moveNo = Math.floor(mistakeIdx / 2) + 1;
  const mistakeSan = sans[mistakeIdx];
  const punishSan = sans[mistakeIdx + 1];
  const capFirst = (s: string) => s[0].toUpperCase() + s.slice(1);
  if (c.kind === 'trap') {
    notes.set(mistakeIdx, `A natural-looking mistake (it happens a lot in club games). It loses ${swingText(loss[mistakeIdx])}.`);
    notes.set(mistakeIdx + 1, `${capFirst(motif)}! This is the move to remember.`);
  } else {
    notes.set(mistakeIdx, `The blunder to avoid: it throws away ${swingText(loss[mistakeIdx])}.`);
    notes.set(mistakeIdx + 1, `${capFirst(motif)}: this is how the opponent punishes it.`);
  }
  // Safe alternative for blunders: the engine's best move instead of the mistake.
  let safe: string | null = null;
  if (c.kind === 'danger') {
    const before = new Chess();
    for (const s of prefix) before.move(s);
    const best = (await ev(before.fen())).best;
    const m = before.move({ from: best.slice(0, 2), to: best.slice(2, 4), promotion: best[4] || undefined });
    if (m.san === mistakeSan) return null;
    safe = m.san;
  }
  const end = new Chess();
  for (const s of sans) end.move(s);
  const result = end.isCheckmate()
    ? 'Checkmate.'
    : c.kind === 'trap'
      ? `You come out ${swingText(finalForUs)} ahead (engine).`
      : `Your side ends up ${swingText(finalForUs)} behind (engine). Remember the safe move${safe ? ` ${safe}` : ''} instead.`;
  const moveLabel = `${moveNo}${mistakeIdx % 2 === 0 ? '.' : '…'}`;
  const name =
    c.kind === 'trap'
      ? `${c.variation}: ${motif} after ${moveLabel}${mistakeSan}?`
      : `${c.variation}: avoid ${moveLabel}${mistakeSan}?`;
  const summary =
    c.kind === 'trap'
      ? `From a real game (puzzle rating ${c.rating}). If your opponent plays ${moveLabel}${mistakeSan}, ${punishSan} wins with a ${motif}.`
      : `From a real game (puzzle rating ${c.rating}). ${moveLabel}${mistakeSan} looks normal but loses to a ${motif}.${safe ? ` Play ${safe} instead.` : ''}`;
  const pgn = movePgn(sans, notes, marks);
  const lines: LineOut[] = [];
  lines.push({ id: `${c.kind === 'trap' ? 't' : 'b'}-${c.id}`, name, kind: c.kind, chapter: `${c.kind === 'trap' ? 'Traps' : 'Blunders'}: ${c.variation}`, summary, result, pgn, source: c.gameUrl, rating: c.rating });
  if (safe) {
    const safeSans = [...prefix, safe];
    const n2 = new Map<number, string>([[prefix.length, `The safe move. Not ${mistakeSan}?, which loses to a ${motif}.`]]);
    lines.push({
      id: `s-${c.id}`,
      name: `${c.variation}: the safe ${moveLabel}${safe}`,
      kind: 'alt',
      chapter: `Blunders: ${c.variation}`,
      summary: `The right move in the position where ${mistakeSan}? is a common blunder.`,
      result: 'Safe: no tricks for your opponent.',
      pgn: movePgn(safeSans, n2, new Map()),
      source: c.gameUrl,
      rating: c.rating,
    } as unknown as LineOut);
  }
  return lines as unknown as LineOut;
}

// ---------- main ----------
const cands = await candidates();
console.log(`${cands.length} candidates`);
const kept = new Map<string, LineOut[]>(); // group -> lines (trap or danger only counted)
const seenPositions = new Set<string>();
const out: Record<'london' | 'caro', LineOut[]> = { london: [], caro: [] };
let n = 0;
for (const c of cands) {
  n++;
  const group = `${c.opening}|${c.kind}|${c.variation}`;
  const have = kept.get(group) ?? [];
  if (have.length >= PER_GROUP) continue;
  const posKey = `${c.opening}|${c.fen.split(' ')[0]}|${c.moves[0]}`;
  if (seenPositions.has(posKey)) continue;
  const pgn = await gamePgn(c.gameUrl);
  if (!pgn) continue;
  const prefix = prefixFor(c, pgn);
  if (!prefix) continue;
  const built = (await buildLine(c, prefix)) as unknown as LineOut[] | null;
  if (!built) continue;
  seenPositions.add(posKey);
  have.push(built[0]);
  kept.set(group, have);
  out[c.opening].push(...built);
  console.log(`[${n}/${cands.length}] ✓ ${built[0].name}`);
}
for (const op of (['london', 'caro'] as const).filter((o) => ONLY.includes(o))) {
  const file = path.join(OUT, `${op}-traps.json`);
  fs.writeFileSync(file, JSON.stringify(out[op], null, 1));
  console.log(`${file}: ${out[op].length} lines`);
}
for (const [g, l] of [...kept.entries()].sort()) console.log(`${g}: ${l.length}`);
send('quit');
process.exit(0);
