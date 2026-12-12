import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import { getOpening } from '../../content/openings';
import { dayStr, isDue, mastery } from '../../engine/leitner';
import { lineKey, useReviews } from '../../data/store';
import type { ReviewState } from '../../engine/leitner';
import type { Line, Opening } from '../../engine/openingTree';
import { linesIn } from './chapters';

/** Pick the most useful line to practise next (optionally within some lines only). */
export function pickLine(op: Opening, reviews: Record<string, ReviewState>, pool: Line[] = op.lines) {
  const today = dayStr();
  const withState = pool.map((l) => ({ l, r: reviews[lineKey(op.id, l.id)] }));
  const due = withState.filter((x) => isDue(x.r, today) && mastery(x.r) !== 'new');
  if (due.length) return { line: due.sort((a, b) => a.r!.box - b.r!.box)[0].l, mode: 'recall' as const };
  const fresh = withState.find((x) => mastery(x.r) === 'new');
  if (fresh) return { line: fresh.l, mode: 'watch' as const };
  // Everything practised and nothing due: least-known line.
  return { line: withState.sort((a, b) => (a.r?.box ?? 0) - (b.r?.box ?? 0))[0].l, mode: 'recall' as const };
}

export function PracticePicker() {
  const { openingId = '' } = useParams();
  const [params] = useSearchParams();
  const reviews = useReviews();
  const op = getOpening(openingId);
  if (!op) return <Navigate to="/openings" replace />;
  const chapter = params.get('chapter');
  const pool = linesIn(op, chapter);
  const { line, mode } = pickLine(op, reviews, pool.length ? pool : op.lines);
  const q = chapter ? `?chapter=${encodeURIComponent(chapter)}` : '';
  return <Navigate to={`/openings/${op.id}/line/${line.id}/${mode}${q}`} replace />;
}

/** A random trap or blunder for a quick "find the move" check. */
export function CheckPicker() {
  const { openingId = '' } = useParams();
  const [params] = useSearchParams();
  const reviews = useStore_reviews();
  const op = getOpening(openingId);
  if (!op) return <Navigate to="/openings" replace />;
  const kind = params.get('kind'); // 'trap' | 'danger' | null (both)
  const pool = op.lines.filter((l) => (kind ? l.kind === kind : l.kind === 'trap' || l.kind === 'danger'));
  if (!pool.length) return <Navigate to={`/openings/${op.id}`} replace />;
  // Prefer checks not passed recently.
  const today = dayStr();
  const fresh = pool.filter((l) => {
    const r = reviews[`check:${op.id}/${l.id}`];
    return !r || isDue(r, today);
  });
  const from = fresh.length ? fresh : pool;
  const line = from[Math.floor(Math.random() * from.length)];
  return <Navigate to={`/openings/${op.id}/line/${line.id}/check${kind ? `?kind=${kind}` : ''}`} replace />;
}

const useStore_reviews = useReviews;
