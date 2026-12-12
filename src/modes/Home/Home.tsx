import { Link, useNavigate } from 'react-router-dom';
import { useActiveProfile, useStore } from '../../data/store';
import { HoldButton } from '../../profiles/ParentLock';

const NONE: string[] = [];

interface Tile {
  to: string;
  emoji: string;
  title: string;
  text: string;
}

const KID_TILES: Tile[] = [
  { to: '/mate', emoji: '🪜', title: 'Checkmate!', text: 'Find the checkmate in one move' },
  { to: '/openings/kia', emoji: '🏹', title: 'My opening', text: 'The King’s Indian Attack' },
  { to: '/lessons', emoji: '🎓', title: 'Lessons', text: 'Learn a new trick, step by step' },
];

const ADULT_TILES: Tile[] = [
  { to: '/today', emoji: '☀️', title: 'Today’s practice', text: 'Due lines, missed puzzles, tactics' },
  { to: '/openings', emoji: '📖', title: 'Openings', text: 'Explore every line visually, then drill it' },
  { to: '/puzzles', emoji: '🧩', title: 'Rated puzzles', text: 'Mate in 1/2/3, forks, pins and more' },
  { to: '/puzzles?mode=spot', emoji: '🎯', title: 'Spot it early', text: 'Find the attacking piece before you move' },
  { to: '/lessons', emoji: '🎓', title: 'Middlegame course', text: 'Spot errors, tactical patterns, traps and attacks' },
];

export function Home() {
  const p = useActiveProfile()!;
  const stickers = useStore((s) => s.stickers[p.id]) ?? NONE;
  const rating = useStore((s) => s.ratings[p.id]?.overall?.rating);
  const setActive = useStore((s) => s.setActive);
  const nav = useNavigate();
  const hasKids = useStore((s) => s.profiles.some((x) => x.track === 'kid'));
  const tiles =
    p.track === 'kid'
      ? KID_TILES
      : hasKids
        ? [...ADULT_TILES, { to: '/progress', emoji: '👪', title: 'Family progress', text: 'See what your child practised and where they slipped' }]
        : ADULT_TILES;
  return (
    <div className="page home">
      <header className="home-head">
        <div className="who">
          <span className="avatar big">{p.avatar}</span>
          <div>
            <h1>Hi {p.name}!</h1>
            <p className="muted">
              {p.track === 'kid' ? `⭐ ${stickers.length} stickers` : `Puzzle rating: ${rating ? Math.round(rating) : '—'}`}
            </p>
          </div>
        </div>
        <div className="row tight">
          <HoldButton
            className="btn small"
            ms={p.track === 'kid' ? 2000 : 1}
            onConfirm={() => {
              setActive(null);
              nav('/');
            }}
          >
            {p.track === 'kid' ? 'Hold to switch player' : 'Switch player'}
          </HoldButton>
          <HoldButton className="btn small" ms={p.track === 'kid' ? 2000 : 1} onConfirm={() => nav('/settings')}>
            {p.track === 'kid' ? '⚙️ Hold' : '⚙️'}
          </HoldButton>
        </div>
      </header>
      <div className="tiles">
        {tiles.map((t) => (
          <Link key={t.to} to={t.to} className="tile">
            <span className="tile-emoji">{t.emoji}</span>
            <strong>{t.title}</strong>
            <span>{t.text}</span>
          </Link>
        ))}
      </div>
      {p.track === 'kid' && stickers.length > 0 && (
        <div className="card stickers">
          <h2>My stickers</h2>
          <div className="sticker-row">
            {stickers.map((s, i) => (
              <span key={i}>{s}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
