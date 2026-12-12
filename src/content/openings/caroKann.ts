import type { OpeningSource } from '../../engine/openingTree';

export const caroKann: OpeningSource = {
  id: 'caro-kann',
  name: 'Caro-Kann Defence',
  side: 'b',
  emoji: '🛡️',
  summary: 'A very solid answer to 1.e4. Black plays …c6 and …d5 and gets the light-squared bishop out before playing …e6.',
  ideas: [
    'After 1.e4 play …c6, then …d5 to fight for the centre.',
    'Get the light-squared bishop out (to f5 or g4) BEFORE playing …e6.',
    'Then play …e6, …Nd7, …Ngf6 and castle. Very safe.',
    'Careful with ...Nd7: the e7 square and your king can get stuck (smothered mate trap!).',
  ],
  lines: [
    {
      id: 'classical',
      chapter: '1. Classical (4…Bf5)',
      name: 'Classical: …Bf5',
      kind: 'main',
      summary: 'Black takes on e4 and develops the bishop to f5 straight away.',
      result: 'Black’s position is solid and all the pieces have good squares.',
      pgn: `1. e4 c6 {Prepare ...d5.}
        2. d4 d5 {Challenge the e4 pawn.}
        3. Nc3 dxe4 4. Nxe4 Bf5 {Develop the bishop with tempo: it attacks the knight.}
        5. Ng3 Bg6 {The bishop steps back but stays on the good diagonal.}
        6. h4 {White threatens h5 to trap the bishop.}
        h6 {Give the bishop the h7 square.}
        7. Nf3 Nd7 8. h5 Bh7 9. Bd3 Bxd3 {Trade bishops.}
        10. Qxd3 e6 {Now ...e6: the bishop is already outside the pawn chain.}`,
    },
    {
      id: 'karpov',
      chapter: '2. Karpov (4…Nd7)',
      name: 'Karpov: …Nd7',
      kind: 'alt',
      summary: 'Black plays …Nd7 first, then …Ngf6 to trade knights.',
      result: 'Black trades pieces and has a very solid position.',
      pgn: `1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4
        Nd7 {Prepare ...Ngf6 so that if White trades, Black takes back with a knight.}
        5. Nf3 Ngf6 6. Nxf6+ Nxf6`,
    },
    {
      id: 'smothered-danger',
      chapter: '2. Karpov (4…Nd7)',
      name: 'Danger: smothered mate on d6',
      kind: 'danger',
      summary: 'After …Nd7 and Qe2, playing …Ngf6?? loses on the spot.',
      result: 'Checkmate! The e7 pawn is pinned, so it cannot take the knight.',
      pgn: `1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Nd7
        5. Qe2 {A tricky move: the queen lines up with your king on the e-file.}
        Ngf6? {Looks normal… but it is a huge mistake.}
        6. Nd6# {Smothered mate! Your own pieces block every square, and the e7 pawn is pinned.}`,
    },
    {
      id: 'smothered-safe',
      chapter: '2. Karpov (4…Nd7)',
      name: 'Safe answer to Qe2',
      kind: 'alt',
      summary: 'Against Qe2, play …Ndf6 with the OTHER knight.',
      result: 'Safe: the d7 square is free for your king and bishop.',
      pgn: `1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Nd7 5. Qe2
        Ndf6 {The d7 knight goes to f6. Now Nd6 is not mate.}
        6. Nxf6+ Nxf6`,
    },
    {
      id: 'advance',
      chapter: '3. Advance (3.e5)',
      name: 'Advance: 3.e5',
      kind: 'alt',
      summary: 'White pushes past. Black gets the bishop out, then hits the centre with …c5.',
      result: 'Black attacks the white pawn chain from the side.',
      pgn: `1. e4 c6 2. d4 d5
        3. e5 {The Advance Variation: White grabs space.}
        Bf5 {Bishop out before ...e6!}
        4. Nf3 e6 5. Be2
        c5 {Hit the base of White's pawn chain.}
        6. Be3 cxd4 7. Nxd4 Ne7 {Heading for c6 or g6.}`,
    },
    {
      id: 'exchange',
      chapter: '4. Exchange (3.exd5)',
      name: 'Exchange: 3.exd5',
      kind: 'alt',
      summary: 'White swaps pawns. Black develops normally and gets the bishop to g4.',
      result: 'A balanced position with easy development for Black.',
      pgn: `1. e4 c6 2. d4 d5
        3. exd5 cxd5 {Take back with the c-pawn to keep a pawn in the centre.}
        4. Bd3 Nc6 5. c3 Nf6 6. Bf4
        Bg4 {Bishop out actively.}
        7. Qb3 {Attacks b7.}
        Qd7 {Protect b7.}`,
    },
    {
      id: 'panov',
      chapter: '5. Panov (4.c4)',
      name: 'Panov Attack: 4.c4',
      kind: 'alt',
      summary: 'White plays c4 for an attacking game. Black develops and takes back on d5 with the knight.',
      result: 'White has an isolated pawn on d4; Black blockades it.',
      pgn: `1. e4 c6 2. d4 d5 3. exd5 cxd5
        4. c4 {The Panov: White attacks d5 again.}
        Nf6 5. Nc3 e6 6. Nf3 Be7 7. cxd5 Nxd5`,
    },
    {
      id: 'ne6-danger',
      chapter: '2. Karpov (4…Nd7)',
      name: 'Danger: the Ne6 shot (…h6 line)',
      kind: 'danger',
      summary: 'In the Karpov with 5.Ng5, after …h6 White plays Ne6! Taking the knight is checkmate.',
      result: 'Checkmate on g6! The f7 pawn moved away, so the bishop reaches your king.',
      pgn: `1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Nd7
        5. Ng5 {A tricky knight jump, aiming at f7 and e6.}
        Ngf6 6. Bd3 h6 {Kicking the knight… but look out!}
        7. Ne6 {The knight jumps INTO your camp. It attacks your queen.}
        fxe6? {Natural, but a disaster!}
        8. Bg6# {Checkmate! The f-pawn moved, so the bishop sees your king.}`,
    },
    {
      id: 'ne6-safe',
      chapter: '2. Karpov (4…Nd7)',
      name: 'Safe answer to Ne6: …Qa5+!',
      kind: 'alt',
      summary: 'If you did play …h6, answer Ne6 with a queen check, then …Qb6. Never take the knight.',
      result: 'You survived, but White is still a little better (engine about +0.9). That’s why 6…e6 (the next line) is the main move, not 6…h6.',
      pgn: `1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Nd7 5. Ng5 Ngf6 6. Bd3 h6 7. Ne6
        Qa5+! {Check first! Never take on e6 here.}
        8. Bd2 Qb6 {Now your queen attacks d4 and is safe.}
        9. Nf3 c5 {Fight back in the centre; White's knight on e6 is a bit lost.}`,
    },
    {
      id: 'karpov-main',
      chapter: '2. Karpov (4…Nd7)',
      name: 'Karpov main line: 5.Ng5 e6',
      kind: 'alt',
      summary: 'The calm main line: …e6, …Bd6 and trade a pair of knights with …Nxe4.',
      result: 'Solid: …b6 and …Bb7 next, then castle.',
      pgn: `1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Nd7 5. Ng5 Ngf6 6. Bd3
        e6 {The safe move: e6 is covered so no Ne6 tricks.}
        7. N1f3 Bd6 8. Qe2 h6 {Now …h6 is fine: Ne6 no longer works.}
        9. Ne4 Nxe4 10. Qxe4 Nf6 11. Qe2 b6 {Bishop to b7 next.}`,
    },
    {
      id: 'classical-long',
      chapter: '1. Classical (4…Bf5)',
      name: 'Classical main line to move 12',
      kind: 'alt',
      summary: 'The famous …Bf5 main line with h4-h5. Both sides castle on opposite sides.',
      result: 'A rock-solid position. Plans: …Qc7, …O-O-O or …O-O.',
      pgn: `1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Bf5 5. Ng3 Bg6 6. h4 h6 7. Nf3 Nd7 8. h5 Bh7
        9. Bd3 Bxd3 10. Qxd3 e6 11. Bf4 Ngf6 12. O-O-O Be7 {Develop and castle short.}`,
    },
    {
      id: 'advance-h4',
      chapter: '3. Advance (3.e5)',
      name: 'Advance with 4.h4: answer …h5',
      kind: 'alt',
      summary: 'White threatens g4 to trap your bishop. Stop it with …h5.',
      result: 'Your bishop is safe. Next …e6, …c5 or …Ne7.',
      pgn: `1. e4 c6 2. d4 d5 3. e5 Bf5
        4. h4 {White wants g4 and h5 to trap the bishop.}
        h5! {Stop the pawns. g4 is now impossible to play safely.}
        5. c4 e6 6. Nc3 Ne7 {Heading for f5 or g6.}`,
    },
    {
      id: 'advance-vdw',
      chapter: '3. Advance (3.e5)',
      name: 'Advance with 4.Nc3 and g4',
      kind: 'alt',
      summary: 'A sharp attacking line. Retreat to g6, then hit back with …c5.',
      result: 'Balanced and sharp: Black attacks the centre while White pushes on the king side.',
      pgn: `1. e4 c6 2. d4 d5 3. e5 Bf5 4. Nc3 e6
        5. g4 {Chasing the bishop.}
        Bg6 6. Nge2 c5 {Strike the centre immediately.}`,
    },
    {
      id: 'two-knights',
      chapter: '6. Two Knights (2.Nc3, 3.Nf3)',
      name: 'Two Knights: 2.Nc3 and 3.Nf3',
      kind: 'alt',
      summary: 'Pin the knight with …Bg4, trade it, then play …e6 and …Nf6.',
      result: 'Black has given the bishop pair but has a very solid centre.',
      pgn: `1. e4 c6 2. Nc3 d5 3. Nf3
        Bg4 {Pin the knight.}
        4. h3 Bxf3 {Trade before the bishop gets chased.}
        5. Qxf3 e6 6. d4 Nf6 {Solid development.}`,
    },
    {
      id: 'fantasy',
      chapter: '7. Fantasy (3.f3)',
      name: 'Fantasy: 3.f3',
      kind: 'alt',
      summary: 'White supports e4 with f3. Answer with …e6 and the pin …Bb4.',
      result: 'Black develops quickly and puts pressure on e4.',
      pgn: `1. e4 c6 2. d4 d5
        3. f3 {The Fantasy Variation: a bit loosening for White's king.}
        e6 4. Nc3 Bb4 {Pin the knight and pressure e4.}`,
    },
    {
      id: 'exchange-b7',
      chapter: '4. Exchange (3.exd5)',
      name: 'Trap: White’s queen grabs b7',
      kind: 'trap',
      summary: 'In the Exchange line your queen on d7 guards b7. If White grabs it, take the queen!',
      result: 'You won White’s queen.',
      pgn: `1. e4 c6 2. d4 d5 3. exd5 cxd5 4. Bd3 Nc6 5. c3 Nf6 6. Bf4 Bg4 7. Qb3 Qd7
        8. Qxb7? {The b7 pawn looks free…}
        Qxb7 {…but your queen was guarding it!}`,
    },
    {
      id: 'advance-short',
      chapter: '3. Advance (3.e5)',
      name: 'Advance Short system: …Nd7 and …Ne7',
      kind: 'alt',
      summary: 'Against Nf3 and Be2, the quiet plan …e6, …Nd7, …Ne7 and …c5 later.',
      result: 'Solid: …c5 next. Watch out for Nh4 hitting your bishop.',
      pgn: `1. e4 c6 2. d4 d5 3. e5 Bf5 4. Nf3 e6 5. Be2
        Nd7 {Keep the option of …Ne7 and …c5.}
        6. O-O Ne7 {Heading for g6 or c6. Next …c5.}`,
    },
    {
      id: 'advance-bd3',
      chapter: '3. Advance (3.e5)',
      name: 'Advance with 4.Bd3: trade and hit d4',
      kind: 'alt',
      summary: 'White offers the bishop swap. Take it, then …Qb6 attacks d4 and b2.',
      result: 'Easy play for Black: …Ne7, …c5 and …Nbc6 next.',
      pgn: `1. e4 c6 2. d4 d5 3. e5 Bf5 4. Bd3 Bxd3 5. Qxd3 e6 6. Nf3
        Qb6 {Pressure on d4 and b2.}`,
    },
    {
      id: 'karpov-bc4',
      chapter: '2. Karpov (4…Nd7)',
      name: 'Karpov with 5.Bc4: the …Nb6 main line',
      kind: 'alt',
      summary: 'White aims at f7 with Bc4 and Ng5. Play …e6, then …Nb6 to kick the bishop and …h6 to kick the knight.',
      result: 'Black has untangled and strikes with …c5.',
      pgn: `1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Nd7
        5. Bc4 Ngf6 6. Ng5 {Eyeing f7.}
        e6 {Protect f7 and e6.}
        7. Qe2 {Now Nxf7 is a threat!}
        Nb6 {Kick the bishop; your knight also guards d5.}
        8. Bd3 h6 9. N5f3 c5 {Hit the centre.}`,
    },
    {
      id: 'exchange-nf3',
      chapter: '4. Exchange (3.exd5)',
      name: 'Exchange with Nf3 and c3: …Bg4',
      kind: 'alt',
      summary: 'Pin the knight with …Bg4, then …e6. Your pieces develop easily.',
      result: 'Equal and comfortable. The c-file will be yours.',
      pgn: `1. e4 c6 2. d4 d5 3. exd5 cxd5 4. Nf3 Nc6 5. c3
        Bg4 6. Be2 e6`,
    },
    {
      id: 'panov-nc6',
      chapter: '5. Panov (4.c4)',
      name: 'Panov …Nc6 and …Bg4: the long forcing line',
      kind: 'alt',
      summary: 'A famous forcing line where Black gives b7 but wins the d4 pawn back.',
      result: 'Equal endgame-like position. Next …Rc8 and you are fine.',
      pgn: `1. e4 c6 2. d4 d5 3. exd5 cxd5 4. c4 Nf6 5. Nc3 Nc6 6. Nf3
        Bg4 {Pressure on d4.}
        7. cxd5 Nxd5 8. Qb3 {Attacks b7 and d5.}
        Bxf3 9. gxf3 e6 10. Qxb7 Nxd4 {Counter-attack!}
        11. Bb5+ Nxb5 12. Qc6+ Ke7 13. Qxb5 {Material is level; next …Rc8.}`,
    },
    {
      id: 'two-knights-bh5',
      chapter: '6. Two Knights (2.Nc3, 3.Nf3)',
      name: 'Two Knights: 4…Bh5 (keeping the bishop)',
      kind: 'alt',
      summary: 'A sharper choice: keep the bishop with …Bh5. Expect Bb5+, g4 and Ne5.',
      result: 'Sharp but fine: …Rc8 holds everything together.',
      pgn: `1. e4 c6 2. Nc3 d5 3. Nf3 Bg4 4. h3 Bh5 5. exd5 cxd5 6. Bb5+ Nc6
        7. g4 Bg6 8. Ne5 Rc8 {Protect the c6 knight a second time.}`,
    },
    {
      id: 'hillbilly',
      chapter: '8. Hillbilly (2.Bc4)',
      name: 'Hillbilly Attack (2.Bc4): just play …d5',
      kind: 'alt',
      summary: 'The bishop on c4 runs into …d5. After exd5 cxd5 Bb5+, block with …Bd7 and trade.',
      result: 'Black is already slightly better (engine about −0.4).',
      pgn: `1. e4 c6 2. Bc4 d5 {Hit the bishop and grab the centre.}
        3. exd5 cxd5 4. Bb5+ Bd7 5. Bxd7+ Nxd7`,
    },
    {
      id: 'accelerated-panov',
      chapter: '9. Accelerated Panov (2.c4)',
      name: 'Accelerated Panov (2.c4)',
      kind: 'alt',
      summary: 'Answer 2.c4 with …d5. After the swaps, take back on d5 with the knight.',
      result: 'A healthy position with quick development.',
      pgn: `1. e4 c6 2. c4 d5 3. exd5 cxd5 4. cxd5 Nf6 {Win the pawn back with the knight.}
        5. Nc3 Nxd5 6. Nf3 Nc6`,
    },
    {
      id: 'kia-d3',
      chapter: '10. King’s Indian Attack (2.d3)',
      name: 'Against the King’s Indian Attack (2.d3)',
      kind: 'alt',
      summary: 'Take the centre with …d5 and …e5, then castle. Black is at least equal.',
      result: 'Black has a big centre and an easy game.',
      pgn: `1. e4 c6 2. d3 d5 3. Nd2 e5 {Grab the centre.}
        4. Ngf3 Bd6 5. g3 Nf6 6. Bg2 O-O 7. O-O`,
    },
  ],
};
