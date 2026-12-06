"use client";

import { useEffect, useState } from "react";
import { ROOMS } from "@/content/rooms";

/** the nav: CH 00 "About" (meet my human), then the four rooms */
const LINKS = [{ id: "about", n: 0, label: "About" }, ...ROOMS.map((r) => ({ id: r.id, n: r.n, label: r.label }))];

/**
 * Fixed top bar: logo, the channel dial (ChapterNav) and the primary CTA.
 * Hidden during the hero (PIXO's intro); it slides in once the visitor has scrolled past it.
 */
export function TopBar() {
  const [current, setCurrent] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(false);

  // Show the bar once the hero (the PIXO intro track) is almost scrolled through.
  useEffect(() => {
    const check = () => {
      const hero = document.querySelector<HTMLElement>(".tv-track");
      const heroVh = hero ? Number(hero.dataset.heroVh || 0) : 0;
      const end = hero ? hero.offsetTop + (heroVh ? (heroVh / 100) * window.innerHeight : hero.offsetHeight - window.innerHeight) : 0;
      const past = window.scrollY >= end * 0.92;
      setShown(past);
      if (!past) setOpen(false);
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, []);

  // Highlight the room the visitor is looking at.
  useEffect(() => {
    const els = LINKS.map((r) => document.getElementById(r.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setCurrent(e.target.id);
      },
      { rootMargin: "-45% 0px -45% 0px" }
    );
    els.forEach((el) => io.observe(el));
    const top = () => window.scrollY < window.innerHeight * 0.5 && setCurrent(null);
    window.addEventListener("scroll", top, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", top);
    };
  }, []);

  return (
    <header className={`topbar ${shown ? "is-shown" : ""}`} inert={!shown || undefined}>
      <div className="topbar-in">
        <a className="brand" href="#top" aria-label="ouissadane, back to the top">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/ouissadane-wordmark.svg" alt="ouissadane" width={140} height={21} />
        </a>

        <nav className={`px-nav topbar-nav ${open ? "is-open" : ""}`} aria-label="Chapters">
          <ol>
            {LINKS.map((r) => (
              <li key={r.id}>
                <a
                  href={`#${r.id}`}
                  className={`px-nav-${r.id}`}
                  aria-current={current === r.id ? "true" : undefined}
                  onClick={() => setOpen(false)}
                >
                  <span className="px-ch">CH{r.n}</span>
                  {r.label}
                </a>
              </li>
            ))}
            {/* phones: the call to action lives in the menu (the bar shows only the menu button) */}
            <li className="topbar-nav-cta">
              <a href="#contact" className="px-nav-contact" onClick={() => setOpen(false)}>
                <span className="px-ch">CH5</span>
                Start a project
              </a>
            </li>
          </ol>
        </nav>

        <div className="topbar-actions">
          <a className="px-btn px-btn-primary px-btn-sm" href="#contact">
            Start a project
          </a>
          <button className="menu-btn" aria-expanded={open} aria-label="Chapters menu" onClick={() => setOpen((o) => !o)}>
            <span />
            <span />
          </button>
        </div>
      </div>
    </header>
  );
}
