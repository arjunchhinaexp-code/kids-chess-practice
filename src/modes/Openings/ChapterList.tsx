import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { mastery } from '../../engine/leitner';
import type { Opening } from '../../engine/openingTree';
import { lineKey, useReviews } from '../../data/store';
import { chaptersOf, GROUP_LABEL, shortChapter, type ChapterGroup } from './chapters';
import { KIND_LABEL, MASTERY_LABEL } from './kinds';

/** The opening's course: chapters of variations, traps you can set and blunders to avoid. */
export function ChapterList({ op }: { op: Opening }) {
  const reviews = useReviews();
  const nav = useNavigate();
  const [open, setOpen] = useState<string | null>(null);
  const chapters = chaptersOf(op);
  const groups: ChapterGroup[] = ['variations', 'traps', 'blunders'];
  return (
    <>
      {groups.map((g) => {
        const list = chapters.filter((c) => c.group === g);
        if (!list.length) return null;
        const total = list.reduce((n, c) => n + c.lines.length, 0);
        return (
          <section key={g}>
            <h2 className="section-title">
              {GROUP_LABEL[g]} <span className="muted">· {total}</span>
            </h2>
            {g !== 'variations' && (
              <Link className="btn small check-all" to={`/openings/${op.id}/check?kind=${g === 'traps' ? 'trap' : 'danger'}`}>
                ⚡ Quick check: random {g === 'traps' ? 'trap' : 'blunder'}
              </Link>
            )}
            <ul className="chapter-list">
              {list.map((c) => {
                const ms = c.lines.map((l) => mastery(reviews[lineKey(op.id, l.id)]));
                const done = ms.filter((m) => m === 'mastered').length;
                const learning = ms.filter((m) => m === 'learning').length;
                const isOpen = open === c.name;
                return (
                  <li key={c.name} className="chapter">
                    <button className="chapter-head" onClick={() => setOpen(isOpen ? null : c.name)}>
                      <span className="chapter-name">{g === 'variations' ? c.name : shortChapter(c.name)}</span>
                      <span className="chapter-count">
                        {done}/{c.lines.length}
                      </span>
                      <span className="bar">
                        <i className="m-mastered" style={{ width: `${(done / c.lines.length) * 100}%` }} />
                        <i className="m-learning" style={{ width: `${(learning / c.lines.length) * 100}%` }} />
                      </span>
                    </button>
                    {isOpen && (
                      <div className="chapter-body">
                        <div className="row">
                          <button
                            className="btn small primary"
                            onClick={() => nav(`/openings/${op.id}/practice?chapter=${encodeURIComponent(c.name)}`)}
                          >
                            🎯 Practise this chapter
                          </button>
                          <Link className="btn small" to={`/openings/${op.id}/map?chapter=${encodeURIComponent(c.name)}`}>
                            🗺️ Map
                          </Link>
                        </div>
                        <ul className="line-list">
                          {c.lines.map((l) => {
                            const m = mastery(reviews[lineKey(op.id, l.id)]);
                            return (
                              <li key={l.id} className="line-item">
                                <div>
                                  <span className={`mastery-dot m-${m}`} title={MASTERY_LABEL[m]} />
                                  <strong>{l.name}</strong>
                                  <span className={`tag tag-kind-${l.kind}`}>{KIND_LABEL[l.kind]}</span>
                                  <p>{l.summary}</p>
                                </div>
                                <div className="line-actions">
                                  <button className="btn small" onClick={() => nav(`/openings/${op.id}/line/${l.id}/watch`)}>
                                    ▶ Watch
                                  </button>
                                  {(l.kind === 'trap' || l.kind === 'danger') && (
                                    <button className="btn small" onClick={() => nav(`/openings/${op.id}/line/${l.id}/check`)}>
                                      ⚡ Check
                                    </button>
                                  )}
                                  <button
                                    className="btn small primary"
                                    onClick={() => nav(`/openings/${op.id}/line/${l.id}/guided`)}
                                  >
                                    Practise
                                  </button>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </>
  );
}
