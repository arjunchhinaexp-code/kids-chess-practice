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
      name: 'Panov Attack: 4.c4',
      kind: 'alt',
      summary: 'White plays c4 for an attacking game. Black develops and takes back on d5 with the knight.',
      result: 'White has an isolated pawn on d4; Black blockades it.',
      pgn: `1. e4 c6 2. d4 d5 3. exd5 cxd5
        4. c4 {The Panov: White attacks d5 again.}
        Nf6 5. Nc3 e6 6. Nf3 Be7 7. cxd5 Nxd5`,
    },
  ],
};
