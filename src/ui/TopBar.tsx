import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';

export function TopBar({ title, back, right }: { title: ReactNode; back?: string; right?: ReactNode }) {
  const nav = useNavigate();
  return (
    <header className="topbar">
      {back !== undefined ? (
        <button className="icon-btn" aria-label="Back" onClick={() => nav(back)}>
          ‹
        </button>
      ) : (
        <span className="icon-btn-spacer" />
      )}
      <h1>{title}</h1>
      <div className="topbar-right">{right}</div>
    </header>
  );
}
