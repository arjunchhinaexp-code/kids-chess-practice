import type { OpeningSource } from '../../engine/openingTree';

export const qgd: OpeningSource = {
  id: 'qgd',
  name: 'Queen’s Gambit Declined',
  side: 'b',
  emoji: '👑',
  summary: 'Black’s classic answer to 1.d4 2.c4: keep the pawn on d5 with …e6 and develop calmly.',
  ideas: [
    'Hold the d5 pawn with …e6 instead of taking on c4.',
    'Develop: …Nf6, …Be7, castle.',
    'Free your game later with …c5 or …dxc4 and …c5.',
    'Watch out for the Elephant trap: sometimes the d5 pawn is protected by a trick!',
  ],
  lines: [
    {
      id: 'main',
      name: 'Main line: …Be7 and castle',
      kind: 'main',
      summary: 'The classical set-up: knights out, bishop to e7, castle, then …h6 and …b6.',
      result: 'Black is safe and plans …Bb7 and …c5.',
      pgn: `1. d4 d5 2. c4 {The Queen's Gambit: White offers a pawn to pull Black's d-pawn away.}
        e6 {Decline! Protect d5 with a pawn.}
        3. Nc3 Nf6 4. Bg5 {Pin the knight to the queen.}
        Be7 {Unpin: now the queen is safe.}
        5. e3 O-O 6. Nf3 h6 {Ask the bishop: trade or retreat?}
        7. Bh4 b6 {Prepare ...Bb7: the light-squared bishop finds a home.}`,
    },
    {
      id: 'exchange',
      name: 'Exchange Variation',
      kind: 'alt',
      summary: 'White trades on d5. Black plays …c6, …Be7, …Nbd7 and castles.',
      result: 'A solid structure. Black’s pieces are safe.',
      pgn: `1. d4 d5 2. c4 e6 3. Nc3 Nf6
        4. cxd5 exd5 {Take back with the e-pawn: it opens a path for your light-squared bishop.}
        5. Bg5 c6 {Support d5 and make a home for the queen on c7 or b6 later.}
        6. e3 Be7 7. Bd3 Nbd7 8. Qc2 O-O`,
    },
    {
      id: 'vs-nf3-bf4',
      name: 'Against 3.Nf3 and Bf4',
      kind: 'alt',
      summary: 'White develops the bishop to f4 instead of g5. Black strikes with …c5.',
      result: 'Black gets active play in the centre.',
      pgn: `1. d4 d5 2. c4 e6 3. Nf3 Nf6 4. Nc3 Be7 5. Bf4 O-O 6. e3
        c5 {Strike at White's centre.}`,
    },
    {
      id: 'elephant-trap',
      name: 'The Elephant Trap',
      kind: 'trap',
      summary: 'White thinks the d5 pawn is free because your knight is pinned. It isn’t!',
      result: 'Black wins a whole piece!',
      pgn: `1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5
        Nbd7 {Set the trap. The knight on f6 looks pinned to the queen…}
        5. cxd5 exd5
        6. Nxd5? {White grabs the pawn, thinking the f6 knight cannot move.}
        Nxd5! {It CAN move! You give up your queen…}
        7. Bxd8 Bb4+ {…but now check!}
        8. Qd2 Bxd2+ 9. Kxd2 Kxd8 {Black got the queen back and is a whole piece ahead.}`,
    },
    {
      id: 'qga-danger',
      name: 'Danger: grabbing c4 and holding it',
      kind: 'danger',
      summary: 'If you take on c4, do NOT try to keep the pawn with …b5.',
      result: 'White wins the rook on a8. Don’t hold on to the extra pawn!',
      pgn: `1. d4 d5 2. c4 dxc4 {Taking the pawn is OK…}
        3. e3 b5? {…but trying to keep it is a mistake.}
        4. a4 c6 5. axb5 cxb5
        6. Qf3! {The queen attacks the rook on a8, and the knight on b8 is in the way.}`,
    },
    {
      id: 'qga-safe',
      name: 'If you take on c4: give it back',
      kind: 'alt',
      summary: 'Develop instead of holding the pawn. White takes it back and you play …e6 and …c5.',
      result: 'A healthy position for Black.',
      pgn: `1. d4 d5 2. c4 dxc4 3. e3
        Nf6 {Just develop.}
        4. Bxc4 e6 5. Nf3 c5`,
    },
  ],
};
