import { Link } from 'react-router-dom';
import { openingsFor } from '../../content/openings';
import { mastery } from '../../engine/leitner';
import { lineKey, useActiveProfile, useReviews } from '../../data/store';
import { TopBar } from '../../ui/TopBar';
import { MiniBoard } from '../../board/MiniBoard';

export function OpeningsList() {
  const reviews = useReviews();
  const profile = useActiveProfile()!;
  return (
    <div className="page">
      <TopBar title="Openings" back="/home" />
      <div className="grid-cards">
        {openingsFor(profile.track).map((op) => {
          const total = op.lines.length;
          const done = op.lines.filter((l) => mastery(reviews[lineKey(op.id, l.id)]) === 'mastered').length;
          const learning = op.lines.filter((l) => mastery(reviews[lineKey(op.id, l.id)]) === 'learning').length;
          const mainEnd = op.lines[0].nodes[Math.min(5, op.lines[0].nodes.length - 1)];
          return (
            <div key={op.id} className="card opening-card">
              <Link to={`/openings/${op.id}`} className="opening-card-top">
                <MiniBoard fen={mainEnd.fen} orientation={op.side === 'w' ? 'white' : 'black'} />
                <div>
                  <h2>
                    {op.emoji} {op.name}
                  </h2>
                  <p className="muted">You play {op.side === 'w' ? 'White' : 'Black'}</p>
                  <p>{op.summary}</p>
                </div>
              </Link>
              <div className="progress">
                <div className="bar">
                  <i className="m-mastered" style={{ width: `${(done / total) * 100}%` }} />
                  <i className="m-learning" style={{ width: `${(learning / total) * 100}%` }} />
                </div>
                <span>
                  {done} of {total} lines mastered
                </span>
              </div>
              <div className="row">
                <Link className="btn" to={`/openings/${op.id}`}>
                  🔍 Explore
                </Link>
                <Link className="btn" to={`/openings/${op.id}/map`}>
                  🗺️ Map
                </Link>
                <Link className="btn primary" to={`/openings/${op.id}/practice`}>
                  🎯 Practise
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
