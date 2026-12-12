import { Link, useNavigate } from 'react-router-dom';
import { useActiveProfile, useSettings, useStore } from '../data/store';
import { TopBar } from '../ui/TopBar';
import { HoldButton } from './ParentLock';
import { SyncCard } from './SyncCard';
import { MATE_LEVELS } from '../engine/mateLadder';

export function SettingsPage() {
  const p = useActiveProfile()!;
  const s = useSettings();
  const update = useStore((st) => st.updateSettings);
  const updateProfile = useStore((st) => st.updateProfile);
  const removeProfile = useStore((st) => st.removeProfile);
  const ladderLevel = useStore((st) => st.mateLadder?.[p.id]?.level ?? 1);
  const setLadderLevel = useStore((st) => st.setLadderLevel);
  const nav = useNavigate();
  return (
    <div className="page">
      <TopBar title="Settings" back="/home" />
      <div className="card form">
        <h2>
          {p.avatar} {p.name}
        </h2>
        {p.track === 'kid' && (
          <Link className="btn" to={`/progress/${p.id}`}>
            📊 View {p.name}’s progress
          </Link>
        )}
        <label className="toggle">
          <input type="checkbox" checked={s.speak} onChange={(e) => update({ speak: e.target.checked })} /> Read
          instructions aloud
        </label>
        <label className="toggle">
          <input type="checkbox" checked={s.sounds} onChange={(e) => update({ sounds: e.target.checked })} /> Sounds
        </label>
        <label className="toggle">
          <input
            type="checkbox"
            checked={s.showNotation}
            onChange={(e) => update({ showNotation: e.target.checked })}
          />{' '}
          Show chess notation in the opening explorer
        </label>
        <div>
          <span className="label">Mode</span>
          <div className="seg">
            <button className={p.track === 'kid' ? 'on' : ''} onClick={() => updateProfile(p.id, { track: 'kid' })}>
              🧒 Kid
            </button>
            <button
              className={p.track === 'adult' ? 'on' : ''}
              onClick={() => updateProfile(p.id, { track: 'adult' })}
            >
              🧑 Grown-up
            </button>
          </div>
        </div>
        <div>
          <span className="label">Checkmate ladder level</span>
          <div className="level-picker">
            {MATE_LEVELS.map((l) => (
              <button
                key={l.level}
                className={`chip ${l.level === ladderLevel ? 'on' : ''}`}
                onClick={() => setLadderLevel(l.level)}
              >
                {l.level}. {l.name}
              </button>
            ))}
          </div>
          <p className="hint">Moves up by itself after 5 checkmates in a row, and back down after 3 misses.</p>
        </div>
        <HoldButton
          className="btn danger"
          onConfirm={() => {
            if (confirm(`Delete ${p.name} and all their progress?`)) {
              removeProfile(p.id);
              nav('/');
            }
          }}
        >
          Hold to delete this player
        </HoldButton>
      </div>
      <div style={{ height: 14 }} />
      <SyncCard />
    </div>
  );
}
