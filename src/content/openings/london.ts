import type { OpeningSource } from '../../engine/openingTree';

export const london: OpeningSource = {
  id: 'london',
  name: 'London System',
  side: 'w',
  emoji: '💂',
  summary: 'A solid set-up for White that you can play against almost anything: d4, Bf4, e3, Nf3, c3, Bd3.',
  ideas: [
    'Pawn to d4, then bishop to f4 BEFORE playing e3 (so the bishop is not locked in).',
    'Build a triangle of pawns: c3, d4, e3.',
    'Knights go to f3 and d2. The bishop goes to d3, pointing at Black’s king.',
    'If Black attacks the bishop with ...Nh5 or ...Bd6, step back to g3.',
  ],
  lines: [
    {
      id: 'main-c5',
      name: 'Main set-up vs …d5 and …c5',
      kind: 'main',
      summary: 'The standard London: triangle of pawns, bishop to d3, castle.',
      result: 'White has a rock-solid position and an easy plan.',
      pgn: `1. d4 {Take the centre with the queen's pawn.}
        d5 2. Bf4 {The London bishop comes out first, before e3 locks it in.}
        Nf6 3. e3 {Open a path for the other bishop.}
        e6 4. Nf3 c5 {Black attacks the d4 pawn.}
        5. c3 {Support d4 with another pawn: the pawn triangle.}
        Nc6 6. Nbd2 {Knight to d2 supports e4 later and keeps c3 for the pawn.}
        Bd6 {Black offers to trade bishops.}
        7. Bg3 {Step back and keep the bishop.}
        O-O 8. Bd3 {Bishop aims at h7, near Black's king.}`,
    },
    {
      id: 'vs-kid',
      name: 'Against …g6 (King’s Indian set-up)',
      kind: 'alt',
      summary: 'Black fianchettoes the bishop. White keeps the same calm set-up.',
      result: 'Solid position. White plans c4 or e4 later.',
      pgn: `1. d4 Nf6 2. Bf4 g6 {Black prepares to put the bishop on g7.}
        3. e3 Bg7 4. Nf3 O-O
        5. Be2 {Against ...g6, the bishop is safer on e2.}
        d6 6. h3 {Give the f4 bishop a retreat square on h2.}
        Nbd7 7. O-O`,
    },
    {
      id: 'vs-qb6',
      name: 'Against early …Qb6 (attacking b2)',
      kind: 'alt',
      summary: 'Black’s queen attacks the b2 pawn. Answer with your own queen to b3.',
      result: 'Black’s pressure on b2 is gone.',
      pgn: `1. d4 d5 2. Bf4 c5 3. e3 Nc6 4. c3
        Qb6 {The queen hits b2, which the bishop on f4 no longer defends.}
        5. Qb3 {Offer a queen trade and protect b2.}
        c4 {Black kicks the queen.}
        6. Qc2 {The queen stays safe and keeps defending.}`,
    },
    {
      id: 'mirror-bf5',
      name: 'Against the mirror …Bf5',
      kind: 'alt',
      summary: 'Black copies with the bishop. Offer a trade on d3.',
      result: 'An equal but comfortable position.',
      pgn: `1. d4 d5 2. Bf4 Bf5 {Black copies your idea.}
        3. e3 e6 4. Nf3 Nf6
        5. Bd3 {Offer to trade the light-squared bishops.}
        Bxd3 6. Qxd3 c5 7. c3 Nc6 8. Nbd2`,
    },
    {
      id: 'nh5-chase',
      name: 'Bishop chased by …Nh5',
      kind: 'alt',
      summary: 'Black’s knight jumps to h5 to trade off your bishop. Use e5 then g3.',
      result: 'You recapture with the h-pawn, so your rook on h1 gets an open file.',
      pgn: `1. d4 Nf6 2. Bf4 d5 3. e3 e6 4. Nf3
        Nh5 {The knight attacks your London bishop.}
        5. Be5 {Step aside to a strong square.}
        f6 {Black kicks the bishop again, but weakens his king.}
        6. Bg3 Nxg3 7. hxg3 {Take back with the h-pawn. The h-file opens for your rook.}`,
    },
  ],
};
