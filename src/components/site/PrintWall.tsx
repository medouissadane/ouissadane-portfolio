"use client";

import { forwardRef, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Project } from "@/content/projects";
import { ProjectDetail } from "./BrandingRoom";

type Props = {
  /** the posters pasted on the wall */
  posters: Project[];
  /** every poster, for "See all" */
  all: Project[];
  onHover: (p: Project | null) => void;
};

// a slightly different tilt for each poster, like they were pasted by hand
const TILT = [-1.5, 1, -0.6, 1.4, -1.1, 0.8];

/**
 * CH 03, Posters & Print. This layer sits BEHIND the 3D canvas, so PIXO stands in front of it:
 *  - the paint: PIXO's roller paints the wall as he walks (Experience sets --edge, in px from the left)
 *  - the wall: the posters, panned sideways by the scroll (--rowx) and pasted as they pass PIXO (--paste on each)
 */
export const PrintWall = forwardRef<HTMLDivElement, Props>(function PrintWall({ posters, all, onHover }, ref) {
  const [open, setOpen] = useState<Project | null>(null);
  const [seeAll, setSeeAll] = useState(false);
  const more = all.length - posters.length;

  return (
    <div ref={ref} className="print" aria-labelledby="print-title">
      <div className="paint" aria-hidden="true">
        <span className="paint-edge" />
      </div>
      <div className="print-floor" aria-hidden="true" />

      <header className="print-head">
        <span className="room-ch print-ch">
          <i aria-hidden="true" />
          CH 03 · Posters &amp; Print
        </span>
        <h2 id="print-title" className="room-title print-title">
          Posters &amp; Print
        </h2>
      </header>

      <ul className="wall-row">
        {posters.map((p, i) => (
          <li key={p.id} className="poster-slot" style={{ ["--a" as string]: String(p.aspect ?? 0.7), ["--tilt" as string]: `${TILT[i % TILT.length]}deg` }}>
            <button
              type="button"
              className="poster"
              onPointerEnter={() => onHover(p)}
              onPointerLeave={() => onHover(null)}
              onFocus={() => onHover(p)}
              onBlur={() => onHover(null)}
              onClick={() => setOpen(p)}
              aria-label={`${p.title}, ${p.format ?? "print"}, ${p.year}${p.concept ? ", concept" : ""}. Open the project`}
            >
              <PosterArt project={p} />
              <span className="poster-paste" aria-hidden="true" />
              {p.concept && <span className="poster-stamp">Concept</span>}
            </button>
            <span className="poster-label" aria-hidden="true">
              <b>{p.title}</b>
              <span>{p.format}</span>
            </span>
          </li>
        ))}
        {more > 0 && (
          // the last sheet on the wall: a note that opens every poster
          <li className="poster-slot poster-more-slot" style={{ ["--a" as string]: "0.8", ["--tilt" as string]: "1.2deg" }}>
            <button type="button" className="poster poster-more" onClick={() => setSeeAll(true)} aria-label={`See all ${all.length} posters`}>
              <span className="poster-more-n">+{more}</span>
              <span className="poster-more-t">See all</span>
              <span className="poster-more-s">{all.length} posters →</span>
              <span className="poster-paste" aria-hidden="true" />
            </button>
          </li>
        )}
      </ul>

      {seeAll && !open && createPortal(<AllPosters posters={all} onOpen={setOpen} onClose={() => setSeeAll(false)} />, document.body)}
      {open && createPortal(<ProjectDetail project={open} onClose={() => setOpen(null)} />, document.body)}
    </div>
  );
});

/** A generated poster: big type, a couple of bold shapes in the brand colours, the mark. */
function PosterArt({ project }: { project: Project }) {
  const [bg, a, ink, b] = project.palette;
  // a real poster: just its image
  if (project.image)
    return (
      <span className="poster-art">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={project.image} alt="" decoding="async" />
      </span>
    );
  return (
    <span className="poster-art" style={{ background: bg, color: ink }}>
      <span className="poster-sun" style={{ background: a }} aria-hidden="true" />
      <span className="poster-band" style={{ background: b }} aria-hidden="true" />
      <span className="poster-headline">{project.headline}</span>
      <span className="poster-foot">
        <span className="poster-mark" style={{ background: ink, color: bg }}>
          {project.mark}
        </span>
        <span>
          {project.client}
          <br />
          {project.year}
        </span>
      </span>
      {project.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={project.image} alt="" />
      )}
    </span>
  );
}

/** Every poster in a grid ("See all"): a click opens one; Escape or the backdrop closes it. */
function AllPosters({ posters, onOpen, onClose }: { posters: Project[]; onOpen: (p: Project) => void; onClose: () => void }) {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    close.current?.focus();
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);
  return (
    <div className="detail-backdrop" onClick={onClose}>
      <div className="poster-all" role="dialog" aria-modal="true" aria-labelledby="poster-all-title" onClick={(e) => e.stopPropagation()}>
        <header className="poster-all-head">
          <h3 id="poster-all-title">
            <i aria-hidden="true" />
            CH 03 · All posters <span>({posters.length})</span>
          </h3>
          <button ref={close} type="button" className="poster-all-close" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>
        <ul className="poster-all-grid">
          {posters.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => onOpen(p)} aria-label={`${p.title}, ${p.client}. Open the poster`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.image} alt="" loading="lazy" decoding="async" style={{ aspectRatio: String(p.aspect ?? 0.8) }} />
                <b>{p.title}</b>
                <span>{p.client}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
