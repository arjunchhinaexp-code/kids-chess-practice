import { useCallback, useEffect, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { Board, type BoardArrow, type BoardHighlight } from '../../board/Board';
import { parseUci, tryMove, turnOf, type Square } from '../../engine/chessUtil';
import {
  generateMate,
  getLevel,
  LEVEL_UP_STREAK,
  MAX_LEVEL,
  newLadder,
  type LadderOutcome,
} from '../../engine/mateLadder';
import { nextPuzzle } from '../../engine/puzzles';
import { useActiveProfile, useStore } from '../../data/store';
import { TopBar } from '../../ui/TopBar';
import { sound } from '../../ui/sound';
import { speak } from '../../ui/speak';

interface Current {
  fen: string;
  mates: string[];
  level: number;
  lastMove: [Square, Square] | null;
}

const STICKERS = ['🦄', '🐉', '🚀', '🏆', '🦖', '🌈', '🍩', '⚡', '🐳', '🎸', '🦉', '🍕', '🦋', '🐢', '🎈'];

export function MateLadder() {
  const profile = useActiveProfile()!;
  const ladder = useStore((s) => s.mateLadder?.[profile.id]) ?? newLadder();
  const recordLadder = useStore((s) => s.recordLadder);
  const addSticker = useStore((s) => s.addSticker);
  const markPlayed = useStore((s) => s.markPuzzlePlayed);
  const recent = useStore((s) => s.recentPuzzles[profile.id]);

  const [cur, setCur] = useState<Current | null>(null);
  const [fen, setFen] = useState('');
  const [lastMove, setLastMove] = useState<[Square, Square] | null>(null);
  const [solved, setSolved] = useState(false);
  const [wrong, setWrong] = useState(0);
  const wrongMoves = useRef<string[]>([]);
  const shownAt = useRef(Date.now());
  const [wrongSq, setWrongSq] = useState<Square | null>(null);
  const [msg, setMsg] = useState<{ text: string; good: boolean } | null>(null);
  const [card, setCard] = useState<{ kind: 'up' | 'down'; level: number; sticker?: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const busy = useRef(false);

  const load = useCallback(
    async (level: number) => {
      setLoading(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setSolved(false);
      setWrong(0);
      wrongMoves.current = [];
      shownAt.current = Date.now();
      setMsg(null);
      setWrongSq(null);
      const lv = getLevel(level);
      try {
        if (!lv.lichess) {
          const p = generateMate(lv.level, Math.floor(Math.random() * 2 ** 31));
          setCur({ fen: p.fen, mates: p.mates, level: lv.level, lastMove: null });
          setFen(p.fen);
          setLastMove(null);
          speak('Checkmate in one move!');
        } else {
          // Real puzzle: show the opponent's move first, then it's your turn.
          const pz = await nextPuzzle(level === 9 ? 600 : 700, 'mateIn1', new Set(recent ?? []), lv.lichess.maxPieces);
          if (!pz) throw new Error('no puzzle');
          markPlayed(pz.id);
          const first = parseUci(pz.moves[0]);
          const after = tryMove(pz.fen, first)!;
          const mates = new Chess(after.fen)
            .moves({ verbose: true })
            .filter((m) => m.san.endsWith('#'))
            .map((m) => m.from + m.to + (m.promotion ?? ''));
          setFen(pz.fen);
          setLastMove(null);
          busy.current = true;
          setTimeout(() => {
            setFen(after.fen);
            setLastMove([first.from, first.to]);
            sound.move();
            busy.current = false;
            setCur({ fen: after.fen, mates, level: lv.level, lastMove: [first.from, first.to] });
            speak('Checkmate in one move!');
          }, 800);
        }
      } catch {
        setMsg({ text: 'Could not load a puzzle. Check your internet and try again.', good: false });
      } finally {
        setLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [recent],
  );

  useEffect(() => {
    void load(ladder.level);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const lv = getLevel(ladder.level);
  const side = fen ? turnOf(fen) : 'w';

  /** Returns true when the level changed (a card is shown instead of auto-advancing). */
  function finish(): boolean {
    const outcome: LadderOutcome = wrong > 0 ? 'miss' : 'clean';
    const { state, change } = recordLadder(outcome, {
      fen: cur?.fen,
      wrong: [...wrongMoves.current],
      answer: cur?.mates[0],
      ms: Date.now() - shownAt.current,
    });
    if (change === 'up') {
      let sticker: string | undefined;
      if (state.level > ladder.best) {
        sticker = STICKERS[(state.level * 3) % STICKERS.length];
        addSticker(sticker);
      }
      sound.win();
      speak(`Level up! Level ${state.level}: ${getLevel(state.level).name}!`);
      setCard({ kind: 'up', level: state.level, sticker });
    } else if (change === 'down') {
      setCard({ kind: 'down', level: state.level });
      speak('Let’s practise a bit more on this level.');
    }
    return change !== null;
  }

  function onMove(from: Square, to: Square) {
    if (!cur || solved || busy.current) return;
    const r = tryMove(fen, { from, to, promotion: 'q' });
    if (!r) return;
    if (new Chess(r.fen).isCheckmate()) {
      setFen(r.fen);
      setLastMove([from, to]);
      setSolved(true);
      sound.good();
      const text = wrong === 0 ? '🎉 Checkmate! Perfect!' : '🎉 Checkmate!';
      setMsg({ text, good: true });
      speak('Checkmate! Well done!');
      const changed = finish();
      if (!changed) setTimeout(() => void load(useStore.getState().mateLadder[profile.id]?.level ?? 1), 1600);
      return;
    }
    // Show the wrong move for a moment, then take it back.
    busy.current = true;
    const old = fen;
    setFen(r.fen);
    setWrongSq(to);
    setWrong((w) => w + 1);
    wrongMoves.current.push(`${from}${to}`);
    sound.bad();
    const t = r.move.san.endsWith('+')
      ? 'That’s check, but the king can still escape. Try again!'
      : 'Not checkmate. Try again!';
    setMsg({ text: t, good: false });
    speak(t);
    setTimeout(() => {
      setFen(old);
      setWrongSq(null);
      busy.current = false;
    }, 900);
  }

  const highlights: BoardHighlight[] = [];
  const arrows: BoardArrow[] = [];
  if (wrongSq) highlights.push({ square: wrongSq, color: 'rgba(229,57,53,0.55)' });

  return (
    <div className="page ladder">
      <TopBar title="🪜 Checkmate ladder" back="/home" right={<span className="pill">Level {lv.level}</span>} />

      {card && (
        <div className="overlay" onClick={() => setCard(null)}>
          <div className="card intro-card celebrate">
            {card.kind === 'up' ? (
              <>
                <div className="big-emoji">⭐</div>
                <h2>Level up!</h2>
                <p className="intro-text">
                  Level {card.level}: {getLevel(card.level).emoji} {getLevel(card.level).name}
                </p>
                <p>{getLevel(card.level).idea}</p>
                {card.sticker && (
                  <p className="sticker-won">
                    New sticker: <span>{card.sticker}</span>
                  </p>
                )}
              </>
            ) : (
              <>
                <div className="big-emoji">💪</div>
                <h2>Let’s practise a bit more</h2>
                <p className="intro-text">Back to level {card.level}: {getLevel(card.level).name}</p>
              </>
            )}
            <button
              className="btn primary big"
              onClick={() => {
                setCard(null);
                void load(card.level);
              }}
            >
              Keep going →
            </button>
          </div>
        </div>
      )}

      <div className="split">
        <div className="board-col">
          {fen ? (
            <Board
              fen={fen}
              orientation={side === 'b' ? 'black' : 'white'}
              movable={!solved && cur && !busy.current ? side : false}
              onMove={onMove}
              highlights={highlights}
              arrows={arrows}
              lastMove={lastMove}
              theme="kid"
            />
          ) : (
            <div className="board-placeholder card">Loading…</div>
          )}
        </div>
        <div className="panel-col">
          <div className="card prompt-card">
            <p className="level-name">
              {lv.emoji} Level {lv.level}: {lv.name}
            </p>
            <div className="streak-dots" aria-label={`${ladder.streak} of ${LEVEL_UP_STREAK} to the next level`}>
              {Array.from({ length: LEVEL_UP_STREAK }, (_, i) => (
                <span key={i} className={i < ladder.streak ? 'on' : ''} />
              ))}
              <small>{lv.level < MAX_LEVEL ? 'to next level' : 'top level!'}</small>
            </div>
            <p className="prompt">
              {loading ? 'Getting a puzzle…' : `You are ${side === 'w' ? 'White' : 'Black'}. Checkmate in one move!`}
            </p>
          </div>
          {msg && <div className={`flash ${msg.good ? 'flash-good' : 'flash-bad'}`}>{msg.text}</div>}
        </div>
      </div>
    </div>
  );
}
