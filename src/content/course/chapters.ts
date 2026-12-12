import data from './positions.json';
import type { Lesson, LessonTask } from '../kids/lessons';

/**
 * The grown-ups' Middlegame course: a coaching card per chapter, then graded
 * real-game positions (Lichess puzzle DB, CC0; mostly from London / Caro-Kann games),
 * built by scripts/build-course.mts.
 */
interface Pos {
  id: string;
  fen: string;
  moves: string[];
  rating: number;
  themes: string[];
  mine: boolean;
}
interface Judge {
  id: string;
  fen: string;
  candidate: string;
  verdict: 'blunder' | 'safe';
  refutation: string[];
  loss: number;
  rating: number;
  themes: string[];
}
const positions = data.chapters as Record<string, Pos[]>;
export const JUDGE = data.judge as Judge[];

export interface CourseChapter {
  id: string;
  emoji: string;
  title: string;
  what: string;
  spot: string[];
  setUp: string[];
  inYourOpenings: string;
  /** Said after a correct solve. */
  praise: string;
}

export const COURSE: CourseChapter[] = [
  {
    id: 'blunder-check',
    emoji: '🛑',
    title: 'The blunder check',
    what: 'Most games at club level are decided by one big oversight. A 10-second check before every move catches most of them.',
    spot: [
      'Before YOUR move: after it, which of my pieces are undefended or attacked?',
      'What checks, captures and threats does my opponent have after my move?',
      'Did my move stop defending something (a piece, the back rank, a key square)?',
      'After THEIR move: what did it attack, and what did it stop guarding?',
    ],
    setUp: [
      'Make the check a habit on every move, not only "sharp" ones.',
      'If you find a great move, look for a better one, and check it twice.',
      'Quiet positions are where blunders hide: the opponent still has threats.',
    ],
    inYourOpenings:
      'London: watch b2 when your bishop leaves c1 (…Qb6), and the e5 knight when it is defended only once. Caro-Kann: watch b7 and f7, and checks on the a4–e8 diagonal (Bb5+, Qa4+).',
    praise: 'Good check!',
  },
  {
    id: 'loose',
    emoji: '🎯',
    title: 'Loose pieces drop off',
    what: 'An undefended piece is a target. Most tactics start by attacking a loose piece, often two at once.',
    spot: [
      'Scan every enemy piece: is it defended? Count attackers vs defenders.',
      'Pieces that have just moved are often left loose.',
      'Pieces deep in your half (an advanced knight or bishop) are often loose.',
    ],
    setUp: [
      'Keep your own pieces protected; it takes away your opponent’s tactics.',
      'Look for moves that attack a loose piece WITH tempo (check or threat).',
    ],
    inYourOpenings:
      'The London bishop on f4 and a black bishop on f5/g4 are often loose. In the Caro-Kann, White’s queen sorties (Qb3, Qa4) leave pieces loose.',
    praise: 'Grabbed it!',
  },
  {
    id: 'forks',
    emoji: '🍴',
    title: 'Forks',
    what: 'One piece attacks two targets. Knights, queens and pawns are the best forkers.',
    spot: [
      'Look for two loose pieces, or king + piece, a knight-jump apart.',
      'Queen forks: check the king and hit a loose piece on the same move.',
      'Pawn forks: two pieces side by side on the rank in front of your pawn.',
    ],
    setUp: [
      'Lure pieces onto forkable squares with a capture or a sacrifice first.',
      'Knights love outposts like e5/d5/c7: plant one and look for jumps.',
    ],
    inYourOpenings:
      'London: Ne5 + Nxf7/Nxd7 ideas and Nb5–c7 forks. Caro-Kann: …Qb6/…Qa5+ queen forks and knight jumps to d3/c2.',
    praise: 'Fork!',
  },
  {
    id: 'pins',
    emoji: '📌',
    title: 'Pins',
    what: 'A piece can’t move (absolute pin, to the king) or shouldn’t move (relative pin, to a bigger piece).',
    spot: [
      'Pieces on the same line as their king or queen are candidates for a pin.',
      'A pinned piece is a bad defender: count it as missing.',
      'Pile up: attack the pinned piece again, especially with a pawn.',
    ],
    setUp: [
      'Line up your bishop or rook with the enemy king/queen before it happens.',
      'Avoid putting your own king and queen on the same line or diagonal.',
    ],
    inYourOpenings:
      'London: Bb5 pins against …Nc6, and the c7/b8 diagonal for your bishop. Caro-Kann: …Bg4 pins on f3, …Bb4 pins on c3, and the e-file when you have not castled.',
    praise: 'Pinned and won!',
  },
  {
    id: 'skewers',
    emoji: '🍢',
    title: 'Skewers and x-rays',
    what: 'A reverse pin: attack a big piece, it moves away, and you take what’s behind it.',
    spot: [
      'King or queen in FRONT of another piece on a line.',
      'Long open lines (files, diagonals) in endgames and on the back rank.',
      'X-ray: your rook or queen works through an enemy piece on the same line.',
    ],
    setUp: [
      'Give check on a long line when a piece stands behind the king.',
      'Doubling rooks gives x-ray power on a file.',
    ],
    inYourOpenings: 'Open c-files in the Caro-Kann Exchange and Panov; long diagonals after your London bishop swaps.',
    praise: 'Skewered!',
  },
  {
    id: 'discovered',
    emoji: '💥',
    title: 'Discovered attacks',
    what: 'Move one piece out of the way and the piece behind it attacks. The moving piece can attack something too: double threats.',
    spot: [
      'Your piece standing between your rook/bishop/queen and an enemy target.',
      'Discovered CHECK is the strongest: the moving piece can go anywhere, even take something.',
      'Look for the same idea against YOU: enemy pieces lined up with your king or queen.',
    ],
    setUp: [
      'Line up a bishop or rook behind your own piece, aimed at their king or queen.',
      'Battery on the b1–h7 diagonal (Bd3 + Qc2) is a classic London set-up.',
    ],
    inYourOpenings:
      'London: knight moves from e5 unmasking the d3 bishop or the queen. Caro-Kann: …Nd5 or …Ne4 jumps unmasking the c8–h3 or d-file lines.',
    praise: 'Discovered!',
  },
  {
    id: 'defender',
    emoji: '🛡️',
    title: 'Remove or overload the defender',
    what: 'If one piece holds everything together, take it, distract it, or give it two jobs.',
    spot: [
      'Ask: what is defending that key piece or square? Can I capture or chase it?',
      'Overloaded: one defender guarding two things. Attack one; the other falls.',
      'Interference: put a piece between the defender and what it guards.',
    ],
    setUp: [
      'Exchange off the defending knight (often on f6/f3) before attacking h7/h2.',
      'Create two threats against the same defender.',
    ],
    inYourOpenings:
      'London: Bxf6 or Ne5xd7 to remove the h7-defender before Bxh7+/Qh5. Caro-Kann: taking White’s f3 knight with …Bxf3 removes a key defender of d4 and h2.',
    praise: 'Defender gone!',
  },
  {
    id: 'decoys',
    emoji: '🧲',
    title: 'Decoys (attraction)',
    what: 'Force a piece, usually the king or queen, onto a bad square with a sacrifice, then strike.',
    spot: [
      'Is there a square where the enemy king or queen would be forked, pinned or mated?',
      'Can you sacrifice on that square to pull the piece there?',
    ],
    setUp: [
      'Checks that drag the king forward (e.g. Bxh7+ Kxh7) set up knight forks and queen checks.',
      'Decoying the queen onto a forkable square is a common way to win it.',
    ],
    inYourOpenings: 'London: the Greek-gift style Bxh7+ decoy. Caro-Kann: …Rxd1/…Bxf2+ sacrifices that pull the king onto knight-fork squares.',
    praise: 'Lured in!',
  },
  {
    id: 'intermezzo',
    emoji: '⏸️',
    title: 'In-between moves',
    what: 'Before the "obvious" recapture, look for a stronger move first: a check, a capture or a bigger threat.',
    spot: [
      'Whenever you are about to recapture, ask: is there a check or capture first?',
      'When your opponent “has to” take back, see if they can insert a check.',
    ],
    setUp: [
      'Start exchanges when you have a strong in-between move ready.',
      'Checks with tempo often win back material with interest.',
    ],
    inYourOpenings: 'Common after central exchanges on d4/d5 in both openings: a check on b5/a4/b4 before taking back.',
    praise: 'Zwischenzug!',
  },
  {
    id: 'trapped',
    emoji: '🪤',
    title: 'Trapping pieces',
    what: 'A piece with no safe squares can be won with pawn moves or a simple attack.',
    spot: [
      'Count the escape squares of their advanced pieces, especially a bishop or queen that grabbed a pawn.',
      'Edge pieces (bishops on h4/g3/a5, knights on a/h-files) get trapped easily.',
    ],
    setUp: [
      'Take away squares first with quiet pawn moves (a3, h3, g4), then attack.',
      'A queen that grabs b2/b7 can often be trapped with Rb1 / Nc3–a4 ideas.',
    ],
    inYourOpenings:
      'London: the …Qxb2 grab and Black’s bishop on g4/h5 after h3–g4. Caro-Kann: White’s Qxb7 grabs, and your Bf5/g6 bishop after h4–h5 (keep a retreat!).',
    praise: 'Trapped!',
  },
  {
    id: 'kingattack',
    emoji: '⚔️',
    title: 'Attacking the castled king',
    what: 'Bring more attackers than they have defenders, open lines toward the king, then strike.',
    spot: [
      'Count attackers vs defenders around the king (h7, g7, f7 squares).',
      'Look for the Greek gift: Bd3 + Nf3 + queen able to reach h5, and no black knight on f6.',
      'Sacrifices on h6/g6/f7 to rip open the king shelter.',
    ],
    setUp: [
      'London: Bd3, Qc2 (or Qf3), Ne5 and f4, then g4–g5 or Rf3–h3 rook lift.',
      'Opposite-side castling: race with pawns (h4–h5, g4–g5) to open files.',
      'Remove the f6 knight (Bxf6, Ne4xf6+) before going for h7.',
    ],
    inYourOpenings:
      'London: this is your main attacking plan. Caro-Kann: watch for exactly these ideas against your king, and know when …Nf6 and …h6 hold them off.',
    praise: 'Attack!',
  },
  {
    id: 'mates',
    emoji: '👑',
    title: 'Mating patterns',
    what: 'Knowing the classic mates lets you see them several moves ahead.',
    spot: [
      'Back rank: king behind its own pawns, no luft (h3/h6).',
      'Smothered: king surrounded by its own pieces; knight check, often after a queen sacrifice.',
      'Anastasia / Arabian / Boden / Opera: a rook, knight or bishops working with the king’s own pieces as a cage.',
    ],
    setUp: [
      'Take away escape squares first, then check.',
      'Sacrifice the queen if it forces the mating pattern.',
    ],
    inYourOpenings: 'Back-rank tricks after the c-file opens (both openings) and smothered-mate ideas on d6/f7.',
    praise: 'Checkmate pattern!',
  },
];

const describeThemes = (themes: string[]) => {
  const NICE: Record<string, string> = {
    fork: 'fork', pin: 'pin', skewer: 'skewer', xRayAttack: 'x-ray', discoveredAttack: 'discovered attack',
    discoveredCheck: 'discovered check', doubleCheck: 'double check', capturingDefender: 'remove the defender',
    deflection: 'deflection', interference: 'interference', attraction: 'decoy', intermezzo: 'in-between move',
    trappedPiece: 'trapped piece', kingsideAttack: 'king attack', hangingPiece: 'loose piece', sacrifice: 'sacrifice',
    backRankMate: 'back-rank mate', smotheredMate: 'smothered mate', anastasiaMate: 'Anastasia mate',
    arabianMate: 'Arabian mate', bodenMate: 'Boden mate', operaMate: 'Opera mate', hookMate: 'hook mate',
    pillsburysMate: 'Pillsbury mate', dovetailMate: 'dovetail mate',
  };
  return themes.map((t) => NICE[t]).filter(Boolean).slice(0, 3).join(', ');
};

function judgeTask(j: Judge): LessonTask {
  return {
    kind: 'judge',
    fen: j.fen,
    candidate: j.candidate,
    verdict: j.verdict,
    refutation: j.refutation,
    prompt: 'You’re thinking about the move on the arrow. Is it safe, or a blunder?',
    explain:
      j.verdict === 'safe'
        ? 'It’s safe: in fact it is the engine’s top move here.'
        : `A blunder: it loses about ${(Math.min(j.loss, 1000) / 100).toFixed(1)} pawns to a ${describeThemes(j.themes) || 'tactic'}.`,
  };
}

function puzzleTask(p: Pos, ch: CourseChapter): LessonTask {
  return {
    kind: 'play',
    fen: p.fen,
    intro: p.moves[0],
    line: p.moves.slice(1),
    prompt: `Your move (${p.mine ? 'from a London / Caro-Kann game, ' : ''}rating ${p.rating}).`,
    explain: `${ch.praise} ${describeThemes(p.themes) ? `Themes: ${describeThemes(p.themes)}.` : ''}`.trim(),
  };
}

/** Lessons for the grown-up Middlegame course (same shape as the kids' lessons). */
export const COURSE_LESSONS: Lesson[] = COURSE.map((ch) => ({
  id: `mg-${ch.id}`,
  emoji: ch.emoji,
  title: ch.title,
  intro: ch.what,
  card: ch,
  tasks:
    ch.id === 'blunder-check'
      ? JUDGE.slice(0, 12).map(judgeTask)
      : (positions[ch.id] ?? []).map((p) => puzzleTask(p, ch)),
}));

/** A fresh set of "Safe or blunder?" checks (random each time). */
export function quickBlunderCheck(n = 6): Lesson {
  const pool = [...JUDGE].sort(() => Math.random() - 0.5).slice(0, n);
  return {
    id: 'mg-quick-check',
    emoji: '⚡',
    title: 'Quick blunder check',
    intro: 'Six real positions. For each move on the arrow: safe, or a blunder? If it’s a blunder, show how it gets punished.',
    tasks: pool.map(judgeTask),
  };
}
