import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Board, type BoardArrow, type BoardHighlight } from '../../board/Board';
import { getOpening } from '../../content/openings';
import { describeMove, type Square } from '../../engine/chessUtil';
import { moveColor, safeAlternatives, type TreeNode } from '../../engine/openingTree';
import { MASTERED_BOX, mastery } from '../../engine/leitner';
import { lineKey, useReviews, useStore } from '../../data/store';
import { TopBar } from '../../ui/TopBar';
import { sound } from '../../ui/sound';
import { KIND_LABEL, MASTERY_LABEL } from './kinds';

type Mode = 'watch' | 'guided' | 'recall' | 'check';
const MODES: { id: Mode; label: string; help: string }[] = [
  { id: 'watch', label: '1 · Watch', help: 'The line plays itself. Read each caption.' },
  { id: 'guided', label: '2 · Guided', help: 'You play your moves. The arrow shows you where.' },
  { id: 'recall', label: '3 · Recall', help: 'Play your moves from memory. No arrows!' },
  { id: 'check', label: '⚡ Check', help: 'Jump straight to the critical moment and find the right move.' },
];

type Status = 'playing' | 'done-ok' | 'done-fail';

export function LineTrainer() {
  const { openingId = '', lineId = '', mode: modeParam = 'watch' } = useParams();
  const nav = useNavigate();
  const op = getOpening(openingId);
  const line = op?.lines.find((l) => l.id === lineId);
  const mode = (['watch', 'guided', 'recall', 'check'].includes(modeParam) ? modeParam : 'watch') as Mode;
  const [params] = useSearchParams();
  const chapterQ = params.get('chapter');
  const kindQ = params.get('kind');
  /** Check mode starts at the critical moment: before your blunder, or after the opponent's. */
  const startPly =
    mode === 'check' && line && line.mistakeIndex >= 0
      ? line.kind === 'danger'
        ? line.mistakeIndex
        : line.mistakeIndex + 1
      : 0;
  const recordReview = useStore((s) => s.recordReview);
  const logAttempt = useStore((s) => s.logAttempt);
  const reviews = useReviews();

  const [ply, setPly] = useState(startPly);
  const [paused, setPaused] = useState(false);
  const [errors, setErrors] = useState(0);
  const [hint, setHint] = useState(false);
  const [status, setStatus] = useState<Status>('playing');
  const [message, setMessage] = useState<{ text: string; tone: 'good' | 'bad' | 'info' } | null>(null);
  /** In a danger line: the user walked into the trap and we are showing the punishment. */
  const [punishing, setPunishing] = useState(false);
  /** In a danger line: the user played a safe move instead of the mistake. */
  const [safeNode, setSafeNode] = useState<TreeNode | null>(null);
  const startedAt = useRef(Date.now());
  const [runId, setRunId] = useState(0);

  // Reset when the line or mode changes.
  useEffect(() => {
    setPly(startPly);
    setPaused(false);
    setErrors(0);
    setHint(false);
    setStatus('playing');
    setMessage(null);
    setPunishing(false);
    setSafeNode(null);
    startedAt.current = Date.now();
  }, [openingId, lineId, mode, runId]);

  const nodes = line?.nodes ?? [];
  const isDanger = line?.kind === 'danger';
  /** For danger lines (practice modes) the drill ends where you must avoid the mistake. */
  const stopAt = isDanger && mode !== 'watch' && !punishing ? line!.mistakeIndex : nodes.length;
  const current: TreeNode | null = safeNode ?? (ply > 0 ? nodes[ply - 1] : null);
  const fen = current ? current.fen : op?.root.fen ?? '';
  const next: TreeNode | undefined = nodes[ply];
  const autoplay = mode === 'watch' || punishing;
  const yourTurn = !!op && !autoplay && status === 'playing' && !!next && next.color === op.side && ply <= stopAt;

  // Finish detection.
  useEffect(() => {
    if (!op || !line || status !== 'playing' || safeNode) return;
    if (ply >= nodes.length) finish(!punishing);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ply]);

  function finish(ok: boolean) {
    setStatus(ok ? 'done-ok' : 'done-fail');
    if ((mode === 'recall' || mode === 'check') && op && line) {
      const key = mode === 'check' ? `check:${op.id}/${line.id}` : lineKey(op.id, line.id);
      recordReview(key, ok && errors === 0, {
        hintsUsed: hint ? 1 : 0,
        ms: Date.now() - startedAt.current,
        detail: `${mode}: ${line.name}`,
      });
    } else if (op && line) {
      logAttempt('line', `${op.id}/${line.id}`, ok, { ms: Date.now() - startedAt.current, detail: `${mode}: ${line.name}` });
    }
    if (ok) sound.win();
  }

  // Auto-play: watch mode plays everything; practice modes play the opponent's moves.
  useEffect(() => {
    if (!op || !line || status !== 'playing' || paused || safeNode) return;
    if (ply >= nodes.length) return;
    if (!autoplay && (next?.color === op.side || ply >= stopAt)) return;
    const justPlayed = ply > 0 ? nodes[ply - 1] : null;
    const delay = autoplay ? (justPlayed?.mistake ? 2600 : justPlayed?.key ? 2000 : ply === 0 ? 700 : 1500) : 650;
    const t = setTimeout(() => {
      const n = nodes[ply];
      (n.move?.captured ? sound.capture : sound.move)();
      setPly(ply + 1);
    }, delay);
    return () => clearTimeout(t);
  }, [op, line, ply, paused, autoplay, status, next, stopAt, safeNode, nodes]);

  // Messages for mistakes/key moves as they appear.
  useEffect(() => {
    if (!current || !op) return;
    if (current.mistake) {
      sound.bad();
      setMessage({
        text: current.color === op.side ? '❌ This is the mistake to avoid!' : '❗ Your opponent makes a mistake!',
        tone: 'bad',
      });
    } else if (current.key) setMessage({ text: '⭐ Strong move!', tone: 'good' });
  }, [current, op]);

  const arrows: BoardArrow[] = useMemo(() => {
    if (!op || !next || status !== 'playing' || safeNode) return [];
    if (autoplay) return [{ from: next.from!, to: next.to!, color: moveColor(op, next), width: 14 }];
    if (yourTurn && (mode === 'guided' || hint)) {
      if (isDanger && ply === stopAt)
        return safeAlternatives(op, line!).map((s) => ({ from: s.from!, to: s.to!, color: '#43a047' }));
      return [{ from: next.from!, to: next.to!, color: '#43a047' }];
    }
    return [];
  }, [op, next, status, autoplay, yourTurn, mode, hint, isDanger, ply, stopAt, line, safeNode]);

  if (!op || !line) return <div className="page">Line not found.</div>;

  function onMove(from: Square, to: Square) {
    if (!op || !line || !yourTurn || !next) return;
    if (isDanger && ply === stopAt) {
      const safe = safeAlternatives(op, line).find((s) => s.from === from && s.to === to);
      if (safe) {
        sound.good();
        setSafeNode(safe);
        setMessage({ text: '✅ Well done, you avoided the trap!', tone: 'good' });
        finish(true);
        return;
      }
      if (next.from === from && next.to === to) {
        setErrors((e) => e + 1);
        setPunishing(true);
        setPly(ply + 1);
        setMessage({ text: '😬 That’s the trap! Watch what happens…', tone: 'bad' });
        return;
      }
    }
    if (next.from === from && next.to === to) {
      (next.move?.captured ? sound.capture : sound.move)();
      setPly(ply + 1);
      setHint(false);
      setMessage(null);
      return;
    }
    // Wrong move.
    sound.bad();
    setErrors((e) => e + 1);
    setHint(true);
    const other = current ? current.children : op.root.children;
    const known = other.find((c) => c.from === from && c.to === to);
    if (known) {
      const names = op.lines.filter((l) => known.lineIds.includes(l.id)).map((l) => l.name);
      setMessage({
        text: `That move belongs to another line (${names[0]}). In this line, play the green arrow.`,
        tone: 'info',
      });
    } else setMessage({ text: 'Not this time. Look at the green arrow.', tone: 'bad' });
  }

  const highlights: BoardHighlight[] = [];
  if (current?.mistake) highlights.push({ square: current.to!, color: 'rgba(229,57,53,0.5)' });
  if (current?.key) highlights.push({ square: current.to!, color: 'rgba(249,168,37,0.5)' });

  const rev = reviews[lineKey(op.id, line.id)];
  const m = mastery(rev);
  const yourMovesLeft = nodes.slice(ply, stopAt).filter((n) => n.color === op.side).length;

  return (
    <div className="page trainer">
      <TopBar title={line.name} back={`/openings/${op.id}`} />
      <div className="mode-tabs">
        {MODES.filter((md) => md.id !== 'check' || line.kind === 'trap' || line.kind === 'danger').map((md) => (
          <button
            key={md.id}
            className={`mode-tab ${md.id === mode ? 'active' : ''}`}
            onClick={() => nav(`/openings/${op.id}/line/${line.id}/${md.id}`, { replace: true })}
          >
            {md.label}
          </button>
        ))}
      </div>
      <div className="split">
        <div className="board-col">
          <Board
            fen={fen}
            orientation={op.side === 'w' ? 'white' : 'black'}
            movable={yourTurn ? op.side : false}
            onMove={onMove}
            arrows={arrows}
            highlights={highlights}
            lastMove={current?.from ? [current.from, current.to!] : null}
          />
          {mode === 'watch' && status === 'playing' && (
            <div className="nav-row">
              <button className="btn" onClick={() => setPly(Math.max(0, ply - 1))} aria-label="Step back">
                ◀
              </button>
              <button className="btn primary" onClick={() => setPaused(!paused)}>
                {paused ? '▶ Play' : '⏸ Pause'}
              </button>
              <button
                className="btn"
                onClick={() => setPly(Math.min(nodes.length, ply + 1))}
                aria-label="Step forward"
              >
                ▶
              </button>
            </div>
          )}
        </div>
        <div className="panel-col">
          <section className="card">
            <p className="hint">{MODES.find((x) => x.id === mode)!.help}</p>
            <div className="line-meta">
              <span className={`tag tag-kind-${line.kind}`}>{KIND_LABEL[line.kind]}</span>
              <span className={`mastery-dot m-${m}`} /> {MASTERY_LABEL[m]}
              {rev && m !== 'mastered' && ` · ${Math.min(rev.box, MASTERED_BOX)}/${MASTERED_BOX} days`}
            </div>
          </section>
          {message && <div className={`flash flash-${message.tone}`}>{message.text}</div>}
          <section className="card caption">
            {current?.move ? (
              <>
                <div className="caption-move">
                  <span className={`dot ${current.color === 'w' ? 'dot-w' : 'dot-b'}`} />
                  {describeMove(current.move)}
                </div>
                {current.note && <p className="note">{current.note}</p>}
              </>
            ) : (
              <p className="note">{line.summary}</p>
            )}
            {status === 'playing' && !autoplay && (
              <p className="hint">
                {yourTurn
                  ? mode === 'check' && ply === startPly
                    ? isDanger
                      ? 'Careful: a tempting move here is a common blunder. Find a safe move.'
                      : 'Your opponent just made a mistake. Punish it!'
                    : isDanger && ply === stopAt
                    ? 'Careful! Find a SAFE move here.'
                    : `Your move (${yourMovesLeft} to go)`
                  : 'Opponent is thinking…'}
              </p>
            )}
          </section>
          {status !== 'playing' && (
            <section className={`card result ${status === 'done-ok' ? 'ok' : 'fail'}`}>
              <h2>
                {status === 'done-ok'
                  ? mode === 'recall' && errors === 0
                    ? '🏆 Perfect recall!'
                    : '🎉 Line complete!'
                  : '🙈 Trap sprung'}
              </h2>
              <p>{safeNode ? 'You found the safe move.' : line.result}</p>
              {mode === 'recall' && (
                <p className="hint">
                  {errors === 0
                    ? 'Counts toward mastery. Come back on another day to lock it in.'
                    : `${errors} slip${errors > 1 ? 's' : ''}. Try again later to count toward mastery.`}
                </p>
              )}
              <div className="row">
                <button className="btn" onClick={() => setRunId((r) => r + 1)}>
                  ↺ Again
                </button>
                {(mode === 'watch' || mode === 'guided') && (
                  <button
                    className="btn primary"
                    onClick={() =>
                      nav(`/openings/${op.id}/line/${line.id}/${mode === 'watch' ? 'guided' : 'recall'}`, {
                        replace: true,
                      })
                    }
                  >
                    Next: {mode === 'watch' ? 'Guided' : 'Recall'} →
                  </button>
                )}
                {mode === 'check' && (
                  <button
                    className="btn primary"
                    onClick={() => nav(`/openings/${op.id}/check${kindQ ? `?kind=${kindQ}` : ''}`)}
                  >
                    Next check →
                  </button>
                )}
                {mode === 'recall' && (
                  <button
                    className="btn primary"
                    onClick={() =>
                      nav(`/openings/${op.id}/practice${chapterQ ? `?chapter=${encodeURIComponent(chapterQ)}` : ''}`)
                    }
                  >
                    Next line →
                  </button>
                )}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
