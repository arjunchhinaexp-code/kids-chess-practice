import { useRef, useState, type ReactNode } from 'react';

/** A button that only fires after being held for 2 seconds (keeps little hands out of settings). */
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
  const timer = useRef<number | null>(null);
  const start = useRef(0);

  function begin() {
    if (ms <= 1) {
      onConfirm(); // no lock (grown-ups): a plain tap
      return;
    }
    start.current = performance.now();
    const tick = () => {
      const p = Math.min(1, (performance.now() - start.current) / ms);
      setProgress(p);
      if (p >= 1) {
        stop();
        onConfirm();
      } else timer.current = requestAnimationFrame(tick);
    };
    timer.current = requestAnimationFrame(tick);
  }
  function stop() {
    if (timer.current) cancelAnimationFrame(timer.current);
    timer.current = null;
    setProgress(0);
  }
  return (
    <button
      className={`${className} hold-btn`}
      onPointerDown={begin}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span className="hold-fill" style={{ width: `${progress * 100}%` }} />
      <span className="hold-label">{children}</span>
    </button>
  );
}
