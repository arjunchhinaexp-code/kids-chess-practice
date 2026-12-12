// Downloads the Lichess puzzle database (CC0) and writes small JSON files,
// one per 100-point rating band, into public/puzzles/.
//
//   node scripts/build-puzzles.mjs            (download + build)
//   node scripts/build-puzzles.mjs --per-band 1500
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import readline from 'node:readline';
import { Readable } from 'node:stream';

const DB_URL = 'https://database.lichess.org/lichess_db_puzzle.csv.zst';
const root = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const cacheDir = path.join(root, 'scripts', '.cache');
const cacheFile = path.join(cacheDir, 'lichess_db_puzzle.csv.zst');
const outDir = path.join(root, 'public', 'puzzles');
const argIdx = process.argv.indexOf('--per-band');
const PER_BAND = argIdx > 0 ? Number(process.argv[argIdx + 1]) : 2000;
const MIN = 400;
const MAX = 2500;

// Puzzles from the grown-up's own openings: real tactics from London and Caro-Kann games,
// with the solver on "our" side (White in the London, Black in the Caro-Kann).
const OPENING_SETS = [
  { id: 'london', solver: 'w', match: (tags) => tags.some((t) => /London_System/.test(t)) },
  { id: 'caro', solver: 'b', match: (tags) => tags.some((t) => t.startsWith('Caro-Kann_Defense')) },
];
const OPENING_PER_BAND = 400;
const prettyTag = (tags, id) => {
  const mine = tags
    .filter((x) => (id === 'london' ? /London_System/.test(x) : x.startsWith('Caro-Kann_Defense_')))
    .filter((x) => !/Other_variations/.test(x))
    .sort((a, b) => b.length - a.length);
  const t = mine[0];
  if (!t) return '';
  if (id === 'london') {
    if (/Accelerated/.test(t)) return 'Accelerated London';
    if (/Indian_Defense/.test(t)) return 'London vs …Nf6';
    return 'London';
  }
  return t.replace(/^Caro-Kann_Defense_/, '').replace(/_/g, ' ').trim();
};

async function download() {
  if (fs.existsSync(cacheFile)) return;
  fs.mkdirSync(cacheDir, { recursive: true });
  console.log('Downloading', DB_URL);
  // Note: Node's fetch ignores HTTPS_PROXY; if this fails, download with curl into scripts/.cache/.
  const res = await fetch(DB_URL);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const tmp = cacheFile + '.part';
  await new Promise((resolve, reject) => {
    const out = fs.createWriteStream(tmp);
    Readable.fromWeb(res.body).pipe(out).on('finish', resolve).on('error', reject);
  });
  fs.renameSync(tmp, cacheFile);
}

async function build() {
  const bands = new Map(); // band start -> puzzles
  const openingBuckets = new Map(OPENING_SETS.map((o) => [o.id, new Map()]));
  const themeCount = new Map();
  // Prefer the zstd command-line tool (handles Lichess's skippable frames); fall back to Node's zlib.
  let input;
  try {
    const { spawn } = await import('node:child_process');
    const proc = spawn('zstd', ['-dc', cacheFile]);
    await new Promise((resolve, reject) => {
      proc.once('spawn', resolve);
      proc.once('error', reject);
    });
    input = proc.stdout;
  } catch {
    input = fs.createReadStream(cacheFile).pipe(zlib.createZstdDecompress());
  }
  const rl = readline.createInterface({ input, crlfDelay: Infinity });
  let header = true;
  let n = 0;
  for await (const line of rl) {
    if (header) {
      header = false;
      continue;
    }
    n++;
    // PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags
    const [id, fen, moves, rating, rd, popularity, plays, themes, , openingTags] = line.split(',');
    const r = Number(rating);
    if (openingTags) {
      const tags = openingTags.split(' ');
      const fullmove = Number(fen.split(' ')[5]);
      // FEN side to move is the opponent (they play moves[0]); the solver is the other side.
      const solver = fen.split(' ')[1] === 'w' ? 'b' : 'w';
      for (const o of OPENING_SETS) {
        if (o.solver !== solver || !o.match(tags) || fullmove > 25) continue;
        if (r < 1300 || r >= 2500 || Number(rd) > 90 || Number(popularity) < 80 || Number(plays) < 200) continue;
        const b = Math.floor(r / 100) * 100;
        const bucket = openingBuckets.get(o.id);
        const list = bucket.get(b) ?? [];
        if (list.length < OPENING_PER_BAND) {
          list.push([id, fen, moves, r, themes, prettyTag(tags, o.id)]);
          bucket.set(b, list);
        }
      }
    }
    if (r < MIN || r >= MAX) continue;
    if (Number(rd) > 90 || Number(popularity) < 85 || Number(plays) < 300) continue;
    const band = Math.floor(r / 100) * 100;
    const list = bands.get(band) ?? [];
    if (list.length >= PER_BAND) continue;
    list.push([id, fen, moves, r, themes]);
    bands.set(band, list);
    for (const t of themes.split(' ')) themeCount.set(t, (themeCount.get(t) ?? 0) + 1);
  }
  fs.mkdirSync(outDir, { recursive: true });
  const index = { source: 'Lichess puzzle database (CC0), https://database.lichess.org', bands: [] };
  for (const [band, list] of [...bands.entries()].sort((a, b) => a[0] - b[0])) {
    fs.writeFileSync(path.join(outDir, `r${band}.json`), JSON.stringify(list));
    index.bands.push({ band, count: list.length });
  }
  for (const [oid, bucket] of openingBuckets) {
    const all = [...bucket.entries()].sort((a, b) => a[0] - b[0]).flatMap(([, l]) => l);
    fs.writeFileSync(path.join(outDir, `open-${oid}.json`), JSON.stringify(all));
    index[`open-${oid}`] = all.length;
    console.log(`open-${oid}: ${all.length} puzzles`);
  }
  fs.writeFileSync(path.join(outDir, 'index.json'), JSON.stringify(index, null, 1));
  console.log(`Scanned ${n} puzzles.`);
  console.log(index.bands.map((b) => `${b.band}:${b.count}`).join(' '));
  console.log('Top themes:', [...themeCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([t, c]) => `${t}=${c}`).join(' '));
}

await download();
await build();
