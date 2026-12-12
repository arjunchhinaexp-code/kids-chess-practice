// Engine-check opening lines (White POV evals):
//   STOCKFISH_JS=path/to/stockfish.js npx tsx scripts/check-lines.mts london caro-kann
import { spawn } from 'node:child_process';
import { buildOpening } from '../src/engine/openingTree';

const ids = process.argv.slice(2);
const mods = await import('../src/content/openings/index');
const sources = mods.OPENING_SOURCES.filter((s: { id: string }) => !ids.length || ids.includes(s.id));
const DEPTH = Number(process.env.DEPTH ?? 16);

if (!process.env.STOCKFISH_JS) throw new Error('Set STOCKFISH_JS to a stockfish.js file (npm i stockfish)');
const eng = spawn('node', [process.env.STOCKFISH_JS]);
let buf = '';
let waiter: ((s: string) => void) | null = null;
let lastScore = 0;
eng.stdout.on('data', (d) => {
  buf += d.toString();
  let i;
  while ((i = buf.indexOf('\n')) >= 0) {
    const line = buf.slice(0, i);
    buf = buf.slice(i + 1);
    const m = line.match(/score (cp|mate) (-?\d+)/);
    if (m) lastScore = m[1] === 'cp' ? Number(m[2]) : (Number(m[2]) > 0 ? 10000 : -10000);
    if (line.startsWith('bestmove') && waiter) {
      const w = waiter;
      waiter = null;
      w(line.split(' ')[1]);
    }
  }
});
const send = (s: string) => eng.stdin.write(s + '\n');
send('uci');
send('setoption name Threads value 1');
const cache = new Map<string, { cp: number; best: string }>();
async function evalFen(fen: string) {
  if (cache.has(fen)) return cache.get(fen)!;
  const best: string = await new Promise((res) => {
    waiter = res;
    send(`position fen ${fen}`);
    send(`go depth ${DEPTH}`);
  });
  // score is from side-to-move POV -> convert to White POV
  const stm = fen.split(' ')[1];
  const cp = stm === 'w' ? lastScore : -lastScore;
  const r = { cp, best };
  cache.set(fen, r);
  return r;
}

const fmt = (cp: number) => (Math.abs(cp) >= 10000 ? (cp > 0 ? '#W' : '#B') : (cp / 100).toFixed(1));
let problems = 0;
for (const src of sources) {
  const op = buildOpening(src);
  const sign = op.side === 'w' ? 1 : -1;
  console.log(`\n=== ${op.name} (you play ${op.side}) ===`);
  for (const l of op.lines) {
    const evs: number[] = [];
    let prev = (await evalFen(op.root.fen)).cp;
    const notes: string[] = [];
    for (const n of l.nodes) {
      const e = await evalFen(n.fen);
      evs.push(e.cp);
      const mover = n.color === 'w' ? 1 : -1;
      const swing = (prev - e.cp) * mover; // how much the mover lost
      if (n.mistake && swing < 120) notes.push(`?? ${n.san} only loses ${swing}cp`);
      if (!n.mistake && n.color === op.side && swing > 120) notes.push(`!! our move ${n.san} loses ${swing}cp (best ${(await evalFen(n.parent!.fen)).best})`);
      if (n.key) {
        const pb = await evalFen(n.parent!.fen);
        if (swing > 80) notes.push(`! key move ${n.san} is not near best (loses ${swing}cp, best ${pb.best})`);
      }
      prev = e.cp;
    }
    const final = evs.at(-1)! * sign;
    if ((l.kind === 'main' || l.kind === 'alt') && final < -80) notes.push(`line ends worse for us: ${fmt(evs.at(-1)!)}`);
    if (l.kind === 'trap' && final < 150) notes.push(`trap line ends only ${fmt(evs.at(-1)!)}`);
    if (l.kind === 'danger' && final > -150) notes.push(`danger line ends only ${fmt(evs.at(-1)!)}`);
    problems += notes.length;
    console.log(`${notes.length ? '✗' : '✓'} [${l.kind}] ${l.name}: end ${fmt(evs.at(-1)!)}  (${l.nodes.map((n, i) => n.san + ' ' + fmt(evs[i])).join(', ')})`);
    for (const n of notes) console.log('     - ' + n);
  }
}
console.log(`\n${problems} problem(s)`);
send('quit');
process.exit(0);
