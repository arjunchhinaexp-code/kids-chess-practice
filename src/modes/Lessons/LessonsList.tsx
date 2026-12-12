import { Link } from 'react-router-dom';
import { LESSONS } from '../../content/kids/lessons';
import { COURSE_LESSONS } from '../../content/course/chapters';
import { useActiveProfile, useStore } from '../../data/store';
import { TopBar } from '../../ui/TopBar';

export const UNLOCK_STARS = 2;

export function LessonsList() {
  const p = useActiveProfile()!;
  const results = useStore((s) => s.lessons[p.id]) ?? {};
  if (p.track === 'adult') return <CourseList results={results} />;
  return (
    <div className="page">
      <TopBar title="Lessons" back="/home" />
      <div className="lesson-path">
        {LESSONS.map((l, i) => {
          const stars = results[l.id]?.stars ?? 0;
          const prevStars = i === 0 ? 3 : results[LESSONS[i - 1].id]?.stars ?? 0;
          const locked = p.track === 'kid' && prevStars < UNLOCK_STARS;
          const body = (
            <>
              <span className="lesson-emoji">{locked ? '🔒' : l.emoji}</span>
              <span className="lesson-title">
                {i + 1}. {l.title}
              </span>
              <span className="stars">
                {[1, 2, 3].map((n) => (
                  <span key={n} className={n <= stars ? 'on' : ''}>
                    ★
                  </span>
                ))}
              </span>
            </>
          );
          return locked ? (
            <div key={l.id} className="lesson-node locked">
              {body}
            </div>
          ) : (
            <Link key={l.id} to={`/lessons/${l.id}`} className={`lesson-node ${stars ? 'done' : ''}`}>
              {body}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

/** Grown-ups: the Middlegame course. All chapters open; stars show how well each went. */
function CourseList({ results }: { results: Record<string, { stars: number }> }) {
  return (
    <div className="page">
      <TopBar title="Middlegame course" back="/home" />
      <div className="pad course-intro">
        <p className="muted">
          Real positions from London and Caro-Kann games, rated about 1300 → 1800 within each chapter. Read the coaching card,
          then solve. A wrong move or a hint costs a star.
        </p>
        <Link className="btn primary" to="/lessons/mg-quick-check">
          ⚡ Quick blunder check (6 positions)
        </Link>
      </div>
      <div className="lesson-path course">
        {COURSE_LESSONS.map((l, i) => {
          const stars = results[l.id]?.stars ?? 0;
          return (
            <Link key={l.id} to={`/lessons/${l.id}`} className={`lesson-node ${stars ? 'done' : ''}`}>
              <span className="lesson-emoji">{l.emoji}</span>
              <span className="lesson-title">
                {i + 1}. {l.title}
                <small className="muted"> · {l.tasks.length} positions</small>
              </span>
              <span className="stars">
                {[1, 2, 3].map((n) => (
                  <span key={n} className={n <= stars ? 'on' : ''}>
                    ★
                  </span>
                ))}
              </span>
            </Link>
          );
        })}
        <Link to="/lessons/piece-power" className="lesson-node muted-node">
          <span className="lesson-emoji">🧒</span>
          <span className="lesson-title">Beginner lessons (the kids’ ladder)</span>
          <span />
        </Link>
      </div>
    </div>
  );
}
