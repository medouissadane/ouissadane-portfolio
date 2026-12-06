"use client";

import { useEffect } from "react";

/** the sections, by their anchor ids (the same places the top menu links to) */
const STOPS = ["about", "brand", "social", "print", "web", "contact"];
/** the page rests at least this long at a section's start (ms) */
const MIN_HOLD = 650;
/** …and until the visitor has stopped scrolling for this long (a trackpad fling keeps sending wheel events) */
const QUIET = 280;
/** but never longer than this, even if the visitor keeps scrolling */
const MAX_HOLD = 1800;
/** keys that scroll the page */
const KEYS = new Set(["ArrowDown", "PageDown", "End", " ", "Spacebar"]);

/**
 * Scrolling down fast no longer flies through the whole site: when the visitor's own scrolling (wheel, finger,
 * keyboard) crosses the start of a new section, the page stops right there and holds for a moment, so each
 * section is seen; the next scroll goes on. Links and buttons that scroll the page (the menu, the dock) are not stopped.
 */
export function useSectionStops() {
  useEffect(() => {
    let userUntil = 0; // the page moves because of the visitor until then
    let touching = false;
    let lock: { y: number; start: number; last: number } | null = null;
    let prev = window.scrollY;
    let raf = 0;

    const now = () => performance.now();
    const pad = () => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const tops = () =>
      STOPS.map((id) => document.getElementById(id))
        .filter((el): el is HTMLElement => !!el)
        .map((el) => Math.round(el.getBoundingClientRect().top + window.scrollY - pad()));
    const hold = () => window.scrollTo({ top: lock!.y, behavior: "instant" });

    const release = () => {
      if (!lock) return;
      const t = now();
      if ((t - lock.start > MIN_HOLD && t - lock.last > QUIET && !touching) || t - lock.start > MAX_HOLD) {
        lock = null;
        prev = window.scrollY;
        return;
      }
      raf = requestAnimationFrame(release);
    };

    const input = (ms: number) => {
      const t = now();
      userUntil = Math.max(userUntil, t + ms);
      if (lock) lock.last = t;
    };

    const onScroll = () => {
      const y = window.scrollY;
      if (lock) {
        if (Math.abs(y - lock.y) > 1) hold(); // momentum after the finger left: keep the page still
        return;
      }
      // only the visitor's own scrolling (a click on a link or a button clears it), going down
      if (now() < userUntil && y > prev) {
        const t = tops().find((top) => prev < top - 2 && y >= top - 2);
        if (t !== undefined) {
          lock = { y: t, start: now(), last: now() };
          hold();
          raf = requestAnimationFrame(release);
          return;
        }
      }
      prev = y;
    };

    // while the page holds, the wheel, the finger and the keys don't move it
    const onWheel = (e: WheelEvent) => {
      input(450); // long enough for a slow phone, whose scroll event can come a few frames after the wheel
      if (lock && e.cancelable) e.preventDefault();
    };
    const onTouchStart = () => {
      touching = true;
      input(400);
    };
    const onTouchMove = (e: TouchEvent) => {
      input(400);
      if (lock && e.cancelable) e.preventDefault();
    };
    const onTouchEnd = () => {
      touching = false;
      input(1500); // the page keeps gliding after the finger leaves
    };
    const onKey = (e: KeyboardEvent) => {
      if (!KEYS.has(e.key) || (e.target as HTMLElement)?.closest?.("input, textarea, [contenteditable]")) return;
      input(700);
      if (lock) e.preventDefault();
    };
    // a click (menu link, dock, button) is not the visitor scrolling
    const onClick = () => {
      userUntil = 0;
    };
    // a CH 02 chip sends the page back to the grid's first row: never hold it where it was
    const onFilter = () => {
      lock = null;
      cancelAnimationFrame(raf);
      requestAnimationFrame(() => (prev = window.scrollY));
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("click", onClick, true);
    window.addEventListener("tube-filter", onFilter);
    return () => {
      window.removeEventListener("tube-filter", onFilter);
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("click", onClick, true);
    };
  }, []);
}
