import { useEffect, useState, type ReactNode } from 'react';
import { TOUCH } from '../game/core/touch';

/**
 * Menus are drawn on a fixed design and scaled to the window. Wide windows use the 1672 x 941
 * layout; narrow or tall ones switch to a single scrolling column.
 */
function fit() {
  const { innerWidth: w, innerHeight: h } = window;
  // A phone held sideways is wide but small: the scrolling layout keeps things big enough to tap.
  const compact = w / h < 1.25 || (TOUCH && w < 1100);
  const scale = compact ? Math.min(1.1, w / 880) : Math.min(w / 1672, h / 941);
  return { compact, scale, width: w / scale, height: h / scale };
}

export function Stage({ children }: { children: ReactNode }) {
  const [view, setView] = useState(fit);
  useEffect(() => {
    const resize = () => setView(fit());
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);
  return (
    <div className={view.compact ? 'stage compact' : 'stage'} style={{ width: view.width, height: view.height, transform: `scale(${view.scale})` }}>
      {children}
    </div>
  );
}
