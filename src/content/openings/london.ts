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
      chapter: '1. Main set-up (…d5, …e6, …c5)',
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
      chapter: '5. King’s Indian & Grünfeld set-ups (…g6)',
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
      chapter: '2. Early …Qb6 (hitting b2)',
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
      chapter: '3. Mirror …Bf5',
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
      chapter: '4. Bishop hunts (…Nh5, …Bd6)',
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
      chapter: '2. Early …Qb6 (hitting b2)',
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
      chapter: '2. Early …Qb6 (hitting b2)',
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
      chapter: '2. Early …Qb6 (hitting b2)',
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
      chapter: '1. Main set-up (…d5, …e6, …c5)',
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
      chapter: '1. Main set-up (…d5, …e6, …c5)',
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
      chapter: '7. Dutch (…f5) and …b6',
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
      chapter: '7. Dutch (…f5) and …b6',
      name: 'Against …b6 (Queen’s Indian style)',
      kind: 'alt',
      summary: 'Black fianchettoes on the queen side. Keep the triangle and develop.',
      result: 'A normal London: castle next and decide between Ne5 and e4.',
      pgn: `1. d4 Nf6 2. Bf4 e6 3. e3 b6 4. Nf3 Bb7
        5. h3 {A home for the bishop on h2.}
        c5 6. c3 Be7 7. Nbd2 O-O 8. Bd3`,
    },
    {
      id: 'bd6-keep-bishop',
      chapter: '4. Bishop hunts (…Nh5, …Bd6)',
      name: 'Against …Bd6: keep your bishop with Bg3, then Ne5',
      kind: 'alt',
      summary: 'Black offers to swap dark bishops with …Bd6. Step back to g3; if they trade on g3, recapture with the h-pawn and use the h-file.',
      result: 'A good London: the e5 knight is strong and Black has no easy plan.',
      pgn: `1. d4 d5 2. Bf4 Nf6 3. e3 e6 4. Nd2 {Nd2 first keeps Nf3 flexible and stops …Ne4 ideas.}
        Bd6 5. Bg3 {Don't trade: your bishop is better than Black's.}
        O-O 6. Bd3 c5 7. c3 Nc6 8. Ngf3 Qe7 {Black prepares …e5.}
        9. Ne5 {Jump in before …e5 is possible. If …Bxe5, then dxe5 grabs space.}`,
    },
    {
      id: 'nh5-bg5',
      chapter: '4. Bishop hunts (…Nh5, …Bd6)',
      name: 'Against …Nh5 with the knight on d2: Bg5!',
      kind: 'alt',
      summary: 'When …Nh5 attacks the bishop and e5 isn’t available, Bg5 hits the queen and keeps the bishop.',
      result: 'Your bishop survives and the h5 knight is offside.',
      pgn: `1. d4 d5 2. Bf4 Nf6 3. e3 c5 4. c3 Nc6 5. Nd2 e6 6. Ngf3
        Nh5 {Going after the London bishop.}
        7. Bg5 {Attack the queen. If …f6, Bh4 and the knight on h5 looks silly.}`,
    },
    {
      id: 'kid-e5-break',
      chapter: '5. King’s Indian & Grünfeld set-ups (…g6)',
      name: 'King’s Indian: meeting the …e5 break',
      kind: 'alt',
      summary: 'Against …d6 and …e5, keep the bishop safe on h2 and grab space with c4.',
      result: 'White has more space; the bishop on h2 presses on e5.',
      pgn: `1. d4 Nf6 2. Bf4 g6 3. e3 Bg7 4. Nf3 d6
        5. h3 {Prepares a retreat to h2 so …Nh5 or …e5 doesn't hurt.}
        O-O 6. Be2 Nbd7 7. O-O e5 {Black's main break.}
        8. Bh2 {The bishop keeps pressure on e5 from a safe square.}
        Qe7 9. c4 {Take space on the queen side.}`,
    },
    {
      id: 'grunfeld-setup',
      chapter: '5. King’s Indian & Grünfeld set-ups (…g6)',
      name: 'Grünfeld set-up (…g6 and …d5)',
      kind: 'alt',
      summary: 'Black puts a pawn on d5 too. Keep the triangle (c3–d4–e3) and develop normally.',
      result: 'Equal and solid. Watch for …Nh5 hitting the bishop: have h3 or Bg5 ready.',
      pgn: `1. d4 Nf6 2. Bf4 g6 3. e3 Bg7 4. Nf3 O-O 5. Be2 d5 6. O-O c5 7. c3 Nc6
        8. Nbd2 {Standard. Next: Ne5 or dxc5 and b4.}`,
    },
    {
      id: 'benoni-d5',
      chapter: '6. Early …c5 (Benoni style)',
      name: 'Against 2…c5: push d5!',
      kind: 'alt',
      summary: 'After 1…Nf6 2.Bf4 c5, d5 grabs space. If …Qb6, Nc3 offers the b2 pawn for fast development.',
      result: 'A sharp but healthy position: White is fully developed if Black takes on b2.',
      pgn: `1. d4 Nf6 2. Bf4 c5 3. d5 {Grab space.}
        Qb6 4. Nc3 {Develop. b2 is a gambit pawn here.}
        Qxb2 5. Bd2 {The bishop guards c3. Next Rb1 kicks the queen and you lead in development.}`,
    },
    {
      id: 'c5-e3-qb6',
      chapter: '6. Early …c5 (Benoni style)',
      name: 'Against 2…c5 with 3.e3: the same Nc3 idea',
      kind: 'alt',
      summary: 'If you play the calm 3.e3 and Black goes …Qb6, Nc3 again. Taking on b2 is equal, but Black must be precise.',
      result: 'Balanced: Black has to find …Nd5. Club players often go wrong here.',
      pgn: `1. d4 Nf6 2. Bf4 c5 3. e3 Qb6 4. Nc3 Qxb2 5. Nb5 {Threatening Nc7+ and Rb1.}`,
    },
    {
      id: 'chigorin',
      chapter: '8. …Nc6 (Chigorin style)',
      name: 'Against …Nc6 and …Bf5',
      kind: 'alt',
      summary: 'Black blocks the c-pawn with …Nc6. Play c4 to hit d5 and develop.',
      result: 'Comfortable for White: more space on the queen side.',
      pgn: `1. d4 d5 2. Bf4 Nc6 3. e3 Bf5
        4. c4 {With the knight on c6, c4 is the best way to challenge d5.}
        e6 5. Nc3 Nf6 6. Nf3`,
    },
  ],
};
