/**
 * Builds the grown-ups' Middlegame course positions from the Lichess puzzle DB (CC0):
 *  - 12 graded positions (≈1300 → 1800) per tactical theme chapter, middlegame only;
 *  - "Safe or blunder?" items: a real club-level blunder vs Stockfish's best move.
 *
 *   STOCKFISH_JS=path/to/stockfish.js npx tsx scripts/build-course.mts
 */
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { spawn } from 'node:child_process';
import { Chess } from 'chess.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'src/content/course/positions.json');
const SF = process.env.STOCKFISH_JS;
const DEPTH = Number(process.env.DEPTH ?? 16);
if (!SF) throw new Error('Set STOCKFISH_JS');

/** chapter id → puzzle themes that count for it */
const CHAPTER_THEMES: Record<string, string[]> = {
  loose: ['hangingPiece'],
  forks: ['fork'],
  pins: ['pin'],
  skewers: ['skewer', 'xRayAttack'],
  discovered: ['discoveredAttack', 'discoveredCheck', 'doubleCheck'],
  defender: ['capturingDefender', 'deflection', 'interference'],
  decoys: ['attraction'],
  intermezzo: ['intermezzo'],
  trapped: ['trappedPiece'],
  kingattack: ['kingsideAttack'],
  mates: ['backRankMate', 'smotheredMate', 'anastasiaMate', 'arabianMate', 'bodenMate', 'operaMate', 'hookMate', 'pillsburysMate', 'dovetailMate', 'doubleBishopMate'],
};
const PER_CHAPTER = 12;
const LO = 1300;
const HI = 1800;
const BIN = (HI - LO) / PER_CHAPTER;
const JUDGE_COUNT = 44;

interface P {
  id: string;
  fen: string;
  moves: string[];
  rating: number;
  plays: number;
  themes: string[];
  mine: boolean; // from a London / Caro-Kann game
}

// ---------- read puzzles ----------
const bins = new Map<string, P[][]>(); // chapter -> per-bin candidates
for (const ch of Object.keys(CHAPTER_THEMES)) bins.set(ch, Array.from({ length: PER_CHAPTER }, () => []));
const judgeCands: P[] = [];
{
  const proc = spawn('zstd', ['-dc', path.join(ROOT, 'scripts/.cache/lichess_db_puzzle.csv.zst')]);
  const rl = readline.createInterface({ input: proc.stdout });
  let header = true;
  for await (const line of rl) {
    if (header) {
      header = false;
      continue;
    }
    const [id, fen, moves, rating, rd, pop, plays, themes, , tags] = line.split(',');
    const r = Number(rating);
    const fm = Number(fen.split(' ')[5]);
    if (fm < 12 || fm > 35 || r < LO || r >= HI || Number(rd) > 80 || Number(pop) < 90 || Number(plays) < 1000) continue;
    const th = themes.split(' ');
    if (!th.includes('middlegame')) continue;
    const p: P = { id, fen, moves: moves.split(' '), rating: r, plays: Number(plays), themes: th, mine: /London_System|Caro-Kann/.test(tags ?? '') };
    const b = Math.min(PER_CHAPTER - 1, Math.floor((r - LO) / BIN));
    for (const [ch, want] of Object.entries(CHAPTER_THEMES)) {
      if (!want.some((t) => th.includes(t))) continue;
      const list = bins.get(ch)![b];
      if (list.length < 400) list.push(p);
    }
    // Judge candidates: a common motif, short line, rating 1300–1700.
    if (r < 1700 && p.moves.length <= 4 && ['fork', 'pin', 'hangingPiece', 'discoveredAttack', 'skewer'].some((t) => th.includes(t)) && judgeCands.length < 3000)
      judgeCands.push(p);
  }
}

// Pick one per bin: prefer your openings, then most played. Never reuse a puzzle across chapters.
const used = new Set<string>();
const chapters: Record<string, { id: string; fen: string; moves: string[]; rating: number; themes: string[]; mine: boolean }[]> = {};
for (const [ch, perBin] of bins) {
  chapters[ch] = [];
  for (const list of perBin) {
    list.sort((a, b) => Number(b.mine) - Number(a.mine) || b.plays - a.plays);
    const p = list.find((x) => !used.has(x.id));
    if (!p) continue;
    used.add(p.id);
    chapters[ch].push({ id: p.id, fen: p.fen, moves: p.moves, rating: p.rating, themes: p.themes, mine: p.mine });
  }
  console.log(`${ch}: ${chapters[ch].length} positions (${chapters[ch].filter((x) => x.mine).length} from your openings)`);
}

// ---------- engine ----------
const eng = spawn('node', [SF]);
let buf = '';
let waiter: ((b: string) => void) | null = null;
let last = 0;
eng.stdout.on('data', (d) => {
  buf += d.toString();
  let i;
  while ((i = buf.indexOf('\n')) >= 0) {
    const l = buf.slice(0, i);
    buf = buf.slice(i + 1);
    const m = l.match(/score (cp|mate) (-?\d+)/);
    if (m) last = m[1] === 'cp' ? Number(m[2]) : Number(m[2]) > 0 ? 10000 : -10000;
    if (l.startsWith('bestmove') && waiter) {
      const w = waiter;
      waiter = null;
      w(l.split(' ')[1]);
    }
  }
});
const send = (s: string) => eng.stdin.write(s + '\n');
send('uci');
/** Score from the side to move's point of view, and the best move. */
async function ev(fen: string) {
  const best: string = await new Promise((r) => {
    waiter = r;
    send(`position fen ${fen}`);
    send(`go depth ${DEPTH}`);
  });
  return { cp: Math.max(-10000, Math.min(10000, last)), best };
}
const after = (fen: string, uci: string) => {
  const c = new Chess(fen);
  c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || undefined });
  return c.fen();
};

// ---------- judge items ----------
judgeCands.sort((a, b) => Number(b.mine) - Number(a.mine) || b.plays - a.plays);
const judge: { id: string; fen: string; candidate: string; verdict: 'blunder' | 'safe'; refutation: string[]; loss: number; rating: number; themes: string[] }[] = [];
let k = 0;
for (const p of judgeCands) {
  if (judge.length >= JUDGE_COUNT) break;
  const base = await ev(p.fen); // blunderer to move
  const blunderEval = -(await ev(after(p.fen, p.moves[0]))).cp; // back to the blunderer's view
  const loss = base.cp - blunderEval;
  if (loss < 200 || base.best === p.moves[0]) continue;
  const wantSafe = k % 2 === 1;
  k++;
  if (wantSafe) {
    const safeEval = -(await ev(after(p.fen, base.best))).cp;
    if (base.cp - safeEval > 30) continue;
    judge.push({ id: p.id, fen: p.fen, candidate: base.best, verdict: 'safe', refutation: [], loss: base.cp - safeEval, rating: p.rating, themes: p.themes });
  } else {
    judge.push({ id: p.id, fen: p.fen, candidate: p.moves[0], verdict: 'blunder', refutation: p.moves.slice(1), loss, rating: p.rating, themes: p.themes });
  }
  console.log(`judge ${judge.length}: ${judge.at(-1)!.verdict} (loss ${judge.at(-1)!.loss})`);
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({ source: 'Lichess puzzle database (CC0)', chapters, judge }, null, 1));
console.log(`wrote ${OUT}`);
send('quit');
process.exit(0);
