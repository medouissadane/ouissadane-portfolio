"use client";

import { useEffect, useState } from "react";

/** the animation plays once in full (o, then u, then the blue dot), even when the studio is ready sooner */
const MIN_MS = 2400;
const MIN_MS_REDUCED = 600;
const FADE_MS = 600;

/**
 * The loading screen: the ou. symbol draws itself (same animation as the logo post) while the 3D studio loads.
 * It leaves once `ready` (PIXO's first frame) and the animation are both done, then calls onDone.
 */
export function Loader({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const [minDone, setMinDone] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = window.setTimeout(() => setMinDone(true), reduced ? MIN_MS_REDUCED : MIN_MS);
    // no scrolling behind the loader
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      clearTimeout(id);
      root.style.overflow = prev;
    };
  }, []);

  // both done: fade out
  useEffect(() => {
    if (!ready || !minDone) return;
    setLeaving(true);
    document.documentElement.style.overflow = "";
  }, [ready, minDone]);
  // faded out: gone, and the intro can start
  useEffect(() => {
    if (!leaving) return;
    const id = window.setTimeout(() => {
      setGone(true);
      onDone();
    }, FADE_MS);
    return () => clearTimeout(id);
  }, [leaving, onDone]);

  if (gone) return null;
  return (
    <div className={`loader ${leaving ? "is-leaving" : ""} ${minDone && !ready ? "is-waiting" : ""}`} role="status" aria-live="polite">
      <span className="sr-only">Loading the studio…</span>
      <div className="loader-ring" aria-hidden="true" />
      <svg className="loader-mark" viewBox="-47 -23 116 46" aria-hidden="true">
        <g fill="none" stroke="#e6efff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
          <circle className="loader-o" cx="-24" cy="0" r="18" pathLength={1} transform="rotate(-90 -24 0)" />
          <path className="loader-u" d="M6,-18 L6,0 A18 18 0 0 0 42,0 L42,18" pathLength={1} />
        </g>
        <circle className="loader-dot" cx="60" cy="14" r="6.5" fill="#4da3ff" />
      </svg>
      <p className="loader-word" aria-hidden="true">ouissadane</p>
    </div>
  );
}
