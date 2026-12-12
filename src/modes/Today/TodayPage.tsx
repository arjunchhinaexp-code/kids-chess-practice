import { Link } from 'react-router-dom';
import { openingsFor } from '../../content/openings';
import { LESSONS } from '../../content/kids/lessons';
import { COURSE_LESSONS } from '../../content/course/chapters';
import { dayStr, isDue, mastery } from '../../engine/leitner';
import { lineKey, useActiveProfile, useReviews, useStore, type Attempt } from '../../data/store';
import { TopBar } from '../../ui/TopBar';
import { UNLOCK_STARS } from '../Lessons/LessonsList';

interface Item {
  to: string;
  emoji: string;
  title: string;
  text: string;
  done: boolean;
  progress?: string;
}

const NONE: Attempt[] = [];

export function TodayPage() {
  const p = useActiveProfile()!;
  const kid = p.track === 'kid';
  const reviews = useReviews();
  const outbox = useStore((s) => s.outbox) ?? NONE;
  const lessons = useStore((s) => s.lessons[p.id]);
  const saved = useStore((s) => s.savedPuzzles[p.id]);
  const ladderLevel = useStore((s) => s.mateLadder?.[p.id]?.level ?? 1);
  const today = dayStr();
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const todays = outbox.filter((a) => a.profileId === p.id && a.createdAt >= startOfDay.getTime());
  const count = (t: Attempt['itemType']) => todays.filter((a) => a.itemType === t).length;

  const items: Item[] = [];

  // 1. Lesson (kids) — the first unfinished, unlocked lesson.
  if (kid) {
    const next = LESSONS.find((l, i) => {
      const prev = i === 0 ? 3 : lessons?.[LESSONS[i - 1].id]?.stars ?? 0;
      return prev >= UNLOCK_STARS && (lessons?.[l.id]?.stars ?? 0) < 3;
    });
    if (next)
      items.push({
        to: `/lessons/${next.id}`,
        emoji: next.emoji,
        title: `Lesson: ${next.title}`,
        text: 'Learn a new trick',
        done: (lessons?.[next.id]?.updatedAt ?? 0) >= startOfDay.getTime(),
      });
  }

  // 2. Opening lines due for recall (or one new line to watch).
  const ops = openingsFor(p.track);
  const due = ops.flatMap((op) =>
    op.lines
      .filter((l) => isDue(reviews[lineKey(op.id, l.id)], today))
      .map((l) => ({ op, l })),
  );
  for (const { op, l } of due.slice(0, kid ? 1 : 3)) {
    items.push({
      to: `/openings/${op.id}/line/${l.id}/recall`,
      emoji: op.emoji,
      title: `Recall: ${l.name}`,
      text: `${op.name}: play it from memory`,
      done: false,
    });
  }
  if (due.length === 0) {
    const fresh = ops.flatMap((op) => op.lines.map((l) => ({ op, l }))).find(({ op, l }) => mastery(reviews[lineKey(op.id, l.id)]) === 'new');
    if (fresh)
      items.push({
        to: `/openings/${fresh.op.id}/line/${fresh.l.id}/watch`,
        emoji: fresh.op.emoji,
        title: `New line: ${fresh.l.name}`,
        text: `${fresh.op.name}: watch, then practise`,
        done: false,
      });
  }

  // 3. Review missed puzzles.
  const dueReviews = Object.values(saved ?? {}).filter((t) => isDue(reviews[`puzzle:${t[0]}`], today)).length;
  if (dueReviews)
    items.push({
      to: '/puzzles?mode=review',
      emoji: '🔁',
      title: 'Review missed puzzles',
      text: `${dueReviews} waiting`,
      done: false,
    });


  // 5. Rated puzzles.
  const puzzleGoal = kid ? 5 : 10;
  const solvedToday = kid ? count('mate') : count('puzzle');
  if (kid) items.push({
    to: kid ? '/mate' : '/puzzles',
    emoji: kid ? '🪜' : '🧩',
    title: kid ? `Checkmate ladder (level ${ladderLevel})` : 'Rated puzzles',
    text: kid ? 'Find the checkmate!' : 'Tactics at your level',
    done: solvedToday >= puzzleGoal,
    progress: `${Math.min(solvedToday, puzzleGoal)}/${puzzleGoal}`,
  });

  // Grown-ups: the next Middlegame course chapter and a quick blunder check.
  if (!kid) {
    const nextCh = COURSE_LESSONS.find((l) => (lessons?.[l.id]?.stars ?? 0) < 2) ?? COURSE_LESSONS[0];
    items.push({
      to: `/lessons/${nextCh.id}`,
      emoji: nextCh.emoji,
      title: `Middlegame: ${nextCh.title}`,
      text: 'Coaching card + real positions',
      done: (lessons?.[nextCh.id]?.updatedAt ?? 0) >= startOfDay.getTime(),
    });
    items.push({
      to: '/lessons/mg-quick-check',
      emoji: '🛑',
      title: 'Safe or blunder? (6 positions)',
      text: 'Train the blunder check before every move',
      done: (lessons?.['mg-quick-check']?.updatedAt ?? 0) >= startOfDay.getTime(),
    });
  }

  // Grown-ups: quick checks on real traps and blunders, then puzzles from your openings.
  if (!kid) {
    const london = new Date().getDate() % 2 === 0;
    const opId = london ? 'london' : 'caro-kann';
    const checks = count('check');
    items.push({
      to: `/openings/${opId}/check?kind=trap`,
      emoji: '🪤',
      title: `Traps to set (${london ? 'London' : 'Caro-Kann'})`,
      text: 'Your opponent slips: find the punishing move',
      done: checks >= 3,
      progress: `${Math.min(checks, 3)}/3`,
    });
    items.push({
      to: `/openings/${opId}/check?kind=danger`,
      emoji: '🚫',
      title: `Blunder check (${london ? 'London' : 'Caro-Kann'})`,
      text: 'A common club-level mistake is tempting: find a safe move',
      done: checks >= 6,
      progress: `${Math.max(0, Math.min(checks - 3, 3))}/3`,
    });
    items.push({
      to: `/puzzles?theme=${london ? 'op:london:early' : 'op:caro:early'}`,
      emoji: london ? '♙' : '♟',
      title: london ? 'London traps (puzzles)' : 'Caro-Kann traps (puzzles)',
      text: 'Real tactics from the first 12 moves of games in your opening',
      done: count('puzzle') >= 10,
      progress: `${Math.min(count('puzzle'), 10)}/10`,
    });
  }

  const doneCount = items.filter((i) => i.done).length;

  return (
    <div className="page">
      <TopBar title="Today’s practice" back="/home" />
      <div className="today pad">
        <p className="muted">
          {doneCount === items.length ? '🌟 All done for today. Great work!' : `${doneCount} of ${items.length} done`}
        </p>
        <ol className="today-list">
          {items.map((it, i) => (
            <li key={i}>
              <Link to={it.to} className={`today-item ${it.done ? 'done' : ''}`}>
                <span className="today-emoji">{it.done ? '✅' : it.emoji}</span>
                <span className="today-body">
                  <strong>{it.title}</strong>
                  <small>{it.text}</small>
                </span>
                {it.progress && <span className="pill">{it.progress}</span>}
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
