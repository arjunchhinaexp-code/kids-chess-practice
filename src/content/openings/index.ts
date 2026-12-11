import { buildOpening, type Opening } from '../../engine/openingTree';
import { italian } from './italian';
import { london } from './london';
import { caroKann } from './caroKann';
import { qgd } from './qgd';

export const OPENING_SOURCES = [italian, london, caroKann, qgd];

let cache: Opening[] | null = null;
export function getOpenings(): Opening[] {
  return (cache ??= OPENING_SOURCES.map(buildOpening));
}
export function getOpening(id: string): Opening | undefined {
  return getOpenings().find((o) => o.id === id);
}
