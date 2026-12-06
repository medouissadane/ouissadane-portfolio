"use client";

import { forwardRef, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EYES } from "@/components/pixo/faces";
import { THUMBNAILS, TYPES, type Thumb } from "@/content/thumbnails";

const num = (i: number) => String(i + 1).padStart(2, "0");
type Filter = "All" | (typeof TYPES)[number];

/**
 * CH 02, Thumbnails: PIXO's phone grows into a big "PIXO Tube" window (--g, --hx, --hy: it grows out of his hand),
 * laid out like the YouTube home page: a top bar, a slim side menu, the content-type chips, and the grid of every
 * thumbnail. The page scroll scrolls the grid (Experience moves .yt-feed); a chip filters it; a click opens one big.
 */
export const TubeHome = forwardRef<HTMLDivElement>(function TubeHome(_, ref) {
  const [filter, setFilter] = useState<Filter>("All");
  const [shown, setShown] = useState<number | null>(null);
  const closeView = useCallback(() => setShown(null), []);
  const list = THUMBNAILS.map((t, i) => ({ t, i })).filter(({ t }) => filter === "All" || t.type === filter);

  // a chip changed the grid: Experience sizes the section to it and goes back to its first row
  const lastFilter = useRef(filter);
  useEffect(() => {
    if (lastFilter.current === filter) return; // the first draw (twice in dev): nothing changed
    lastFilter.current = filter;
    window.dispatchEvent(new Event("tube-filter"));
  }, [filter]);

  return (
    <div ref={ref} className="social yt" aria-labelledby="social-title">
      <div className="yt-win">
        <header className="yt-top">
          <span className="yt-burger" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="yt-logo" aria-hidden="true">
            <i className="yt-logo-play" />
            PIXO<b>Tube</b>
          </span>
          <h2 id="social-title" className="yt-ch">
            <i aria-hidden="true" />
            CH 02 · Thumbnails
          </h2>
          <span className="yt-search" aria-hidden="true">
            <span>Search</span>
            <i />
          </span>
          <PixoFace />
        </header>

        <div className="yt-body">
          <nav className="yt-side" aria-hidden="true">
            {["Home", "Shorts", "Subs", "You"].map((n, k) => (
              <span key={n} className={k === 0 ? "is-on" : ""}>
                <i />
                {n}
              </span>
            ))}
          </nav>

          <div className="yt-main">
            <div className="yt-chips" role="group" aria-label="Filter the thumbnails by content type">
              {(["All", ...TYPES] as Filter[]).map((f) => (
                <button key={f} type="button" className="yt-chip" aria-pressed={filter === f} onClick={() => setFilter(f)}>
                  {f}
                </button>
              ))}
            </div>
            <div className="yt-view">
              <ul className="yt-feed" aria-label={`${filter === "All" ? "All" : filter} thumbnails`}>
                {list.map(({ t, i }) => (
                  <li key={i}>
                    <YtCard t={t} i={i} onOpen={() => setShown(i)} />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {shown !== null && createPortal(<TubeView i={shown} onClose={closeView} />, document.body)}
    </div>
  );
});

/** PIXO's face as the account picture, top right. */
function PixoFace() {
  const eye = (EYES.happy as string[]).join("");
  return (
    <span className="yt-me" aria-hidden="true">
      {[0, 1].map((e) => (
        <span key={e} className="pixo-avatar-eye">
          {eye.split("").map((c, k) => (
            <i key={k} className={c === "#" ? "on" : ""} />
          ))}
        </span>
      ))}
    </span>
  );
}

/** The thumbnail image (with its duration), or an empty 16:9 frame while the slot has none. */
function TubeThumb({ t, i }: { t: Thumb; i: number }) {
  return (
    <span className="yt-thumb">
      {t.src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="tube-img" src={t.src} alt={t.title ?? `Thumbnail ${num(i)}`} decoding="async" />
      ) : (
        <span className="tube-img tube-empty" aria-hidden="true">
          <i className="tube-play" />
          <span>
            {t.type} {num(i)}
          </span>
        </span>
      )}
      {t.duration && <span className="yt-dur">{t.duration}</span>}
    </span>
  );
}

/** One video on the home page: the thumbnail, then the channel picture, the title, the channel and the views. */
function YtCard({ t, i, onOpen }: { t: Thumb; i: number; onOpen: () => void }) {
  const body = (
    <>
      <TubeThumb t={t} i={i} />
      <span className="tube-meta">
        <span className="tube-avatar" aria-hidden="true" />
        <span className="tube-text">
          <b dir="auto">{t.title ?? "Video title"}</b>
          <span dir="auto">{t.channel ?? "Channel"}</span>
          {(t.views || t.ago) && <span>{[t.views, t.ago].filter(Boolean).join(" · ")}</span>}
        </span>
      </span>
    </>
  );
  // an empty slot is only a frame: nothing to open yet
  if (!t.src) return <div className="tube-card is-empty">{body}</div>;
  return (
    <button type="button" className="tube-card" onClick={onOpen} aria-label={`Open the thumbnail: ${t.title ?? num(i)}`}>
      {body}
    </button>
  );
}

/** One thumbnail, big, with its title and the link to the video (Escape or the backdrop closes it). */
function TubeView({ i, onClose }: { i: number; onClose: () => void }) {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    close.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopImmediatePropagation();
      onClose();
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [onClose]);
  const t = THUMBNAILS[i];
  return (
    <div className="detail-backdrop tube-view-back" onClick={onClose}>
      <figure className="tube-view" role="dialog" aria-modal="true" aria-label={t.title ?? `Thumbnail ${num(i)}`} onClick={(e) => e.stopPropagation()}>
        <button ref={close} type="button" className="detail-close" onClick={onClose} aria-label="Close">
          ✕
        </button>
        <TubeThumb t={t} i={i} />
        <figcaption>
          <span className="tube-text">
            <b dir="auto">{t.title ?? "Video title"}</b>
            <span>{[t.channel, t.views, t.ago].filter(Boolean).join(" · ")}</span>
          </span>
          {t.url && (
            <a className="px-btn px-btn-primary detail-live" href={t.url} target="_blank" rel="noopener noreferrer">
              Watch on YouTube ↗
            </a>
          )}
        </figcaption>
      </figure>
    </div>
  );
}
