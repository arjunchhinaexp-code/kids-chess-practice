import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { MiniBoard } from '../../board/MiniBoard';
import { LESSONS } from '../../content/kids/lessons';
import { openingsFor } from '../../content/openings';
import { dailyStats, mistakes, summarize, type DayStats } from '../../engine/activity';
import { parseUci, turnOf } from '../../engine/chessUtil';
import { mastery } from '../../engine/leitner';
import { getLevel, newLadder } from '../../engine/mateLadder';
import { lineKey, useActiveProfile, useStore, type Attempt } from '../../data/store';
import { syncConfigured, useSync } from '../../data/sync';
import { TopBar } from '../../ui/TopBar';

const BAR = '#257de0';
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const dayDate = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const fmtDay = (day: string) =>
  dayDate(day).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });

/** List of the family's kid players (for grown-ups). */
export function ProgressIndex() {
  const me = useActiveProfile()!;
  const kids = useStore((s) => s.profiles).filter((p) => p.track === 'kid');
  if (me.track === 'kid') return <Navigate to="/home" replace />;
  if (kids.length === 1) return <Navigate to={`/progress/${kids[0].id}`} replace />;
  return (
    <div className="page">
      <TopBar title="👪 Family progress" back="/home" />
      <div className="pad">
        {kids.length === 0 && <p>No kid players yet. Add one from the player picker.</p>}
        <div className="profile-grid">
          {kids.map((k) => (
            <Link key={k.id} to={`/progress/${k.id}`} className="profile-tile track-kid">
              <span className="avatar">{k.avatar}</span>
              <span className="name">{k.name}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ProgressPage() {
  const { profileId = '' } = useParams();
  const me = useActiveProfile()!;
  const kid = useStore((s) => s.profiles.find((p) => p.id === profileId));
  const outbox = useStore((s) => s.outbox);
  const ladder = useStore((s) => s.mateLadder?.[profileId]) ?? newLadder();
  const lessons = useStore((s) => s.lessons[profileId]);
  const stickers = useStore((s) => s.stickers[profileId]);
  const reviews = useStore((s) => s.reviews[profileId]);
  const sync = useSync();
  const [showTable, setShowTable] = useState(false);
  const [picked, setPicked] = useState<DayStats | null>(null);

  const days = useMemo(() => dailyStats(outbox, profileId, 14), [outbox, profileId]);
  const week = summarize(days.slice(-7));
  const errs = useMemo(() => mistakes(outbox, profileId), [outbox, profileId]);

  // Kids reach this only through the parent-locked Settings page, and only for themselves.
  if (me.track === 'kid' && me.id !== profileId) return <Navigate to="/home" replace />;
  if (!kid) return <Navigate to="/progress" replace />;

  const lv = getLevel(ladder.level);
  const maxBar = Math.max(1, ...days.map((d) => d.total));
  const kidOpenings = openingsFor('kid');
  const activeDays = days.filter((d) => d.total > 0).reverse();

  return (
    <div className="page progress-page">
      <TopBar title={`${kid.avatar} ${kid.name}’s progress`} back="/home" />
      <div className="progress-wrap">
        {!syncConfigured || !sync.email ? (
          <p className="hint">
            Showing practice done on <b>this device</b>. To see practice from his other devices too, turn on sync
            (Settings → Sync).
          </p>
        ) : null}

        <section className="stat-row" aria-label="This week">
          <Stat label="Days practised (7 days)" value={`${week.activeDays}`} />
          <Stat label="Minutes (7 days)" value={week.total && week.minutes === 0 ? '<1' : `${week.minutes}`} />
          <Stat label="Right first try" value={week.firstTryPct === null ? '—' : `${week.firstTryPct}%`} />
          <Stat label="Checkmate ladder" value={`Level ${lv.level}`} note={`${lv.name} · best ${ladder.best}`} />
        </section>

        <section className="card">
          <div className="chart-head">
            <h2>Last 14 days</h2>
            <button className="btn small" onClick={() => setShowTable(!showTable)}>
              {showTable ? 'Show chart' : 'Show as table'}
            </button>
          </div>
          <p className="hint">Puzzles, lesson steps and opening drills per day. Tap a bar for details.</p>
          {!showTable ? (
            <>
              <div className="bars" role="img" aria-label="Practice per day for the last 14 days">
                {days.map((d) => (
                  <button
                    key={d.day}
                    className={`bar-col ${picked?.day === d.day ? 'on' : ''}`}
                    onClick={() => setPicked(picked?.day === d.day ? null : d)}
                    title={`${fmtDay(d.day)}: ${d.total} done, ${d.firstTry} right first try`}
                  >
                    <span className="bar-plot">
                      {d.total > 0 && (
                        <span className="bar-fill" style={{ height: `${(d.total / maxBar) * 100}%`, background: BAR }} />
                      )}
                    </span>
                    <span className="bar-label">{WEEKDAY[dayDate(d.day).getDay()][0]}</span>
                  </button>
                ))}
              </div>
              {picked && (
                <div className="bar-tip">
                  <strong>{fmtDay(picked.day)}</strong>: {picked.total} done
                  {picked.total > 0 && ` · ${Math.round((picked.firstTry / picked.total) * 100)}% right first try · ${picked.minutes || '<1'} min`}
                </div>
              )}
            </>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Day</th>
                  <th>Done</th>
                  <th>First try</th>
                  <th>Minutes</th>
                </tr>
              </thead>
              <tbody>
                {days
                  .slice()
                  .reverse()
                  .map((d) => (
                    <tr key={d.day}>
                      <td>{fmtDay(d.day)}</td>
                      <td>{d.total}</td>
                      <td>{d.total ? `${Math.round((d.firstTry / d.total) * 100)}%` : '—'}</td>
                      <td>{d.minutes}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="card">
          <h2>Day by day</h2>
          {activeDays.length === 0 && <p className="hint">No practice in the last 14 days on this device.</p>}
          <ul className="day-log">
            {activeDays.map((d) => (
              <li key={d.day}>
                <strong>{fmtDay(d.day)}</strong>
                <span>
                  {[
                    d.mates && `🪜 ${plural(d.mates, 'checkmate')} (${d.matesFirstTry} first try)`,
                    d.lessonTasks && `🎓 ${plural(d.lessonTasks, 'lesson step')} (${d.lessonsFirstTry} first try)`,
                    d.openingDrills && `🏹 ${plural(d.openingDrills, 'opening drill')}`,
                    d.puzzles && `🧩 ${plural(d.puzzles, 'puzzle')}`,
                    d.minutes && `⏱ ${d.minutes} min`,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                  {d.levelChanges.length > 0 && <em> · {d.levelChanges.join(', ')}</em>}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="section-title">Mistakes to go over together</h2>
          {errs.length === 0 && <p className="hint">No mistakes recorded yet. 🎉</p>}
          <div className="mistake-grid">
            {errs.map((a) => (
              <MistakeCard key={a.id} a={a} />
            ))}
          </div>
        </section>

        <section className="card">
          <h2>Lessons</h2>
          <ul className="lesson-stars">
            {LESSONS.map((l, i) => {
              const st = lessons?.[l.id]?.stars ?? 0;
              return (
                <li key={l.id}>
                  <span>
                    {i + 1}. {l.emoji} {l.title}
                  </span>
                  <span className="stars" aria-label={`${st} of 3 stars`}>
                    {[1, 2, 3].map((n) => (
                      <span key={n} className={n <= st ? 'on' : ''}>
                        ★
                      </span>
                    ))}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="hint">Stickers collected: {stickers?.length ?? 0} {stickers?.join(' ')}</p>
        </section>

        {kidOpenings.map((op) => {
          const ms = op.lines.map((l) => mastery(reviews?.[lineKey(op.id, l.id)]));
          return (
            <section key={op.id} className="card">
              <h2>
                {op.emoji} {op.name}
              </h2>
              <p>
                {ms.filter((m) => m === 'mastered').length} mastered · {ms.filter((m) => m === 'learning').length}{' '}
                learning · {ms.filter((m) => m === 'new').length} not started (of {op.lines.length} lines)
              </p>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="card stat">
      <span className="stat-value">{value}</span>
      <span className="stat-label">{label}</span>
      {note && <span className="stat-note">{note}</span>}
    </div>
  );
}

const WHAT: Record<string, string> = { mate: 'Checkmate ladder', lesson: 'Lesson', line: 'Opening', check: 'Opening check', puzzle: 'Puzzle' };

function MistakeCard({ a }: { a: Attempt }) {
  const arrows = [
    ...(a.wrong ?? []).slice(0, 2).map((u) => ({ ...parseUci(u), color: '#e53935' })),
    ...(a.answer ? [{ ...parseUci(a.answer), color: '#43a047' }] : []),
  ];
  const lessonId = a.itemType === 'lesson' ? a.itemId.split('#')[0] : null;
  const lesson = lessonId ? LESSONS.find((l) => l.id === lessonId) : null;
  const title =
    a.itemType === 'mate'
      ? `${WHAT.mate} · ${getLevel(Number(a.itemId.slice(1)) || 1).name}`
      : lesson
        ? `${WHAT.lesson} · ${lesson.title}`
        : WHAT[a.itemType] ?? a.itemType;
  return (
    <div className="card mistake">
      <MiniBoard fen={a.fen!} orientation={turnOf(a.fen!) === 'b' ? 'black' : 'white'} arrows={arrows} />
      <div className="mistake-body">
        <strong>{title}</strong>
        {a.detail && a.itemType === 'lesson' && <small>{a.detail}</small>}
        <small>
          <span className="key red" /> his move{(a.wrong?.length ?? 0) > 1 ? 's' : ''} · <span className="key green" />{' '}
          right move
        </small>
        <small className="muted">
          {new Date(a.createdAt).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })}
        </small>
      </div>
    </div>
  );
}
