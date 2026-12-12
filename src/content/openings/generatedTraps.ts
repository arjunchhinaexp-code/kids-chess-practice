import { tokenize, type LineSource } from '../../engine/openingTree';
import londonRaw from './generated/london-traps.json';
import caroRaw from './generated/caro-traps.json';

/**
 * Traps and blunders mined from real Lichess games (scripts/build-traps.mts),
 * curated here: only variations you will actually meet, friendly chapter names,
 * no near-duplicates, and every blunder keeps its "safe move" partner line.
 */
type Raw = LineSource & { rating?: number };

/** Puzzle ids dropped after the full engine report (docs/engine-check.txt): shaky set-up or follow-up moves. */
const EXCLUDE = new Set(['r8iL0', 'cEwNz']);

const CARO_NAMES: Record<string, string> = {
  'Advance Variation': 'Advance (3.e5)',
  'Exchange Variation': 'Exchange (3.exd5)',
  'Panov Attack': 'Panov (4.c4)',
  'Classical Variation': 'Classical (4…Bf5)',
  'Main Line': 'Classical (4…Bf5)',
  'Karpov Variation': 'Karpov (4…Nd7)',
  'Modern Variation': 'Karpov (4…Nd7)',
  'Two Knights Attack': 'Two Knights (2.Nc3, 3.Nf3)',
  'Maroczy Variation': 'Fantasy (3.f3)',
  'Hillbilly Attack': 'Hillbilly (2.Bc4)',
  'Accelerated Panov Attack': 'Accelerated Panov (2.c4)',
  'Breyer Variation': 'King’s Indian Attack (2.d3)',
  'Other lines': 'Other White tries',
};
// Lichess's London tags only describe White's move order, so London lines are grouped
// by Black's first reply instead (that's what you see over the board).
const LONDON_NAMES: Record<string, string> = {
  London: 'London',
  'Accelerated London': 'London',
};
function londonChapterByReply(l: LineSource): LineSource {
  const reply = tokenize(l.pgn)[1]?.san;
  const nice = reply === 'd5' ? 'Against …d5' : reply === 'Nf6' ? 'Against …Nf6' : 'Other Black replies';
  const kind = l.chapter!.split(':')[0];
  return { ...l, chapter: `${kind}: ${nice}`, name: l.name.replace(/^[^:]+: /, `${nice}: `) };
}

function curate(raw: Raw[], names: Record<string, string>, maxPerChapter: number): LineSource[] {
  const kept: LineSource[] = [];
  const seen = new Set<string>();
  const perChapter = new Map<string, number>();
  const keptBlunders = new Set<string>();
  for (const l of raw) {
    if (EXCLUDE.has(l.id.slice(2))) continue;
    if (l.kind === 'alt') continue; // safe-move partners are added below
    const m = l.chapter?.match(/^(Traps|Blunders): (.*)$/);
    if (!m) continue;
    const nice = names[m[2]];
    if (!nice) continue; // rare sideline: skip
    const chapter = `${m[1]}: ${nice}`;
    // Same idea twice (same mistake on the same move) → keep the first only.
    const idea = `${chapter}|${l.name.replace(/^[^:]+: /, '')}`;
    if (seen.has(idea)) continue;
    const n = perChapter.get(chapter) ?? 0;
    if (n >= maxPerChapter) continue;
    seen.add(idea);
    perChapter.set(chapter, n + 1);
    kept.push({ ...l, chapter, name: l.name.replace(/^[^:]+: /, `${nice.replace(/ \(.*\)$/, '')}: `) });
    if (l.kind === 'danger') keptBlunders.add(l.id.slice(2));
  }
  for (const l of raw) {
    if (l.kind !== 'alt' || !keptBlunders.has(l.id.slice(2))) continue;
    const m = l.chapter?.match(/^Blunders: (.*)$/);
    const nice = m && names[m[1]];
    if (!nice) continue;
    kept.push({ ...l, chapter: `Blunders: ${nice}`, name: l.name.replace(/^[^:]+: /, `${nice.replace(/ \(.*\)$/, '')}: `) });
  }
  return kept;
}

export const londonTraps = curate(londonRaw as Raw[], LONDON_NAMES, 60).map(londonChapterByReply);
export const caroTraps = curate(caroRaw as Raw[], CARO_NAMES, 6);
