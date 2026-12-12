import { useRef, useState, type ReactNode } from 'react';

/**
 * A button that only fires after being held for `ms` (keeps little hands out of settings).
 * With ms <= 1 it is an ordinary button (grown-ups).
 *
 * The action never runs while the finger is still down: if it did, iOS Safari would deliver
 * the finger's "click" to whatever is under it on the NEXT screen (e.g. the player tile you
 * just left), which undoes the action.
 *  - plain tap (ms <= 1): runs in onClick, after the finger lifts;
 *  - hold: runs a moment after the finger lifts (iOS sends no click after a long press, and
 *    any click it does send lands on this button first and is ignored).
 */
export function HoldButton({
  onConfirm,
  children,
  className = 'btn',
  ms = 2000,
}: {
  onConfirm: () => void;
  children: ReactNode;
  className?: string;
  ms?: number;
}) {
  const [progress, setProgress] = useState(0);
  const armed = useRef(false);
  const timer = useRef<number | null>(null);
  const start = useRef(0);
  const needsHold = ms > 1;

  function begin() {
    if (!needsHold) return;
    armed.current = false;
    start.current = performance.now();
    const tick = () => {
      const p = Math.min(1, (performance.now() - start.current) / ms);
      setProgress(p);
      if (p >= 1) {
        armed.current = true; // now let go to confirm
        timer.current = null;
      } else timer.current = requestAnimationFrame(tick);
    };
    timer.current = requestAnimationFrame(tick);
  }
  function cancel() {
    if (timer.current) cancelAnimationFrame(timer.current);
    timer.current = null;
    armed.current = false;
    setProgress(0);
  }
  function release() {
    if (timer.current) cancelAnimationFrame(timer.current);
    timer.current = null;
    if (armed.current) {
      armed.current = false;
      window.setTimeout(() => {
        setProgress(0);
        onConfirm();
      }, 350);
    } else setProgress(0);
  }

  return (
    <button
      className={`${className} hold-btn ${progress >= 1 ? 'armed' : ''}`}
      onPointerDown={begin}
      onPointerUp={release}
      onPointerLeave={() => needsHold && !armed.current && cancel()}
      onPointerCancel={cancel}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => {
        if (!needsHold) onConfirm();
      }}
    >
      {needsHold && <span className="hold-fill" style={{ width: `${progress * 100}%` }} />}
      <span className="hold-label">{needsHold && progress >= 1 ? 'Let go!' : children}</span>
    </button>
  );
}
