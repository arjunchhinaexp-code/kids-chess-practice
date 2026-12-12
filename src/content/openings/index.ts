import { buildOpening, type Opening } from '../../engine/openingTree';
import { italian } from './italian';
import { london } from './london';
import { caroKann } from './caroKann';
import { qgd } from './qgd';
import { kia } from './kia';

export const OPENING_SOURCES = [kia, italian, london, caroKann, qgd];

/** Kids learn one opening (their coach's choice): the King's Indian Attack. */
export const KID_OPENING_IDS = ['kia'];

let cache: Opening[] | null = null;
export function getOpenings(): Opening[] {
  return (cache ??= OPENING_SOURCES.map(buildOpening));
}
export function openingsFor(track: 'kid' | 'adult'): Opening[] {
  return track === 'kid' ? getOpenings().filter((o) => KID_OPENING_IDS.includes(o.id)) : getOpenings();
}
export function getOpening(id: string): Opening | undefined {
  return getOpenings().find((o) => o.id === id);
}
