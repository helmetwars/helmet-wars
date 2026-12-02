import { useEffect, useState } from 'react';
import { loadSettings } from '../game/core/settings';
import { ping } from '../game/networking/session';

/** Frames per second and your name, top left, on every screen. Ping is not measured yet. */
export function Fps() {
  const [fps, setFps] = useState(0);
  const [name] = useState(() => loadSettings().name);
  useEffect(() => {
    let frames = 0;
    let since = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      frames++;
      if (now - since >= 500) {
        setFps(Math.round((frames * 1000) / (now - since)));
        frames = 0;
        since = now;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <div className="fps" aria-label="Frames per second and player name">
      {fps} FPS · {ping.ms === null ? 'ping --' : `${ping.ms} ms`} · {name}
    </div>
  );
}
