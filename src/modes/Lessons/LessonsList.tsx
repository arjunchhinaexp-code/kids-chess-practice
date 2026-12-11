import { Link } from 'react-router-dom';
import { LESSONS } from '../../content/kids/lessons';
import { useActiveProfile, useStore } from '../../data/store';
import { TopBar } from '../../ui/TopBar';

export const UNLOCK_STARS = 2;

export function LessonsList() {
  const p = useActiveProfile()!;
  const results = useStore((s) => s.lessons[p.id]) ?? {};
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
