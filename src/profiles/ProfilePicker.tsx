import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore, type Track } from '../data/store';
import { HoldButton } from './ParentLock';
import { SyncCard } from './SyncCard';

export const AVATARS = ['🦁', '🐯', '🐼', '🦊', '🐸', '🐵', '🦄', '🐲', '🚀', '⚽', '🦖', '🐙', '👨', '👩', '🧔', '👧', '👦'];

export function ProfilePicker() {
  const profiles = useStore((s) => s.profiles);
  const setActive = useStore((s) => s.setActive);
  const addProfile = useStore((s) => s.addProfile);
  const nav = useNavigate();
  const [adding, setAdding] = useState(profiles.length === 0);
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState(AVATARS[0]);
  const [track, setTrack] = useState<Track>('kid');

  function pick(id: string) {
    setActive(id);
    nav('/home');
  }

  return (
    <div className="page picker">
      <h1 className="brand">♞ Chess Practice</h1>
      {!adding && (
        <>
          <h2 className="center">Who’s playing?</h2>
          <div className="profile-grid">
            {profiles.map((p) => (
              <button key={p.id} className={`profile-tile track-${p.track}`} onClick={() => pick(p.id)}>
                <span className="avatar">{p.avatar}</span>
                <span className="name">{p.name}</span>
                <span className="muted small">{p.track === 'kid' ? 'Kid mode' : 'Grown-up mode'}</span>
              </button>
            ))}
          </div>
          <div className="center">
            <HoldButton onConfirm={() => setAdding(true)}>Hold to add a player</HoldButton>
          </div>
          <SyncCard />
        </>
      )}
      {adding && (
        <form
          className="card form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            const p = addProfile({ name: name.trim(), avatar, track });
            pick(p.id);
          }}
        >
          <h2>New player</h2>
          <label>
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Dad or Sam" autoFocus />
          </label>
          <div>
            <span className="label">Picture</span>
            <div className="avatar-row">
              {AVATARS.map((a) => (
                <button
                  type="button"
                  key={a}
                  className={`avatar-pick ${a === avatar ? 'on' : ''}`}
                  onClick={() => setAvatar(a)}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="label">Mode</span>
            <div className="seg">
              <button type="button" className={track === 'kid' ? 'on' : ''} onClick={() => setTrack('kid')}>
                🧒 Kid: big buttons, read aloud, step-by-step lessons
              </button>
              <button type="button" className={track === 'adult' ? 'on' : ''} onClick={() => setTrack('adult')}>
                🧑 Grown-up: openings, rated puzzles
              </button>
            </div>
          </div>
          <div className="row">
            {profiles.length > 0 && (
              <button type="button" className="btn" onClick={() => setAdding(false)}>
                Cancel
              </button>
            )}
            <button className="btn primary" type="submit" disabled={!name.trim()}>
              Start
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
