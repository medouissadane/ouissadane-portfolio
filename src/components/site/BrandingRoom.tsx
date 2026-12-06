"use client";

import { forwardRef, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Project } from "@/content/projects";

type Props = {
  projects: Project[];
  /** the sheet the visitor points at (PIXO comments on it), or null */
  onHover: (p: Project | null) => void;
};

// a slightly different tilt for each sheet, like papers dropped on a table
const TILT = [-3.5, 2.5, -1.5, 3, -2.5, 1.5];

/**
 * CH 01, the Branding room: a drafting table with the projects pinned on it as paper sheets.
 * Its CSS variables (--r for the room, --t on each sheet) are driven by the scroll from Experience,
 * so the table slides in and the sheets are dealt onto it one by one.
 */
export const BrandingRoom = forwardRef<HTMLDivElement, Props>(function BrandingRoom({ projects, onHover }, ref) {
  const [open, setOpen] = useState<Project | null>(null);

  return (
    <div ref={ref} className="room-brand" aria-labelledby="brand-title">
      <header className="room-head">
        <span className="room-ch">
          <i aria-hidden="true" />
          CH 01 · Branding
        </span>
        <h2 id="brand-title" className="room-title">
          Branding
        </h2>
      </header>

      <div className="table">
        <div className="table-top">
          <span className="table-label" aria-hidden="true">CH 01 · Branding</span>
          {/* 2 × 2 up to four sheets, then three columns */}
          <ul className="sheets" style={{ ["--cols" as string]: projects.length > 4 ? 3 : 2, ["--rows" as string]: Math.ceil(projects.length / (projects.length > 4 ? 3 : 2)) }}>
            {projects.map((p, i) => (
              <li key={p.id} className="sheet-slot" style={{ ["--tilt" as string]: `${TILT[i % TILT.length]}deg` }}>
                <button
                  type="button"
                  className="sheet"
                  onPointerEnter={() => onHover(p)}
                  onPointerLeave={() => onHover(null)}
                  onFocus={() => onHover(p)}
                  onBlur={() => onHover(null)}
                  onClick={() => setOpen(p)}
                  aria-label={`${p.part ? `${p.title}: ${p.part}` : p.title}, ${p.client}, ${p.year}${p.concept ? ", concept" : ""}. Open the project`}
                >
                  <span className="tape tape-l" aria-hidden="true" />
                  <span className="tape tape-r" aria-hidden="true" />
                  <SheetArt project={p} />
                  <span className="sheet-meta">
                    <b>{p.part ?? p.title}</b>
                    <span>{p.year}</span>
                  </span>
                  <span className="sheet-swatches" aria-hidden="true">
                    {p.palette.map((c) => (
                      <i key={c} style={{ background: c }} />
                    ))}
                  </span>
                  {p.concept && <span className="stamp">Concept</span>}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* rendered on <body> so it covers the whole page, top bar included */}
      {open && createPortal(<ProjectDetail project={open} onClose={() => setOpen(null)} />, document.body)}
    </div>
  );
});

/** The drawn mark on a sheet: the logo on a construction grid, like a designer's sketch. */
function SheetArt({ project }: { project: Project }) {
  const [bg, ink] = project.palette;
  return (
    <span className={`sheet-art ${project.imageFit === "contain" ? "is-contain" : ""}`} aria-hidden="true">
      <svg viewBox="0 0 120 90" preserveAspectRatio="xMidYMid meet">
        <g stroke="#9aa7b8" strokeWidth="0.4" fill="none" opacity="0.7">
          <path d="M0 45H120M60 0V90M15 0V90M105 0V90" strokeDasharray="1.5 2" />
          <circle cx="60" cy="45" r="32" />
          <circle cx="60" cy="45" r="22" strokeDasharray="1.5 2" />
        </g>
        <rect x="38" y="23" width="44" height="44" rx="12" fill={bg} />
        <text x="60" y="54" textAnchor="middle" fontSize={project.mark.length > 1 ? 22 : 30} fontWeight="700" fill={ink} style={{ fontFamily: "var(--font-display)" }}>
          {project.mark}
        </text>
      </svg>
      {project.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={project.image} alt="" />
      )}
    </span>
  );
}

const ROOM_TAG: Record<Project["room"], string> = { brand: "Branding", social: "Thumbnails", print: "Posters & Print", web: "Web & UI" };

/** A project, opened (used by every room). */
export function ProjectDetail({ project, onClose }: { project: Project; onClose: () => void }) {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    close.current?.focus();
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);

  return (
    <div className="detail-backdrop" onClick={onClose}>
      <div className={`detail ${project.gallery?.length ? "has-gallery" : ""}`} role="dialog" aria-modal="true" aria-labelledby="detail-title" onClick={(e) => e.stopPropagation()}>
        <button ref={close} type="button" className="detail-close" onClick={onClose} aria-label="Close">
          ✕
        </button>
        {project.gallery?.length ? (
          <Gallery items={project.gallery} />
        ) : (
          <div className="detail-art">
            <SheetArt project={project} />
          </div>
        )}
        <div className="detail-body">
          <div className="detail-tags">
            <span className={`px-tag px-tag-${project.room}`}>{ROOM_TAG[project.room]}</span>
            {project.format && <span className="px-tag">{project.format}</span>}
            {project.concept && <span className="px-tag px-tag-concept">Concept</span>}
          </div>
          <h3 id="detail-title">{project.title}</h3>
          <p className="detail-meta">
            {project.client} · {project.year}
          </p>
          {project.live && (
            <a className="px-btn px-btn-primary detail-live" href={project.live} target="_blank" rel="noopener noreferrer">
              Visit the live site ↗
            </a>
          )}
          <p>{project.summary}</p>
          <h4>What I made</h4>
          <ul className="detail-list">
            {project.deliverables.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
          <h4>Colours</h4>
          <div className="detail-swatches">
            {project.palette.map((c) => (
              <span key={c}>
                <i style={{ background: c }} />
                <code>{c}</code>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** The case study's images and videos, one under the other (videos play silently, in a loop, with no controls: a click pauses one). */
function Gallery({ items }: { items: { src: string; alt: string }[] }) {
  const toggle = (v: HTMLVideoElement) => (v.paused ? void v.play() : v.pause());
  return (
    <ul className="detail-gallery" aria-label="Images of the project">
      {items.map((m) => (
        <li key={m.src}>
          {m.src.endsWith(".mp4") ? (
            <video src={m.src} aria-label={m.alt} muted loop playsInline autoPlay disablePictureInPicture onClick={(e) => toggle(e.currentTarget)} />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={m.src} alt={m.alt} decoding="async" /* the gallery only exists once opened: load it now */ />
          )}
        </li>
      ))}
    </ul>
  );
}
