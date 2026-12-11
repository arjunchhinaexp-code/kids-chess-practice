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
    const [id, fen, moves, rating, rd, popularity, plays, themes] = line.split(',');
    const r = Number(rating);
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
  fs.writeFileSync(path.join(outDir, 'index.json'), JSON.stringify(index, null, 1));
  console.log(`Scanned ${n} puzzles.`);
  console.log(index.bands.map((b) => `${b.band}:${b.count}`).join(' '));
  console.log('Top themes:', [...themeCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([t, c]) => `${t}=${c}`).join(' '));
}

await download();
await build();
