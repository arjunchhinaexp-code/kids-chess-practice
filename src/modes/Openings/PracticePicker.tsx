import { Navigate, useParams } from 'react-router-dom';
import { getOpening } from '../../content/openings';
import { dayStr, isDue, mastery } from '../../engine/leitner';
import { lineKey, useReviews } from '../../data/store';
import type { ReviewState } from '../../engine/leitner';
import type { Opening } from '../../engine/openingTree';

/** Pick the most useful line to practise next. */
export function pickLine(op: Opening, reviews: Record<string, ReviewState>) {
  const today = dayStr();
  const withState = op.lines.map((l) => ({ l, r: reviews[lineKey(op.id, l.id)] }));
  const due = withState.filter((x) => isDue(x.r, today) && mastery(x.r) !== 'new');
  if (due.length) return { line: due.sort((a, b) => a.r!.box - b.r!.box)[0].l, mode: 'recall' as const };
  const fresh = withState.find((x) => mastery(x.r) === 'new');
  if (fresh) return { line: fresh.l, mode: 'watch' as const };
  // Everything practised and nothing due: least-known line.
  return { line: withState.sort((a, b) => (a.r?.box ?? 0) - (b.r?.box ?? 0))[0].l, mode: 'recall' as const };
}

export function PracticePicker() {
  const { openingId = '' } = useParams();
  const reviews = useReviews();
  const op = getOpening(openingId);
  if (!op) return <Navigate to="/openings" replace />;
  const { line, mode } = pickLine(op, reviews);
  return <Navigate to={`/openings/${op.id}/line/${line.id}/${mode}`} replace />;
}
