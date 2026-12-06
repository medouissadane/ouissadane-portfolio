"use client";

import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Project } from "@/content/projects";
import { ProjectDetail } from "./BrandingRoom";

export type WebDeskHandle = {
  el: HTMLDivElement | null;
  /** the DELETE: 0 the painted wall is whole .. 1 it has broken into pixels and the blueprint is everywhere */
  setDelete: (p: number, floor: number) => void;
};

type Props = {
  sites: Project[];
  /** the window the scroll has brought forward */
  index: number;
  onHover: (p: Project | null) => void;
  /** the dock: bring that window forward (Experience scrolls there) */
  onPick: (i: number) => void;
};

const CELL = 28;
const NAVY = "#0a1428";
const FLOOR = "#050b18";

/**
 * CH 04, Web & UI. Sits behind the 3D canvas, like the poster wall, so PIXO stands in front of it.
 *  - the DELETE: PIXO presses delete and the mint wall breaks into pixels that fly away; a blueprint grid is left
 *    (drawn on a canvas, cell by cell, from PIXO's side to the far side)
 *  - PIXO OS: a desktop with one browser window per site. The scroll brings them forward one by one, and the
 *    site inside each window scrolls by itself, top to bottom, like someone visiting it
 * Experience drives it: --din (the desktop comes in), --area and --floor (its size), and --d / --s on each window.
 */
export const WebDesk = forwardRef<WebDeskHandle, Props>(function WebDesk({ sites, index, onHover, onPick }, ref) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cells = useRef<{ x: number; y: number; t: number; r: number; s: number }[]>([]);
  const last = useRef(-1);
  const [open, setOpen] = useState<Project | null>(null);

  // the cells, and when each one breaks: from PIXO's side (right) to the far side, a little random
  const layout = useCallback(() => {
    const c = canvas.current;
    if (!c) return;
    c.width = window.innerWidth;
    c.height = window.innerHeight;
    const list: typeof cells.current = [];
    for (let y = 0; y < c.height; y += CELL)
      for (let x = 0; x < c.width; x += CELL) {
        const r = Math.random();
        list.push({ x, y, t: 0.72 * (1 - x / c.width) + 0.2 * r, r, s: Math.random() });
      }
    cells.current = list;
    last.current = -1;
  }, []);

  useEffect(() => {
    layout();
    window.addEventListener("resize", layout);
    return () => window.removeEventListener("resize", layout);
  }, [layout]);

  const setDelete = useCallback((p: number, floor: number) => {
    const c = canvas.current;
    if (!c) return;
    const key = Math.round(p * 1000);
    if (key === last.current) return;
    last.current = key;
    const ctx = c.getContext("2d")!;
    ctx.clearRect(0, 0, c.width, c.height);
    if (p <= 0) return;
    const fall = 0.14; // how long a broken piece flies, in delete progress
    // 1. the blueprint where the wall is gone
    ctx.fillStyle = NAVY;
    if (p >= 1) ctx.fillRect(0, 0, c.width, c.height);
    else for (const k of cells.current) if (k.t < p) ctx.fillRect(k.x, k.y, CELL, CELL);
    // its grid lines, only over what is revealed
    ctx.save();
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = FLOOR;
    ctx.fillRect(0, floor, c.width, c.height - floor);
    for (let x = 0; x < c.width; x += CELL) {
      ctx.fillStyle = x % (CELL * 5) === 0 ? "rgba(77,163,255,.16)" : "rgba(77,163,255,.06)";
      ctx.fillRect(x, 0, 1, c.height);
    }
    for (let y = 0; y < c.height; y += CELL) {
      ctx.fillStyle = y % (CELL * 5) === 0 ? "rgba(77,163,255,.16)" : "rgba(77,163,255,.06)";
      ctx.fillRect(0, y, c.width, 1);
    }
    ctx.fillStyle = "rgba(77,163,255,.5)";
    ctx.fillRect(0, floor, c.width, 1);
    ctx.restore();
    // 2. the pieces of the wall, flying up and away as they break
    if (p < 1 + fall) {
      for (const k of cells.current) {
        const e = (p - k.t) / fall;
        if (e <= 0 || e >= 1) continue;
        const g = k.y / c.height;
        ctx.globalAlpha = 1 - e;
        ctx.fillStyle = g < 0.7 ? "#1c8d7b" : "#157264";
        const size = CELL * (1 - e * 0.6);
        ctx.fillRect(k.x + (k.r - 0.3) * 160 * e, k.y - (90 + k.s * 140) * e + 120 * e * e, size, size);
      }
      ctx.globalAlpha = 1;
    }
  }, []);

  useImperativeHandle(ref, () => ({ el: root.current, setDelete }), [setDelete]);

  return (
    <div ref={root} className="web" aria-labelledby="web-title">
      <canvas ref={canvas} className="web-grid" aria-hidden="true" />

      <header className="web-head">
        <span className="room-ch web-ch">
          <i aria-hidden="true" />
          CH 04 · Web &amp; UI
        </span>
        <h2 id="web-title" className="room-title web-title">
          Web &amp; UI
        </h2>
      </header>

      <div className="desk">
        <div className="os-bar">
          <span className="os-logo" aria-hidden="true">▣ PIXO OS</span>
          <nav className="dock" aria-label="Websites">
            {sites.map((p, i) => (
              <button key={p.id} type="button" className="dock-app" aria-current={i === index ? "true" : undefined} aria-label={`Show ${p.title}`} onClick={() => onPick(i)}>
                <AppIcon p={p} />
              </button>
            ))}
          </nav>
          <span className="os-right" aria-hidden="true">
            <span>Wi-Fi ▮▮▮</span>
            <span>09:41</span>
          </span>
        </div>

        <ul className="wins">
          {sites.map((p, i) => (
            <li key={p.id} className="win-slot" style={{ zIndex: i + 1 }}>
              <button
                type="button"
                className="win"
                onPointerEnter={() => onHover(p)}
                onPointerLeave={() => onHover(null)}
                onFocus={() => onHover(p)}
                onBlur={() => onHover(null)}
                onClick={() => setOpen(p)}
                aria-label={`${p.title}, ${p.format ?? "website"}, ${p.year}${p.concept ? ", concept" : ""}. Open the project`}
              >
                <span className="win-chrome" aria-hidden="true">
                  <span className="win-dots">
                    <i />
                    <i />
                    <i />
                  </span>
                  <span className="win-tab">
                    <AppIcon p={p} />
                    {p.title}
                  </span>
                  <span className="win-url">
                    <span className="win-lock">🔒</span> {p.url}
                  </span>
                  {p.concept && <span className="win-concept">Concept</span>}
                </span>
                <span className="win-view" aria-hidden="true">
                  <MockSite project={p} />
                  {/* PIXO's cursor, visiting the site */}
                  <svg className="win-cursor" viewBox="0 0 16 22" width="22" height="30">
                    <path d="M1 1 L1 18 L5.5 13.8 L8.6 21 L11.6 19.7 L8.6 12.8 L14.6 12.8 Z" fill="#dbe9ff" stroke="#04101f" strokeWidth="1.4" strokeLinejoin="round" />
                  </svg>
                </span>
              </button>
            </li>
          ))}
        </ul>

      </div>

      {open && createPortal(<ProjectDetail project={open} onClose={() => setOpen(null)} />, document.body)}
    </div>
  );
});

/** The site's icon: its real logo when there is one, else its mark on its colour. */
function AppIcon({ p }: { p: Project }) {
  if (p.logo)
    return (
      <b className="app-logo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.logo} alt="" />
      </b>
    );
  return <b style={{ background: p.palette[1], color: p.palette[0] }}>{p.mark}</b>;
}

/** A whole website, drawn in the site's colours (until there is a real screenshot): it scrolls inside the window. */
function MockSite({ project }: { project: Project }) {
  const [bg, accent, ink, extra] = project.palette;
  if (project.image) {
    return (
      <span className="site site-img">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={project.image} alt="" />
      </span>
    );
  }
  return (
    <span className="site" style={{ background: bg, color: ink, ["--ac" as string]: accent, ["--ex" as string]: extra, ["--ink" as string]: ink, ["--bg" as string]: bg }}>
      <span className="s-nav">
        <b className="s-logo">{project.mark}</b>
        <span className="s-name">{project.client}</span>
        <span className="s-links">
          <i>Work</i>
          <i>About</i>
          <i>Shop</i>
        </span>
        <span className="s-btn">Start</span>
      </span>
      <span className="s-hero">
        <span className="s-hero-text">
          <span className="s-h1">{project.headline}</span>
          <span className="s-sub">{project.sub}</span>
          <span className="s-ctas">
            <span className="s-btn">Get started</span>
            <span className="s-btn s-ghost">Learn more</span>
          </span>
        </span>
        <span className="s-visual">
          <i className="s-circle" />
          <i className="s-rect" />
        </span>
      </span>
      <span className="s-logos">
        {[0, 1, 2, 3, 4].map((i) => (
          <i key={i} />
        ))}
      </span>
      <span className="s-cards">
        {[0, 1, 2].map((i) => (
          <span key={i} className="s-card">
            <i className="s-icon" />
            <i className="s-line s-line-b" />
            <i className="s-line" />
            <i className="s-line s-line-s" />
          </span>
        ))}
      </span>
      <span className="s-band">
        <span className="s-quote">“{project.pixo[0]}”</span>
        <span className="s-by">— PIXO, very serious critic</span>
      </span>
      <span className="s-grid">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="s-tile">
            <i />
          </span>
        ))}
      </span>
      <span className="s-foot">
        {[0, 1, 2].map((i) => (
          <span key={i} className="s-col">
            <i className="s-line s-line-b" />
            <i className="s-line" />
            <i className="s-line" />
          </span>
        ))}
      </span>
    </span>
  );
}
