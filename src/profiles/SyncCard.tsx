import { useState } from 'react';
import { sendMagicLink, signOut, syncConfigured, syncNow, useSync } from '../data/sync';

/** Family sign-in for syncing progress between iPhone and iPad. */
export function SyncCard() {
  const { status, email, lastSync, error } = useSync();
  const [input, setInput] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (!syncConfigured)
    return (
      <div className="card sync-card">
        <strong>☁️ Sync</strong>
        <p className="hint">Progress is saved on this device. Cloud sync isn’t switched on for this site yet.</p>
      </div>
    );

  if (email)
    return (
      <div className="card sync-card">
        <strong>☁️ Synced</strong>
        <p className="hint">
          Signed in as {email}.{' '}
          {status === 'syncing'
            ? 'Syncing…'
            : status === 'error'
              ? `Sync problem: ${error}`
              : lastSync
                ? `Last synced ${new Date(lastSync).toLocaleTimeString()}.`
                : ''}
        </p>
        <div className="row">
          <button className="btn small" onClick={() => void syncNow()}>
            Sync now
          </button>
          <button className="btn small" onClick={() => void signOut()}>
            Sign out
          </button>
        </div>
      </div>
    );

  return (
    <form
      className="card sync-card"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setErr(null);
        try {
          await sendMagicLink(input.trim());
          setSent(true);
        } catch (x) {
          setErr(x instanceof Error ? x.message : String(x));
        } finally {
          setBusy(false);
        }
      }}
    >
      <strong>☁️ Use on iPhone and iPad</strong>
      {sent ? (
        <p className="hint">Check your email and open the link on this device. Do the same on your other devices.</p>
      ) : (
        <>
          <p className="hint">A parent signs in once per device. Everyone’s progress then syncs.</p>
          <div className="row">
            <input
              type="email"
              required
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="parent@email.com"
              className="text-input"
            />
            <button className="btn primary small" disabled={busy}>
              Send sign-in link
            </button>
          </div>
          {err && <p className="hint" style={{ color: 'var(--bad)' }}>{err}</p>}
        </>
      )}
    </form>
  );
}
