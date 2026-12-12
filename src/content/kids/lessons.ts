import type { Square } from '../../engine/chessUtil';
import { COURSE_LESSONS, quickBlunderCheck } from '../course/chapters';

export type LessonTask =
  | {
      /** Free movement: capture every black piece (they don't move). */
      kind: 'eat';
      fen: string;
      prompt: string;
      par: number;
    }
  | {
      /** Free movement: get the piece to the star. */
      kind: 'reach';
      fen: string;
      prompt: string;
      target: Square;
      par: number;
    }
  | {
      /** A real chess position. */
      kind: 'play';
      fen: string;
      prompt: string;
      /** Any checkmating move is correct. */
      mate?: boolean;
      /** Any legal move is correct. */
      anyMove?: boolean;
      /** UCI moves: yours, reply, yours… (first one may list alternatives with "|"). */
      line?: string[];
      /** Opponent's move (uci) played first, before it's your turn (real-game puzzles). */
      intro?: string;
      explain: string;
    }
  | {
      kind: 'choice';
      fen: string;
      prompt: string;
      options: string[];
      answer: number;
      explain: string;
    }
  | {
      /** "Safe or blunder?": judge the move on the arrow; if it's a blunder, play the refutation. */
      kind: 'judge';
      fen: string;
      prompt: string;
      candidate: string;
      verdict: 'blunder' | 'safe';
      refutation: string[];
      explain: string;
    }
  | {
      kind: 'tap';
      fen: string;
      prompt: string;
      answers: Square[];
      explain: string;
    };

export interface Lesson {
  id: string;
  emoji: string;
  title: string;
  intro: string;
  tasks: LessonTask[];
  /** Grown-up course: the coaching card shown before the positions. */
  card?: CourseCard;
}

export interface CourseCard {
  what: string;
  spot: string[];
  setUp: string[];
  inYourOpenings: string;
}

const F = (placement: string) => `${placement} w - - 0 1`;

export const LESSONS: Lesson[] = [
  {
    id: 'piece-power',
    emoji: '🍽️',
    title: 'Hungry pieces',
    intro: 'Each piece moves in its own way. Help it eat all the black pawns in as few moves as you can!',
    tasks: [
      {
        kind: 'eat',
        fen: F('8/8/p4p2/8/8/8/5p2/R7'),
        prompt: 'The rook moves in straight lines. Eat all the pawns!',
        par: 3,
      },
      {
        kind: 'eat',
        fen: F('8/4p3/8/6p1/8/4p3/8/2B5'),
        prompt: 'The bishop moves on diagonals. Eat all the pawns!',
        par: 3,
      },
      {
        kind: 'reach',
        fen: F('8/8/8/8/8/8/8/1N6'),
        prompt: 'The knight jumps in an L shape. Get the knight to the star!',
        target: 'e5',
        par: 3,
      },
      {
        kind: 'eat',
        fen: F('8/8/8/4p3/2p5/5p2/8/6N1'),
        prompt: 'Knight time! Hop, hop, hop and eat all the pawns.',
        par: 3,
      },
      {
        kind: 'eat',
        fen: F('8/3p4/8/8/p6p/8/8/3Q4'),
        prompt: 'The queen moves like a rook AND a bishop. Eat them all!',
        par: 3,
      },
    ],
  },
  {
    id: 'free-pieces',
    emoji: '🎁',
    title: 'Free pieces',
    intro: 'If an enemy piece is not protected, you can take it for free! Look for pieces nobody is guarding.',
    tasks: [
      {
        kind: 'play',
        fen: '7k/8/8/3q4/8/2N5/8/6K1 w - - 0 1',
        prompt: 'Black’s queen is not protected. Take it with your knight!',
        line: ['c3d5'],
        explain: 'Yum! The queen is the strongest piece and you got it for free.',
      },
      {
        kind: 'play',
        fen: '7k/b7/8/8/8/8/8/R6K w - - 0 1',
        prompt: 'Can your rook find something free to take?',
        line: ['a1a7'],
        explain: 'The rook zoomed up the file and took the bishop.',
      },
      {
        kind: 'play',
        fen: '4k3/5p2/n7/8/2B5/8/8/4K3 w - - 0 1',
        prompt: 'Your bishop can take two things. Only ONE is free. Take the free one!',
        line: ['c4a6'],
        explain: 'Right! The pawn on f7 is guarded by the king, but the knight was all alone.',
      },
      {
        kind: 'play',
        fen: 'k7/8/8/3n1r2/4P3/8/8/K7 w - - 0 1',
        prompt: 'Your pawn can take two pieces. Take the one that is worth MORE!',
        line: ['e4f5'],
        explain: 'A rook (5 points) is worth more than a knight (3 points). Great choice!',
      },
      {
        kind: 'play',
        fen: '4k3/3r4/8/7r/8/8/8/3Q2K1 w - - 0 1',
        prompt: 'Careful! One rook is protected. Take the FREE rook with your queen.',
        line: ['d1h5'],
        explain: 'If you took the rook on d7, the king would take your queen. The h5 rook was free!',
      },
    ],
  },
  {
    id: 'escape-check',
    emoji: '🏃',
    title: 'Get out of check',
    intro: 'Check means the king is being attacked. There are 3 ways out: MOVE the king, BLOCK the attack, or CAPTURE the attacker.',
    tasks: [
      {
        kind: 'tap',
        fen: '4r2k/8/8/8/8/8/8/4K3 w - - 0 1',
        prompt: 'Your king is in check! Tap the piece that is attacking it.',
        answers: ['e8'],
        explain: 'Yes! The rook attacks all the way down the file.',
      },
      {
        kind: 'play',
        fen: '4r2k/8/8/8/8/8/8/4K3 w - - 0 1',
        prompt: 'MOVE your king out of check.',
        anyMove: true,
        explain: 'Safe! The king stepped off the rook’s line.',
      },
      {
        kind: 'play',
        fen: 'q5k1/8/8/8/8/8/7R/K7 w - - 0 1',
        prompt: 'BLOCK the check! Put your rook in the way.',
        line: ['h2a2'],
        explain: 'The rook is a shield. Now the queen can’t reach your king.',
      },
      {
        kind: 'play',
        fen: '7k/8/8/8/8/3n4/8/4KB2 w - - 0 1',
        prompt: 'CAPTURE the knight that is giving check, using your bishop.',
        line: ['f1d3'],
        explain: 'Gone! No more check, and you won a knight.',
      },
      {
        kind: 'play',
        fen: '7k/8/8/8/8/8/7q/6K1 w - - 0 1',
        prompt: 'Get out of check AND win the queen!',
        line: ['g1h2'],
        explain: 'The queen was not protected, so your king could take it!',
      },
    ],
  },
  {
    id: 'check-or-mate',
    emoji: '🤔',
    title: 'Check or checkmate?',
    intro: 'Checkmate means the king is in check and has NO way out. Look at every escape square!',
    tasks: [
      {
        kind: 'choice',
        fen: 'R5k1/5ppp/8/8/8/8/8/6K1 b - - 0 1',
        prompt: 'Black’s king is attacked. Check or checkmate?',
        options: ['Check (it can escape)', 'Checkmate!'],
        answer: 1,
        explain: 'Checkmate! The king’s own pawns block it in.',
      },
      {
        kind: 'choice',
        fen: 'R5k1/5pp1/8/8/8/8/8/6K1 b - - 0 1',
        prompt: 'What about now?',
        options: ['Check (it can escape)', 'Checkmate!'],
        answer: 0,
        explain: 'Just check: the king can escape to h7.',
      },
      {
        kind: 'choice',
        fen: '7k/6Q1/6K1/8/8/8/8/8 b - - 0 1',
        prompt: 'Check or checkmate?',
        options: ['Check (it can escape)', 'Checkmate!'],
        answer: 1,
        explain: 'Checkmate! The king can’t take the queen because the white king protects it.',
      },
      {
        kind: 'choice',
        fen: '7k/6Q1/8/8/8/8/8/6K1 b - - 0 1',
        prompt: 'Check or checkmate?',
        options: ['Check (it can escape)', 'Checkmate!'],
        answer: 0,
        explain: 'Just check! Nobody protects the queen, so the black king can take it.',
      },
      {
        kind: 'choice',
        fen: 'r1bqkb1r/pppp1Qpp/2n2n2/4p3/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 0 4',
        prompt: 'This happens a lot in real games! Check or checkmate?',
        options: ['Check (it can escape)', 'Checkmate!'],
        answer: 1,
        explain: 'Checkmate! This is called Scholar’s Mate. The bishop protects the queen.',
      },
    ],
  },
  {
    id: 'queen-mate',
    emoji: '👑',
    title: 'Mate with the queen',
    intro: 'The queen and king work as a team. Find the move that gives checkmate!',
    tasks: [
      {
        kind: 'play',
        fen: '7k/8/6K1/8/8/8/8/1Q6 w - - 0 1',
        prompt: 'Checkmate in one move!',
        mate: true,
        explain: 'The queen covers the whole top row, and your king covers the rest.',
      },
      {
        kind: 'play',
        fen: 'k7/8/1K6/8/8/8/7Q/8 w - - 0 1',
        prompt: 'Checkmate in one move!',
        mate: true,
        explain: 'Queen on the back row, king guards the escape squares. Checkmate!',
      },
      {
        kind: 'play',
        fen: '7k/8/6K1/8/8/8/8/4Q3 w - - 0 1',
        prompt: 'Checkmate in one move!',
        mate: true,
        explain: 'Teamwork! Checkmate.',
      },
      {
        kind: 'play',
        fen: '6k1/8/6K1/8/8/8/8/Q7 w - - 0 1',
        prompt: 'Checkmate in one move! (There are two ways.)',
        mate: true,
        explain: 'Checkmate! Did you know Qg7 also works? That one is called the “kiss of death”.',
      },
      {
        kind: 'play',
        fen: '4k3/8/4K3/8/8/8/8/7Q w - - 0 1',
        prompt: 'Checkmate in one move!',
        mate: true,
        explain: 'Your king stands right in front of theirs, and the queen finishes it.',
      },
    ],
  },
  {
    id: 'rook-mate',
    emoji: '🪜',
    title: 'Ladder mate with rooks',
    intro: 'Two rooks can climb like a ladder: one rook blocks a row, the other gives checkmate on the next row.',
    tasks: [
      {
        kind: 'play',
        fen: '7k/R7/8/8/8/8/8/1R4K1 w - - 0 1',
        prompt: 'One rook already blocks the 7th row. Checkmate!',
        mate: true,
        explain: 'The ladder mate! One rook on each row.',
      },
      {
        kind: 'play',
        fen: 'k7/7R/8/8/8/8/8/K5R1 w - - 0 1',
        prompt: 'Checkmate in one move!',
        mate: true,
        explain: 'Climb the ladder: checkmate.',
      },
      {
        kind: 'play',
        fen: '4k3/R7/8/8/8/8/8/1R4K1 w - - 0 1',
        prompt: 'Checkmate in one move!',
        mate: true,
        explain: 'Even in the middle of the board, the ladder works!',
      },
      {
        kind: 'play',
        fen: 'k7/8/1K6/8/8/8/8/7R w - - 0 1',
        prompt: 'Only one rook this time, but your king helps. Checkmate!',
        mate: true,
        explain: 'Rook and king teamwork. Checkmate!',
      },
      {
        kind: 'play',
        fen: '6k1/8/6K1/8/8/8/8/R7 w - - 0 1',
        prompt: 'Checkmate in one move!',
        mate: true,
        explain: 'Checkmate on the back row!',
      },
    ],
  },
  {
    id: 'back-rank',
    emoji: '🧱',
    title: 'Back-rank mate',
    intro: 'When a king hides behind its own pawns, a rook or queen on the back row can checkmate it!',
    tasks: [
      {
        kind: 'play',
        fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1',
        prompt: 'The black king is stuck behind its pawns. Checkmate!',
        mate: true,
        explain: 'Back-rank mate! The pawns are like a wall.',
      },
      {
        kind: 'play',
        fen: '6k1/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1',
        prompt: 'Checkmate with the queen!',
        mate: true,
        explain: 'The queen can do back-rank mates too.',
      },
      {
        kind: 'play',
        fen: '2r3k1/5ppp/8/8/8/8/5PPP/2R1R1K1 w - - 0 1',
        prompt: 'Black has a rook guarding the back row. Can you still checkmate?',
        mate: true,
        explain: 'Take the guard! Now nobody can block. Checkmate.',
      },
      {
        kind: 'play',
        fen: 'r5k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1',
        prompt: 'Now YOU are Black. Checkmate White!',
        mate: true,
        explain: 'It works for Black too. That’s why it’s good to give your king a little window (like h3 or h6).',
      },
      {
        kind: 'play',
        fen: '6k1/5ppp/8/8/8/8/1Q3PPP/1R4K1 w - - 0 1',
        prompt: 'Checkmate in one move!',
        mate: true,
        explain: 'Back-rank mate again! Watch out for this in your own games.',
      },
    ],
  },
  {
    id: 'forks',
    emoji: '🍴',
    title: 'Forks: attack two at once',
    intro: 'A fork is when one piece attacks TWO enemy pieces at the same time. They can only save one!',
    tasks: [
      {
        kind: 'play',
        fen: 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1',
        prompt: 'Find a knight jump that attacks the king AND the rook!',
        line: ['b5c7', 'e8e7', 'c7a8'],
        explain: 'Check! The king has to move, then you eat the rook. That’s a fork!',
      },
      {
        kind: 'play',
        fen: '4q1k1/5p1p/8/8/4N3/8/8/6K1 w - - 0 1',
        prompt: 'Fork the king and the queen with your knight!',
        line: ['e4f6', 'g8h8', 'f6e8'],
        explain: 'The royal fork! You won the queen.',
      },
      {
        kind: 'play',
        fen: '2r3r1/8/k7/3N4/8/8/8/K7 w - - 0 1',
        prompt: 'Black has two rooks. Can your knight attack both?',
        line: ['d5e7', 'g8h8', 'e7c8'],
        explain: 'The knight attacked both rooks. Black saved one, you got the other.',
      },
      {
        kind: 'play',
        fen: '6k1/6pp/8/r7/8/8/8/3Q2K1 w - - 0 1',
        prompt: 'The queen can fork too! Check the king and attack the rook at the same time.',
        line: ['d1d5', 'g8h8', 'd5a5'],
        explain: 'Check plus attack: a queen fork wins the rook.',
      },
      {
        kind: 'play',
        fen: '3q3k/6pp/8/6N1/8/8/8/6K1 w - - 0 1',
        prompt: 'Knight fork! Attack the king and the queen.',
        line: ['g5f7', 'h8g8', 'f7d8'],
        explain: 'Super fork! Forks are one of the best tricks in chess.',
      },
    ],
  },
  {
    id: 'opening-rules',
    emoji: '🏹',
    title: 'My opening: King’s Indian Attack',
    intro: 'This is YOUR opening! Build a fortress: pawn to e4, pawn to d3, knight to f3, pawn to g3, bishop to g2, then castle.',
    tasks: [
      {
        kind: 'play',
        fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        prompt: 'Step 1: push your e-pawn two squares to the middle.',
        line: ['e2e4'],
        explain: 'Great start! The pawn grabs the middle.',
      },
      {
        kind: 'play',
        fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
        prompt: 'Step 2: push your d-pawn just ONE square. It protects the e-pawn.',
        line: ['d2d3'],
        explain: 'Now your e-pawn has a friend behind it.',
      },
      {
        kind: 'play',
        fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/3P4/PPP2PPP/RNBQKBNR w KQkq - 1 3',
        prompt: 'Step 3: jump your knight to f3.',
        line: ['g1f3'],
        explain: 'Knight out, toward the middle!',
      },
      {
        kind: 'play',
        fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p3/4P3/3P1N2/PPP2PPP/RNBQKB1R w KQkq - 3 4',
        prompt: 'Step 4: push the g-pawn ONE square. This makes a home for your bishop.',
        line: ['g2g3'],
        explain: 'The bishop’s home is ready.',
      },
      {
        kind: 'play',
        fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/4P3/3P1NP1/PPP2P1P/RNBQKB1R w KQkq - 1 5',
        prompt: 'Step 5: move your bishop into its home on g2.',
        line: ['f1g2'],
        explain: 'The bishop on g2 is like a cannon. It looks across the whole board!',
      },
      {
        kind: 'play',
        fen: 'r1bqk2r/ppp2ppp/2np1n2/2b1p3/4P3/3P1NP1/PPP2PBP/RNBQK2R w KQkq - 0 6',
        prompt: 'Step 6: CASTLE! Move your king two squares toward the rook.',
        line: ['e1g1'],
        explain: 'Fortress complete! Your king is safe behind the bishop and pawns.',
      },
      {
        kind: 'choice',
        fen: 'r1bq1rk1/ppp2ppp/2np1n2/2b1p3/4P3/3P1NP1/PPP2PBP/RNBQ1RK1 w - - 2 7',
        prompt: 'Where does the King’s Indian Attack bishop live?',
        options: ['On g2, next to the king', 'Far away on c4'],
        answer: 0,
        explain: 'Yes! On g2 it protects your king AND looks across the board.',
      },
    ],
  },
];

export const getLesson = (id: string): Lesson | undefined =>
  id === 'mg-quick-check'
    ? quickBlunderCheck()
    : LESSONS.find((l) => l.id === id) ?? COURSE_LESSONS.find((l) => l.id === id);
