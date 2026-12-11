import type { OpeningSource } from '../../engine/openingTree';

export const italian: OpeningSource = {
  id: 'italian',
  name: 'Italian Game',
  side: 'w',
  emoji: '🍕',
  summary: 'White aims the bishop at f7, the weakest square next to Black’s king, and builds a strong centre.',
  ideas: [
    'Pawn to e4, knight to f3, bishop to c4: three quick developing moves.',
    'The bishop on c4 stares at f7, only protected by Black’s king.',
    'Play c3 then d4 to build a big pawn centre.',
    'Castle early, then bring the rook to e1.',
  ],
  lines: [
    {
      id: 'giuoco-main',
      name: 'Giuoco Piano: the big centre',
      kind: 'main',
      summary: 'White plays c3 and d4 to grab the whole centre.',
      result: 'White has nice development and pressure in the centre.',
      pgn: `1. e4 {Grab the centre and open lines for the queen and bishop.}
        e5 {Black also claims the centre.}
        2. Nf3 {Develop the knight and attack the e5 pawn.}
        Nc6 {Black defends e5 with the knight.}
        3. Bc4 {The Italian bishop: it aims at f7.}
        Bc5 {Black copies, aiming at f2.}
        4. c3 {Get ready to push d4. It also stops ...Nd4 and ...Bb4.}
        Nf6 {Black develops and attacks e4.}
        5. d4 {Strike in the centre!}
        exd4 6. cxd4 {Now White has two big pawns in the middle.}
        Bb4+ {Check! Black's bishop gets out of the way of the pawns.}
        7. Bd2 {Block the check with a bishop.}
        Bxd2+ 8. Nbxd2 {Take back with the knight so it joins the game.}
        d5 {Black hits back at the centre.}
        9. exd5 Nxd5 10. Qb3 {The queen points at d5 and at b7.}
        Nce7 {Black protects the knight on d5.}
        11. O-O {King safe.}
        O-O 12. Rfe1 {Rook to the open e-file.}
        c6 {Black's position is solid. Normal middlegame.}`,
    },
    {
      id: 'pianissimo',
      name: 'Giuoco Pianissimo: slow and steady',
      kind: 'alt',
      summary: 'A quieter plan with d3: castle, then slowly improve.',
      result: 'A calm position where White plans d4 later.',
      pgn: `1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6
        5. d3 {The quiet version: protect e4 and keep things calm.}
        d6 6. O-O O-O 7. Re1 {Rook behind the e-pawn.}
        a6 {Black makes room for the bishop to retreat.}
        8. Bb3 {Move the bishop back before Black can kick it with ...b5 or ...Na5.}
        Ba7 9. h3 {Stop a black bishop or knight from landing on g4.}`,
    },
    {
      id: 'two-knights-main',
      name: 'Two Knights: Black’s best defence',
      kind: 'alt',
      summary: 'When Black plays ...Nf6, White can attack f7 with Ng5. Here Black defends correctly.',
      result: 'Black gave a pawn but got fast development. A fair fight.',
      pgn: `1. e4 e5 2. Nf3 Nc6 3. Bc4
        Nf6 {The Two Knights Defence: Black attacks e4 straight away.}
        4. Ng5 {Knight and bishop both attack f7!}
        d5 {Black blocks the bishop.}
        5. exd5 Na5! {The correct move: attack the bishop instead of taking back.}
        6. Bb5+ c6 7. dxc6 bxc6 8. Be2 {Bishop goes home safely.}
        h6 {Kick the knight.}
        9. Nf3 e4 10. Ne5 {The knight finds a strong square.}`,
    },
    {
      id: 'fried-liver',
      name: 'Fried Liver Attack',
      kind: 'trap',
      summary: 'If Black takes back on d5 with the knight, White sacrifices on f7 and hunts the king.',
      result: 'Black’s king is stuck in the middle of the board. White has a huge attack.',
      pgn: `1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5
        Nxd5? {Natural, but a mistake! The knight on d5 and the f7 square become targets.}
        6. Nxf7! {The sacrifice! Knight takes on f7, forking the queen and the rook.}
        Kxf7 7. Qf3+ {Check, and the queen also attacks the knight on d5.}
        Ke6 {The king has to protect the knight himself.}
        8. Nc3 {More pieces attack the pinned knight on d5. Black's king is in great danger.}`,
    },
    {
      id: 'philidor-normal',
      name: 'If Black plays ...d6 (Philidor)',
      kind: 'alt',
      summary: 'Black defends e5 with a pawn. White develops and opens the centre.',
      result: 'White has more space and easy development.',
      pgn: `1. e4 e5 2. Nf3 d6 {Philidor Defence: protect e5 with a pawn.}
        3. Bc4 Be7 4. d4 {Challenge the centre.}
        exd4 5. Nxd4 Nf6 6. Nc3 O-O 7. O-O`,
    },
    {
      id: 'legal-mate',
      name: 'Légal’s Mate trap',
      kind: 'trap',
      summary: 'Black pins the knight to the queen. White gives up the queen and mates!',
      result: 'Checkmate with two knights and a bishop!',
      pgn: `1. e4 e5 2. Nf3 d6 3. Bc4
        Bg4? {Black pins the knight to the queen, but this is risky.}
        4. Nc3 g6? {Too slow! Black doesn't see the trap.}
        5. Nxe5! {The pinned knight jumps anyway! White offers the queen.}
        Bxd1? {Greedy! Black grabs the queen.}
        6. Bxf7+ {Check! The king has only one square.}
        Ke7 7. Nd5# {Checkmate!}`,
    },
    {
      id: 'shilling-danger',
      name: 'Danger: Blackburne Shilling trap',
      kind: 'danger',
      summary: 'Black leaves e5 hanging with ...Nd4. Do NOT take it!',
      result: 'Ouch: White gets smothered-mated. Remember: don’t take on e5 here!',
      pgn: `1. e4 e5 2. Nf3 Nc6 3. Bc4
        Nd4 {A sneaky bait move. The e5 pawn looks free…}
        4. Nxe5? {The mistake! The pawn was poisoned.}
        Qg5! {The queen attacks the knight AND the g2 pawn.}
        5. Nxf7? {Greedy again.}
        Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3# {Smothered mate! White's own pieces trap the king.}`,
    },
    {
      id: 'shilling-safe',
      name: 'Safe answer to ...Nd4',
      kind: 'alt',
      summary: 'Just trade knights and kick with c3. White is better.',
      result: 'White is happy: quick development and a strong centre.',
      pgn: `1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4
        4. Nxd4 {Trade knights. Simple and good.}
        exd4 5. c3 {Attack the pawn and build the centre.}`,
    },
  ],
};
