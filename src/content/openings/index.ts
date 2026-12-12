import { buildOpening, type Opening } from '../../engine/openingTree';
import { italian } from './italian';
import { london } from './london';
import { caroKann } from './caroKann';
import { qgd } from './qgd';
import { kia } from './kia';
import { londonTraps, caroTraps } from './generatedTraps';

export const OPENING_SOURCES = [
  kia,
  italian,
  { ...london, lines: [...london.lines, ...londonTraps] },
  { ...caroKann, lines: [...caroKann.lines, ...caroTraps] },
  qgd,
];

/** Kids learn one opening (their coach's choice): the King's Indian Attack. */
export const KID_OPENING_IDS = ['kia'];
/** The grown-up's repertoire: London as White, Caro-Kann as Black. */
export const ADULT_OPENING_IDS = ['london', 'caro-kann'];

let cache: Opening[] | null = null;
export function getOpenings(): Opening[] {
  return (cache ??= OPENING_SOURCES.map(buildOpening));
}
export function openingsFor(track: 'kid' | 'adult'): Opening[] {
  const ids = track === 'kid' ? KID_OPENING_IDS : ADULT_OPENING_IDS;
  return ids.map((id) => getOpenings().find((o) => o.id === id)!);
}
export function getOpening(id: string): Opening | undefined {
  return getOpenings().find((o) => o.id === id);
}
