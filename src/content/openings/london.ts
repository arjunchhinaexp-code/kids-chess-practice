import type { OpeningSource } from '../../engine/openingTree';

export const london: OpeningSource = {
  id: 'london',
  name: 'London System',
  side: 'w',
  emoji: '💂',
  summary: 'A solid set-up for White that you can play against almost anything: d4, Bf4, e3, Nf3, c3, Bd3. Every line here is checked with the Stockfish engine.',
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
    {
      id: 'qb6-nc3',
      name: 'Against …Qb6: the sharp 4.Nc3!',
      kind: 'alt',
      summary: 'Instead of defending b2, develop with Nc3. Grabbing on b2 is now dangerous for Black.',
      result: 'Black played it safe with …e6. White has easy development and the Nb5 jump.',
      pgn: `1. d4 d5 2. Bf4 c5 3. e3 Qb6
        4. Nc3 {Don't defend b2: develop! If Black takes on b2, the d5 pawn falls with a big attack.}
        e6 {The safe answer.}
        5. Nb5 {The knight eyes c7 and d6.}
        Na6 6. Nf3 Nf6 7. Be2`,
    },
    {
      id: 'trap-qxb2',
      name: 'Trap: Black grabs b2',
      kind: 'trap',
      summary: 'After 4.Nc3, if Black takes the b2 pawn, Nxd5! rips open the centre.',
      result: 'Black’s king is stuck in the middle and White’s pieces swarm in (engine: about +3.8).',
      pgn: `1. d4 d5 2. Bf4 c5 3. e3 Qb6 4. Nc3
        Qxb2? {Greedy! The queen is far away from the king now.}
        5. Nxd5! {With Black's queen far away on b2, the knight grabs d5 and eyes c7 (check and fork ideas).}
        cxd4 6. Bb5+ {Check! Black can't castle.}
        Nd7 7. Nf3 {Bring more pieces. Threats like Bc7 and Rb1 are coming.}
        Kd8 8. Bc7+ {The king gets hunted.}`,
    },
    {
      id: 'trap-c4',
      name: 'Trap: …c4 drops d5',
      kind: 'trap',
      summary: 'After 4.Nc3, the push …c4? leaves the d5 pawn without a friend.',
      result: 'White simply won a central pawn.',
      pgn: `1. d4 d5 2. Bf4 c5 3. e3 Qb6 4. Nc3
        c4? {Looks active, but now nothing protects d5.}
        5. Nxd5! {Free pawn.}
        Qa5+ 6. Nc3 {The knight goes back. White is a clean pawn up.}`,
    },
    {
      id: 'cxd4-qb3',
      name: 'When Black takes on d4: hit b7 with Qb3',
      kind: 'alt',
      summary: 'After …cxd4 exd4, the bishop on f5 leaves b7 weak. Qb3 pins Black down.',
      result: 'A comfortable position: Bb5 adds pressure on the c6 knight.',
      pgn: `1. d4 d5 2. Bf4 Nf6 3. e3 c5 4. c3 Nc6 5. Nd2
        cxd4 6. exd4 {Take back toward the centre; the e-file opens.}
        Bf5 7. Qb3 {Attack b7. Black's bishop left it alone.}
        Qc8 8. Ngf3 e6 9. Bb5 {Pin the knight and keep the pressure.}`,
    },
    {
      id: 'attack-ne5',
      name: 'Attacking plan: Ne5 and f4',
      kind: 'alt',
      summary: 'When Black castles, plant a knight on e5 and support it with f4 (a “Stonewall” attack).',
      result: 'Ideas next: Qf3, g4 and a pawn storm on the king side.',
      pgn: `1. d4 d5 2. Bf4 Nf6 3. e3 e6 4. Nd2 c5 5. c3 Nc6 6. Ngf3 Bd6 7. Bg3 O-O 8. Bd3
        b6 9. Ne5 {A monster knight in the centre.}
        Bb7 10. f4 {Support the knight and get ready to attack.}`,
    },
    {
      id: 'vs-dutch',
      name: 'Against the Dutch (…f5)',
      kind: 'alt',
      summary: 'The same calm set-up works against …f5. Keep the bishop with h3.',
      result: 'Solid and easy to play. Later, c4 or Ne5.',
      pgn: `1. d4 f5 {The Dutch Defence.}
        2. Bf4 Nf6 3. e3 e6 4. Nf3 Be7
        5. h3 {Give the bishop the h2 square.}
        O-O 6. Bd3 {The bishop looks at Black's king side.}`,
    },
    {
      id: 'vs-b6',
      name: 'Against …b6 (Queen’s Indian style)',
      kind: 'alt',
      summary: 'Black fianchettoes on the queen side. Keep the triangle and develop.',
      result: 'A normal London: castle next and decide between Ne5 and e4.',
      pgn: `1. d4 Nf6 2. Bf4 e6 3. e3 b6 4. Nf3 Bb7
        5. h3 {A home for the bishop on h2.}
        c5 6. c3 Be7 7. Nbd2 O-O 8. Bd3`,
    },
  ],
};
