import type { OpeningSource } from '../../engine/openingTree';

export const kia: OpeningSource = {
  id: 'kia',
  name: 'King’s Indian Attack',
  side: 'w',
  emoji: '🏹',
  summary:
    'One plan against everything: knight to f3, pawn to g3, bishop to g2, castle, then d3 and e4. Later, push e5 and attack the king!',
  ideas: [
    'Build your fortress: knight f3, pawn g3, bishop g2, castle.',
    'The bishop on g2 is your long-range cannon: it looks all the way to the other corner.',
    'Pawns to d3 and e4 hold the middle.',
    'Later: knight to d2, rook to e1, push e5 and attack Black’s king.',
  ],
  lines: [
    {
      id: 'main-d5',
      name: 'The set-up against …d5',
      kind: 'main',
      summary: 'The classic King’s Indian Attack build-up, move by move.',
      result: 'Your fortress is ready: king safe, bishop on the long diagonal, pawns in the middle.',
      pgn: `1. Nf3 {Knight out first, toward the middle.}
        d5 2. g3 {Make a home for the bishop on g2.}
        Nf6 3. Bg2 {The bishop moves in. It looks along the long diagonal.}
        e6 4. O-O {Castle! Your king hides behind the bishop and pawns.}
        Be7 5. d3 {A small pawn step that gets ready for e4.}
        O-O 6. Nbd2 {The other knight comes out to help push e4.}
        c5 7. e4 {Now take the middle with the e-pawn.}
        Nc6 8. Re1 {Rook behind the e-pawn. Everything is ready!}`,
    },
    {
      id: 'attack-e5',
      name: 'The attack: push e5!',
      kind: 'main',
      summary: 'After the set-up, push e5 and bring pieces toward Black’s king.',
      result: 'Your pieces are heading for Black’s king. This is the King’s Indian Attack plan!',
      pgn: `1. Nf3 d5 2. g3 Nf6 3. Bg2 e6 4. O-O Be7 5. d3 O-O 6. Nbd2 c5 7. e4 Nc6 8. Re1
        b5 {Black attacks on the other side of the board.}
        9. e5! {Push! The pawn kicks the knight away from Black's king.}
        Nd7 10. Nf1 {The knight goes on a trip: f1, then h2 or e3, toward Black's king.}
        a5 11. h4 {The h-pawn joins the attack too.}`,
    },
    {
      id: 'vs-e5',
      name: 'If Black plays 1…e5',
      kind: 'alt',
      summary: 'Start with e4, then d3, knight f3, g3, bishop g2 and castle.',
      result: 'Same fortress, same plan.',
      pgn: `1. e4 {Pawn to the middle.}
        e5 2. Nf3 {Knight out, attacking the e5 pawn.}
        Nc6 3. d3 {Protect your e-pawn.}
        Nf6 4. g3 {Home for the bishop.}
        d5 5. Nbd2 {Protect e4 again with the other knight.}
        Bc5 6. Bg2 {Bishop into its home.}
        O-O 7. O-O {Castle. Fortress ready!}`,
    },
    {
      id: 'vs-french',
      name: 'If Black plays 1…e6',
      kind: 'alt',
      summary: 'Against the French set-up, play d3 and knight d2 to keep e4 strong.',
      result: 'Fortress ready, and later e5 is a great attacking move here.',
      pgn: `1. e4 e6 2. d3 {Keep the e-pawn protected.}
        d5 3. Nd2 {The knight protects e4 too.}
        Nf6 4. Ngf3 {Other knight out.}
        c5 5. g3 Nc6 6. Bg2 Be7 7. O-O O-O 8. Re1 {Rook behind the e-pawn, ready for e5.}`,
    },
    {
      id: 'vs-sicilian',
      name: 'If Black plays 1…c5',
      kind: 'alt',
      summary: 'Against the Sicilian, the same calm build-up works great.',
      result: 'Fortress ready. Your plan: e5 and attack!',
      pgn: `1. e4 c5 2. Nf3 e6 3. d3 Nc6 4. g3 d5 5. Nbd2 {Protect e4.}
        Nf6 6. Bg2 Be7 7. O-O O-O 8. Re1`,
    },
    {
      id: 'vs-caro',
      name: 'If Black plays 1…c6',
      kind: 'alt',
      summary: 'Against the Caro-Kann, d3 and knight d2 again.',
      result: 'Fortress ready. Same plan as always!',
      pgn: `1. e4 c6 2. d3 d5 3. Nd2 e5 4. Ngf3 Bd6 5. g3 Nf6 6. Bg2 O-O 7. O-O`,
    },
    {
      id: 'vs-kid',
      name: 'If Black copies you (…g6)',
      kind: 'alt',
      summary: 'Black builds the same fortress. Finish yours, then take the middle with e4.',
      result: 'Both sides have fortresses. You have the e4 pawn in the middle.',
      pgn: `1. Nf3 Nf6 2. g3 g6 3. Bg2 Bg7 4. O-O O-O 5. d3 d6 6. e4 {Take the middle.}`,
    },
  ],
};
