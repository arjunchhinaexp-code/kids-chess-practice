import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { MAX_LEVEL } from '../../engine/mateLadder';
import { Board, type BoardArrow, type BoardHighlight } from '../../board/Board';
import { parseUci, tryMove, type Square } from '../../engine/chessUtil';
import { newRating, updateGlicko } from '../../engine/glicko';
import { dayStr, isDue } from '../../engine/leitner';
import {
  checkMove,
  nextPuzzle,
  THEMES,
  toPuzzle,
  userColor,
  type Puzzle,
  type PuzzleTuple,
} from '../../engine/puzzles';
import { useActiveProfile, useReviews, useStore } from '../../data/store';
import { TopBar } from '../../ui/TopBar';
import { sound } from '../../ui/sound';
import { speak } from '../../ui/speak';

type Mode = 'rated' | 'review' | 'spot';
type Status = 'loading' | 'opponent' | 'yours' | 'done' | 'empty' | 'error';

const PUZZLE_RD = 75;

export function startRating(track: 'kid' | 'adult') {
  return newRating(track === 'kid' ? 600 : 1400);
}

export function PuzzlesPage() {
  const profile = useActiveProfile()!;
  const kid = profile.track === 'kid';
  const [params, setParams] = useSearchParams();
  const mode = (params.get('mode') as Mode) || 'rated';
  const [theme, setTheme] = useState(params.get('theme') || 'all');

  const ratings = useStore((s) => s.ratings[profile.id]);
  const setRating = useStore((s) => s.setRating);
  const recordReview = useStore((s) => s.recordReview);
  const markPlayed = useStore((s) => s.markPuzzlePlayed);
  const savePuzzle = useStore((s) => s.savePuzzle);
  const recent = useStore((s) => s.recentPuzzles[profile.id]);
  const saved = useStore((s) => s.savedPuzzles[profile.id]);
  const reviews = useReviews();
  const ladderLevel = useStore((s) => s.mateLadder?.[profile.id]?.level ?? 1);

  const overall = ratings?.overall ?? startRating(profile.track);
  const today = dayStr();
  const dueReviews = Object.values(saved ?? {}).filter((t) => isDue(reviews[`puzzle:${t[0]}`], today));

  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [fen, setFen] = useState('');
  const [idx, setIdx] = useState(0);
  const [status, setStatus] = useState<Status>('loading');
  const [failed, setFailed] = useState(false);
  const [hint, setHint] = useState(0);
  const [lastMove, setLastMove] = useState<[Square, Square] | null>(null);
  const [msg, setMsg] = useState<{ text: string; tone: 'good' | 'bad' | 'info' } | null>(null);
  const [delta, setDelta] = useState<number | null>(null);
  const [wrongSq, setWrongSq] = useState<Square | null>(null);
  const [solutionArrows, setSolutionArrows] = useState<BoardArrow[]>([]);
  const timers = useRef<number[]>([]);
  const started = useRef(Date.now());

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const begin = useCallback(
    (p: Puzzle) => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
      setPuzzle(p);
      setFen(p.fen);
      setIdx(0);
      setFailed(false);
      setHint(0);
      setLastMove(null);
      setMsg(null);
      setDelta(null);
      setWrongSq(null);
      setSolutionArrows([]);
      setStatus('opponent');
      later(() => {
        const u = parseUci(p.moves[0]);
        const r = tryMove(p.fen, u);
        if (!r) return;
        setFen(r.fen);
        setLastMove([u.from, u.to]);
        setIdx(1);
        setStatus('yours');
        started.current = Date.now();
        (r.move.captured ? sound.capture : sound.move)();
        const side = userColor(p) === 'w' ? 'White' : 'Black';
        if (kid) speak(mode === 'spot' ? 'Which piece makes the winning move? Tap it!' : `Find the best move for ${side}!`);
      }, 800);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [kid, mode],
  );

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      if (mode === 'review') {
        const t = dueReviews[0] as PuzzleTuple | undefined;
        if (!t) {
          setPuzzle(null);
          setStatus('empty');
          return;
        }
        begin(toPuzzle(t));
        return;
      }
      const p = await nextPuzzle(overall.rating, theme, new Set(recent ?? []));
      if (!p) {
        setStatus('empty');
        return;
      }
      markPlayed(p.id);
      begin(p);
    } catch {
      setStatus('error');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, theme, begin]);

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, theme]);

  function finish(success: boolean) {
    if (!puzzle) return;
    setStatus('done');
    const ms = Date.now() - started.current;
    if (mode === 'spot') {
      recordReview(`spot:${puzzle.id}`, success, { ms });
    } else {
      const rec = recordReview(`puzzle:${puzzle.id}`, success, { hintsUsed: hint, ms });
      if (!success || mode === 'review') {
        savePuzzle([puzzle.id, puzzle.fen, puzzle.moves.join(' '), puzzle.rating, puzzle.themes.join(' ')]);
      }
      void rec;
      if (mode === 'rated') {
        const next = updateGlicko(overall, puzzle.rating, PUZZLE_RD, success ? 1 : 0);
        setRating('overall', { ...next, updatedAt: Date.now() });
        setDelta(Math.round(next.rating) - Math.round(overall.rating));
        if (theme !== 'all') {
          const tr = ratings?.[theme] ?? { ...overall };
          const tn = updateGlicko(tr, puzzle.rating, PUZZLE_RD, success ? 1 : 0);
          setRating(theme, { ...tn, updatedAt: Date.now() });
        }
      }
    }
    if (success) {
      sound.win();
      setMsg({ text: kid ? '🎉 Brilliant! You found it!' : '✅ Solved!', tone: 'good' });
      if (kid) speak('Brilliant! You found it!');
    }
  }

  function playSolutionFrom(startIdx: number, startFen: string) {
    // Animate the rest of the solution with arrows.
    if (!puzzle) return;
    let f = startFen;
    puzzle.moves.slice(startIdx).forEach((u, i) => {
      later(() => {
        const mv = parseUci(u);
        const r = tryMove(f, mv);
        if (!r) return;
        f = r.fen;
        setFen(r.fen);
        setLastMove([mv.from, mv.to]);
        setSolutionArrows([{ from: mv.from, to: mv.to, color: '#1e88e5' }]);
        (r.move.captured ? sound.capture : sound.move)();
      }, 900 * (i + 1));
    });
    later(() => setSolutionArrows([]), 900 * (puzzle.moves.length - startIdx + 1));
  }

  function onMove(from: Square, to: Square) {
    if (!puzzle || status !== 'yours' || mode === 'spot') return;
    const res = checkMove(puzzle, fen, idx, from, to);
    if (res.verdict === 'wrong') {
      sound.bad();
      setFailed(true);
      setWrongSq(to);
      setMsg({ text: kid ? 'Oops, not that one. Try again!' : 'Not the best move. Try again.', tone: 'bad' });
      if (kid) speak('Oops, try again!');
      later(() => setWrongSq(null), 900);
      return;
    }
    setFen(res.fen!);
    setLastMove([from, to]);
    setHint(0);
    setWrongSq(null);
    if (res.verdict === 'solved') {
      sound.good();
      finish(!failed && hint === 0);
      return;
    }
    sound.move();
    setMsg({ text: 'Good! Keep going…', tone: 'good' });
    setStatus('opponent');
    later(() => {
      const u = parseUci(puzzle.moves[idx + 1]);
      const r = tryMove(res.fen!, u);
      if (!r) return;
      setFen(r.fen);
      setLastMove([u.from, u.to]);
      setIdx(idx + 2);
      setStatus('yours');
      (r.move.captured ? sound.capture : sound.move)();
    }, 600);
  }

  function onSquareClick(sq: Square) {
    if (!puzzle || mode !== 'spot' || status !== 'yours') return;
    const sol = parseUci(puzzle.moves[1]);
    if (sq === sol.from) {
      sound.good();
      setMsg({ text: '🎯 Yes! That piece strikes. Watch the idea…', tone: 'good' });
      finish(!failed);
      playSolutionFrom(1, fen);
    } else {
      sound.bad();
      setFailed(true);
      setWrongSq(sq);
      setMsg({ text: 'Not that one. Look for checks, captures and threats!', tone: 'bad' });
      later(() => setWrongSq(null), 900);
    }
  }

  function giveUp() {
    if (!puzzle) return;
    setFailed(true);
    setMsg({ text: 'Here is the solution.', tone: 'info' });
    finish(false);
    playSolutionFrom(idx, fen);
  }

  const solution = puzzle && status === 'yours' ? parseUci(puzzle.moves[idx]) : null;
  const highlights: BoardHighlight[] = [];
  if (wrongSq) highlights.push({ square: wrongSq, color: 'rgba(229,57,53,0.55)' });
  if (solution && hint >= 1) highlights.push({ square: solution.from, color: 'rgba(33,150,243,0.5)' });
  const arrows: BoardArrow[] = [...solutionArrows];
  if (solution && hint >= 2) arrows.push({ from: solution.from, to: solution.to, color: '#1e88e5' });

  const youAre = puzzle ? (userColor(puzzle) === 'w' ? 'White' : 'Black') : '';
  const themes = THEMES.filter((t) => !kid || t.kid);

  // Real-game puzzles are busy boards: kids use the checkmate ladder until they reach the top.
  if (kid && ladderLevel < MAX_LEVEL) return <Navigate to="/mate" replace />;

  return (
    <div className="page puzzles">
      <TopBar
        title={mode === 'spot' ? '🎯 Spot it early' : mode === 'review' ? '🔁 Review' : '🧩 Puzzles'}
        back="/home"
        right={
          mode === 'rated' ? (
            <span className="pill">
              {Math.round(overall.rating)}
              {delta !== null && (
                <span className={delta >= 0 ? 'delta-up' : 'delta-down'}>
                  {' '}
                  {delta >= 0 ? '+' : ''}
                  {delta}
                </span>
              )}
            </span>
          ) : null
        }
      />
      <div className="mode-tabs">
        {(
          [
            ['rated', kid ? 'Puzzles' : 'Rated'],
            ['spot', 'Spot it'],
            ['review', `Review${dueReviews.length ? ` (${dueReviews.length})` : ''}`],
          ] as [Mode, string][]
        ).map(([m, label]) => (
          <button
            key={m}
            className={`mode-tab ${m === mode ? 'active' : ''}`}
            onClick={() => setParams({ mode: m, theme }, { replace: true })}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="split">
        <div className="board-col">
          {fen ? (
            <Board
              fen={fen}
              orientation={puzzle && userColor(puzzle) === 'b' ? 'black' : 'white'}
              movable={status === 'yours' && mode !== 'spot' && puzzle ? userColor(puzzle) : false}
              onMove={onMove}
              onSquareClick={mode === 'spot' ? onSquareClick : undefined}
              lastMove={lastMove}
              highlights={highlights}
              arrows={arrows}
              theme={kid ? 'kid' : 'adult'}
            />
          ) : (
            <div className="board-placeholder card">Loading…</div>
          )}
        </div>
        <div className="panel-col">
          {mode !== 'review' && (
            <div className="theme-chips">
              {themes.map((t) => (
                <button
                  key={t.id}
                  className={`chip ${t.id === theme ? 'on' : ''}`}
                  onClick={() => {
                    setTheme(t.id);
                    setParams({ mode, theme: t.id }, { replace: true });
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}
          <section className="card">
            {status === 'loading' && <p>Finding a puzzle…</p>}
            {status === 'error' && <p>Couldn’t load puzzles. Check your connection and try again.</p>}
            {status === 'empty' && (
              <p>
                {mode === 'review'
                  ? 'Nothing to review right now. Puzzles you miss come back here after a day.'
                  : 'No puzzles found for this theme. Try another.'}
              </p>
            )}
            {puzzle && status !== 'loading' && status !== 'empty' && (
              <>
                <p className="prompt">
                  {status === 'opponent' && idx === 0
                    ? 'Watch the opponent’s move…'
                    : mode === 'spot'
                      ? `You are ${youAre}. Which piece makes the winning move? Tap it.`
                      : `You are ${youAre}. Find the best move!`}
                </p>
                {!kid && (
                  <p className="hint">
                    Puzzle rating {puzzle.rating} ·{' '}
                    {puzzle.themes
                      .map((t) => THEMES.find((x) => x.id === t)?.label)
                      .filter(Boolean)
                      .join(', ') || 'tactics'}
                  </p>
                )}
              </>
            )}
          </section>
          {msg && <div className={`flash flash-${msg.tone}`}>{msg.text}</div>}
          <div className="row">
            {status === 'yours' && mode !== 'spot' && (
              <>
                <button className="btn" onClick={() => setHint((h) => Math.min(2, h + 1))}>
                  💡 Hint
                </button>
                <button className="btn" onClick={giveUp}>
                  Show solution
                </button>
              </>
            )}
            {(status === 'done' || status === 'empty' || status === 'error') && (
              <button className="btn primary big" onClick={() => void load()}>
                Next puzzle →
              </button>
            )}
          </div>
          {mode === 'rated' && !kid && (
            <p className="hint">
              Rating changes only on the first try: a wrong move or a hint counts as a miss. Missed puzzles go to Review.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
