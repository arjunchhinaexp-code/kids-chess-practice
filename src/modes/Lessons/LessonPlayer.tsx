import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Chess } from 'chess.js';
import { Board, type BoardArrow, type BoardHighlight, type BoardMark } from '../../board/Board';
import { getLesson, LESSONS, type LessonTask } from '../../content/kids/lessons';
import { parseUci, tryMove, turnOf, type Square } from '../../engine/chessUtil';
import { applyFreeMove, countColor, freeDests } from '../../engine/freeMoves';
import { useActiveProfile, useStore, type AttemptInfo } from '../../data/store';

type TaskLog = AttemptInfo;
import { TopBar } from '../../ui/TopBar';
import { speak } from '../../ui/speak';
import { sound } from '../../ui/sound';

const STICKERS = ['🦄', '🐉', '🚀', '🏆', '🦖', '🌈', '🍩', '⚡', '🐳', '🎸', '🦉', '🍕', '🦋', '🐢', '🎈'];

/** The expected answer from the task's starting position (for the parent review page). */
function answerOf(task: LessonTask): string | undefined {
  if (task.kind !== 'play') return undefined;
  if (task.line) return task.line[0].split('|')[0];
  if (task.mate) {
    const m = new Chess(task.fen).moves({ verbose: true }).find((x) => x.san.endsWith('#'));
    return m ? `${m.from}${m.to}` : undefined;
  }
  return undefined;
}

export function starsFor(mistakes: number) {
  return mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
}

export function LessonPlayer() {
  const { lessonId = '' } = useParams();
  const lesson = getLesson(lessonId);
  const nav = useNavigate();
  const profile = useActiveProfile()!;
  const recordLesson = useStore((s) => s.recordLesson);
  const logAttempt = useStore((s) => s.logAttempt);
  const addSticker = useStore((s) => s.addSticker);
  const prevStars = useStore((s) => s.lessons[profile.id]?.[lessonId]?.stars ?? 0);

  const [index, setIndex] = useState(-1); // -1 = intro
  const [mistakes, setMistakes] = useState(0);
  const [finished, setFinished] = useState<{ stars: number; sticker?: string } | null>(null);

  useEffect(() => {
    setIndex(-1);
    setMistakes(0);
    setFinished(null);
  }, [lessonId]);

  if (!lesson) return <div className="page">Lesson not found.</div>;

  function next(taskMistakes: number, info: TaskLog) {
    logAttempt('lesson', `${lesson!.id}#${index + 1}`, taskMistakes === 0, info);
    const total = mistakes + taskMistakes;
    setMistakes(total);
    if (index + 1 < lesson!.tasks.length) setIndex(index + 1);
    else {
      const stars = starsFor(total);
      let sticker: string | undefined;
      if (stars === 3 && prevStars < 3) {
        sticker = STICKERS[Math.floor(Math.random() * STICKERS.length)];
        addSticker(sticker);
      }
      recordLesson(lesson!.id, stars);
      sound.win();
      speak(stars === 3 ? 'Amazing! Three stars!' : 'Well done! Lesson complete!');
      setFinished({ stars, sticker });
    }
  }

  const nextLesson = LESSONS[LESSONS.findIndex((l) => l.id === lesson.id) + 1];

  return (
    <div className="page lesson">
      <TopBar
        title={`${lesson.emoji} ${lesson.title}`}
        back="/lessons"
        right={index >= 0 && !finished ? <span className="pill">{index + 1} / {lesson.tasks.length}</span> : null}
      />
      {index === -1 && (
        <div className="card intro-card">
          <div className="big-emoji">{lesson.emoji}</div>
          <p className="intro-text">{lesson.intro}</p>
          <div className="row center">
            <button className="btn" onClick={() => speak(lesson.intro)}>
              🔊 Listen
            </button>
            <button
              className="btn primary big"
              onClick={() => {
                setIndex(0);
              }}
            >
              Let’s go! →
            </button>
          </div>
        </div>
      )}
      {index >= 0 && !finished && (
        <TaskView key={`${lesson.id}-${index}`} task={lesson.tasks[index]} onDone={next} />
      )}
      {finished && (
        <div className="card intro-card celebrate">
          <div className="big-stars">
            {[1, 2, 3].map((n) => (
              <span key={n} className={n <= finished.stars ? 'on' : ''}>
                ★
              </span>
            ))}
          </div>
          <h2>{finished.stars === 3 ? 'Perfect!' : 'Lesson complete!'}</h2>
          {finished.sticker && (
            <p className="sticker-won">
              New sticker: <span>{finished.sticker}</span>
            </p>
          )}
          <div className="row center">
            <button
              className="btn"
              onClick={() => {
                setMistakes(0);
                setFinished(null);
                setIndex(0);
              }}
            >
              ↺ Play again
            </button>
            {nextLesson && finished.stars >= 2 && (
              <button className="btn primary big" onClick={() => nav(`/lessons/${nextLesson.id}`)}>
                Next lesson →
              </button>
            )}
            <button className="btn" onClick={() => nav('/lessons')}>
              All lessons
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function TaskView({ task, onDone }: { task: LessonTask; onDone: (mistakes: number, info: TaskLog) => void }) {
  const profile = useActiveProfile()!;
  const [fen, setFen] = useState(task.fen);
  const [mistakes, setMistakes] = useState(0);
  const wrongMoves = useRef<string[]>([]);
  const shownAt = useRef(Date.now());
  const [hint, setHint] = useState(0);
  const [moves, setMoves] = useState(0);
  const [step, setStep] = useState(0); // index into task.line
  const [solved, setSolved] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; good: boolean } | null>(null);
  const [lastMove, setLastMove] = useState<[Square, Square] | null>(null);
  const [wrongSq, setWrongSq] = useState<Square | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    speak(task.prompt);
  }, [task]);

  const side = turnOf(task.fen);
  const orientation = side === 'b' ? 'black' : 'white';

  // For "play" tasks: what is the solution move right now (for hints)?
  const solution = useMemo((): { from: Square; to: Square } | null => {
    if (task.kind === 'play') {
      if (task.mate) {
        const m = new Chess(fen).moves({ verbose: true }).find((x) => x.san.endsWith('#'));
        return m ? { from: m.from as Square, to: m.to as Square } : null;
      }
      if (task.line) {
        const u = task.line[step]?.split('|')[0];
        return u ? parseUci(u) : null;
      }
    }
    return null;
  }, [task, fen, step]);

  function wrong(text: string) {
    sound.bad();
    setMistakes((m) => m + 1);
    setHint((h) => Math.min(2, h + 1));
    setFeedback({ text, good: false });
    speak(text);
  }

  function success(text: string) {
    setSolved(true);
    setFeedback({ text, good: true });
    sound.good();
    speak(text);
  }

  function onMove(from: Square, to: Square) {
    if (solved || busy.current) return;
    if (task.kind === 'eat' || task.kind === 'reach') {
      const nf = applyFreeMove(fen, from, to);
      setFen(nf);
      setLastMove([from, to]);
      const n = moves + 1;
      setMoves(n);
      sound.move();
      const done =
        task.kind === 'eat'
          ? countColor(nf, 'b') === 0
          : nf.split(' ')[0] !== fen.split(' ')[0] && to === task.target;
      if (done) {
        const extra = Math.max(0, n - task.par);
        setMistakes((m) => m + Math.min(extra, 2));
        success(extra === 0 ? `Yes! Only ${n} moves. Perfect!` : `You did it in ${n} moves! (It can be done in ${task.par}.)`);
      }
      return;
    }
    if (task.kind !== 'play') return;
    const r = tryMove(fen, { from, to, promotion: 'q' });
    if (!r) return;
    if (task.anyMove) {
      setFen(r.fen);
      setLastMove([from, to]);
      success(task.explain);
      return;
    }
    if (task.mate) {
      if (new Chess(r.fen).isCheckmate()) {
        setFen(r.fen);
        setLastMove([from, to]);
        success(task.explain);
      } else {
        const msg = r.move.san.endsWith('+') ? 'That’s check, but the king can still escape. Try again!' : 'Not checkmate yet. Try again!';
        wrongMoves.current.push(`${from}${to}`);
        flashWrong(r.fen, from, to, msg);
      }
      return;
    }
    const expected = (task.line?.[step] ?? '').split('|');
    if (expected.some((u) => u.slice(0, 4) === `${from}${to}`)) {
      setFen(r.fen);
      setLastMove([from, to]);
      setHint(0);
      setFeedback(null);
      const line = task.line!;
      if (step + 1 >= line.length) {
        success(task.explain);
        return;
      }
      busy.current = true;
      sound.move();
      setTimeout(() => {
        const rr = tryMove(r.fen, parseUci(line[step + 1]));
        if (rr) {
          setFen(rr.fen);
          setLastMove([rr.move.from as Square, rr.move.to as Square]);
          sound.move();
        }
        busy.current = false;
        if (step + 2 >= line.length) success(task.explain);
        else {
          setStep(step + 2);
          setFeedback({ text: 'Good! Keep going…', good: true });
        }
      }, 700);
    } else {
      wrongMoves.current.push(`${from}${to}`);
      flashWrong(r.fen, from, to, 'Hmm, not that one. Try again!');
    }
  }

  function flashWrong(newFen: string, from: Square, to: Square, msg: string) {
    // Show the wrong move briefly, then put it back.
    busy.current = true;
    const old = fen;
    setFen(newFen);
    setWrongSq(to);
    wrong(msg);
    setTimeout(() => {
      setFen(old);
      setWrongSq(null);
      busy.current = false;
    }, 900);
    void from;
  }

  const marks: BoardMark[] = [];
  if (task.kind === 'reach') marks.push({ square: task.target, kind: 'star' });
  const highlights: BoardHighlight[] = [];
  if (wrongSq) highlights.push({ square: wrongSq, color: 'rgba(229,57,53,0.55)' });
  const arrows: BoardArrow[] = [];
  if (!solved && solution && hint >= 1) highlights.push({ square: solution.from, color: 'rgba(33,150,243,0.5)' });
  if (!solved && solution && hint >= 2) arrows.push({ from: solution.from, to: solution.to, color: '#1e88e5' });

  return (
    <div className="split">
      <div className="board-col">
        <Board
          fen={fen}
          orientation={orientation}
          movable={solved || task.kind === 'choice' || task.kind === 'tap' ? false : side}
          onMove={onMove}
          dests={task.kind === 'eat' || task.kind === 'reach' ? (from) => freeDests(fen, from) : undefined}
          marks={marks}
          highlights={highlights}
          arrows={arrows}
          lastMove={lastMove}
          theme={profile.track === 'kid' ? 'kid' : 'adult'}
          onSquareClick={
            task.kind === 'tap' && !solved
              ? (sq) => {
                  if (task.answers.includes(sq)) {
                    setWrongSq(null);
                    success(task.explain);
                  } else {
                    setWrongSq(sq);
                    wrong('Not that one. Look for the piece that can reach the king!');
                  }
                }
              : undefined
          }
        />
      </div>
      <div className="panel-col">
        <div className="card prompt-card">
          <p className="prompt">{task.prompt}</p>
          <div className="row">
            <button className="btn small" onClick={() => speak(task.prompt)}>
              🔊
            </button>
            {(task.kind === 'eat' || task.kind === 'reach') && (
              <span className="pill">
                Moves: {moves} (best: {task.par})
              </span>
            )}
            {(task.kind === 'eat' || task.kind === 'reach') && moves > 0 && !solved && (
              <button
                className="btn small"
                onClick={() => {
                  setFen(task.fen);
                  setMoves(0);
                  setLastMove(null);
                }}
              >
                ↺ Restart
              </button>
            )}
            {task.kind === 'play' && !solved && solution && (
              <button className="btn small" onClick={() => setHint((h) => Math.min(2, h + 1))}>
                💡 Hint
              </button>
            )}
          </div>
        </div>
        {task.kind === 'choice' && !solved && (
          <div className="choices">
            {task.options.map((o, i) => (
              <button
                key={o}
                className="btn big choice"
                onClick={() => (i === task.answer ? success(task.explain) : wrong('Look again at every square around the king.'))}
              >
                {o}
              </button>
            ))}
          </div>
        )}
        {feedback && <div className={`flash ${feedback.good ? 'flash-good' : 'flash-bad'}`}>{feedback.text}</div>}
        {solved && (
          <button
            className="btn primary big"
            onClick={() =>
              onDone(mistakes, {
                fen: task.fen,
                wrong: [...wrongMoves.current],
                answer: answerOf(task),
                detail:
                  task.kind === 'eat' || task.kind === 'reach'
                    ? `${task.prompt} (${moves} moves, best ${task.par})`
                    : task.prompt,
                ms: Date.now() - shownAt.current,
              })
            }
          >
            Next →
          </button>
        )}
      </div>
    </div>
  );
}
