# Chess Practice

A mobile-first chess practice web app (PWA) for iPhone and iPad, built for two very different players:

- **Kids** (e.g. age 6, just learned the moves): step-by-step lessons with big buttons, spoken instructions, hints, stars and stickers.
- **Grown-ups** (~1300): a **visual opening explorer**, where every line is shown as arrows on the board and as picture cards, plus trap playback and spaced-repetition drills. No notation needed.

## Features

- **Opening explorer** (Italian, London, Caro-Kann, Queen's Gambit Declined)
  - Arrows on the board for every known continuation. Colours: green = main line, blue = also good, orange = opponent, red = mistake, gold = key move.
  - Tap an arrow, a picture card or just make the move. Captions are in plain English ("White's bishop takes the pawn on f7 — check!") with a *why* note for each move.
  - **Map**: the whole opening as a branching tree of mini-boards, coloured by how well you know each line.
  - **Watch → Guided → Recall** for every line. Traps pause on the mistake and then play out the punishment. In "trap to avoid" lines you must find the safe move.
  - Spaced repetition: a line is *mastered* after perfect recall on 3 different days.
- **Puzzles** from the Lichess puzzle database: a Glicko-2 rating per player (and per theme), filters for mate in 1/2/3, forks, pins, skewers, back rank and more. Missed puzzles come back in **Review** (spaced repetition).
- **Spot it early**: after the opponent's move, tap the piece that makes the winning move, then watch the idea play out.
- **Today**: a daily mix of due opening lines, missed puzzles, Spot it and rated puzzles (plus the next lesson for kids).
- **Kid lessons**: hungry pieces, free pieces, getting out of check, check vs checkmate, queen mates, ladder mates, back-rank mates, forks, and starting the game (opening rules plus Scholar's Mate defence).
- Several players per device. A hold-to-confirm "parent lock" guards settings and switching player in kid mode.
- Works offline once installed (Share → Add to Home Screen).

## Development

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # validates every opening line and lesson position with chess.js
npm run build
```

### Rebuilding the puzzle files

`public/puzzles/r<band>.json` is generated (2,000 popular, well-rated puzzles per 100-point band from 400 to 2400):

```bash
# needs the `zstd` tool; downloads ~300 MB into scripts/.cache/
curl -o scripts/.cache/lichess_db_puzzle.csv.zst https://database.lichess.org/lichess_db_puzzle.csv.zst
node scripts/build-puzzles.mjs --per-band 2000
```

### Adding an opening

Create `src/content/openings/<name>.ts` with lines written like PGN, then add it to `src/content/openings/index.ts`:

```ts
pgn: `1. e4 {why this move} e5 2. Nf3 Nc6 3. Bc4 Nd4 4. Nxe5? {mistake} Qg5! {key move} ...`
```

`?` marks a mistake and `!` a key move. Line kinds: `main`, `alt`, `trap` (the opponent blunders) and `danger` (a trap you must avoid). The tests replay every line.

## Credits

- Puzzles: [Lichess puzzle database](https://database.lichess.org/#puzzles) (CC0).
- Chess logic: [chess.js](https://github.com/jhlywa/chess.js) (BSD-2).
- Piece images: the Cburnett set from Wikimedia Commons (CC BY-SA 3.0), as packaged by [cm-chessboard](https://github.com/shaack/cm-chessboard).
