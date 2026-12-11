import type { LineKind } from '../../engine/openingTree';
import type { MasteryLevel } from '../../engine/leitner';

export const KIND_LABEL: Record<LineKind, string> = {
  main: 'Main line',
  alt: 'Also good',
  trap: 'Trap to spring',
  danger: 'Trap to avoid',
};

export const MASTERY_LABEL: Record<MasteryLevel, string> = {
  new: 'Not started',
  learning: 'Learning',
  mastered: 'Mastered',
};
