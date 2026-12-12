import type { Line, Opening } from '../../engine/openingTree';

export type ChapterGroup = 'variations' | 'traps' | 'blunders';
export interface Chapter {
  name: string;
  group: ChapterGroup;
  lines: Line[];
}

export const GROUP_LABEL: Record<ChapterGroup, string> = {
  variations: 'Variations',
  traps: 'Traps you can set',
  blunders: 'Blunders to avoid',
};

const groupOf = (name: string): ChapterGroup =>
  name.startsWith('Traps:') ? 'traps' : name.startsWith('Blunders:') ? 'blunders' : 'variations';

/** Lines grouped by chapter, in a stable order: variations (by number), then traps, then blunders. */
export function chaptersOf(op: Opening): Chapter[] {
  const map = new Map<string, Line[]>();
  for (const l of op.lines) map.set(l.chapter, [...(map.get(l.chapter) ?? []), l]);
  const order: ChapterGroup[] = ['variations', 'traps', 'blunders'];
  // Traps/blunders follow the numbering of the matching variation chapter (e.g. "3. Advance (3.e5)").
  const varNum = new Map<string, number>();
  for (const name of map.keys()) if (groupOf(name) === 'variations') varNum.set(shortChapter(name), parseInt(name) || 99);
  const num = (name: string) =>
    groupOf(name) === 'variations' ? parseInt(name) || 99 : varNum.get(shortChapter(name)) ?? 99;
  return [...map.entries()]
    .map(([name, lines]) => ({ name, group: groupOf(name), lines }))
    .sort(
      (a, b) =>
        order.indexOf(a.group) - order.indexOf(b.group) ||
        num(a.name) - num(b.name) ||
        b.lines.length - a.lines.length ||
        a.name.localeCompare(b.name),
    );
}

/** Lines of one chapter (or all lines when no chapter is given). */
export function linesIn(op: Opening, chapter: string | null | undefined): Line[] {
  return chapter ? op.lines.filter((l) => l.chapter === chapter) : op.lines;
}

/** Chapter title without "Traps: " / "Blunders: " and the leading number. */
export const shortChapter = (name: string) => name.replace(/^(Traps|Blunders): /, '').replace(/^\d+\.\s*/, '');
