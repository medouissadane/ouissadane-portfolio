"use client";

import { forwardRef } from "react";

// Eyes looking down at the arrow.
const EYE_DOWN = [".....", ".....", ".###.", "#####", ".###."];
// A chunky pixel arrow pointing down.
const ARROW = ["..###..", "..###..", "..###..", "#######", ".#####.", "..###..", "...#..."];

/**
 * What PIXO's screen shows once he has finished talking: he looks down and asks the visitor to scroll.
 * Laid out at 1140 x 840 CSS px on the 1.14 x 0.84 screen. Its opacity is driven by the camera rig
 * (shown after the talk, fading out as the camera pulls back).
 */
export const ScreenScroll = forwardRef<HTMLDivElement, { onScroll: () => void }>(function ScreenScroll({ onScroll }, ref) {
  return (
    <div ref={ref} className="tv scrollcue">
      <div className="scrollcue-eyes" aria-hidden="true">
        {[0, 1].map((e) => (
          <div key={e} className="scrollcue-eye">
            {EYE_DOWN.join("").split("").map((c, k) => (
              <i key={k} className={c === "#" ? "on" : ""} />
            ))}
          </div>
        ))}
      </div>

      <button type="button" className="scrollcue-btn" onClick={onScroll}>
        <span className="scrollcue-label">Scroll down</span>
        <span className="scrollcue-arrow" aria-hidden="true">
          {ARROW.join("").split("").map((c, k) => (
            <i key={k} className={c === "#" ? "on" : ""} />
          ))}
        </span>
      </button>
    </div>
  );
});
