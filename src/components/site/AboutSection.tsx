"use client";

import { forwardRef } from "react";
import { ABOUT } from "@/content/about";
import { TOOL_LOGOS, toolLogoSrc } from "@/content/toolLogos";

/**
 * Who is behind PIXO: the profile, the numbers, the story and the tools. Each card comes out of PIXO's screen
 * as you scroll. Experience drives it: --sx / --sy (his screen on the page, px), --atop (phones: under him),
 * and --t (in) / --o (out) on each card; it also counts the numbers up.
 */
export const AboutPanel = forwardRef<HTMLDivElement>(function AboutPanel(_, ref) {
  return (
    <div ref={ref} id="about-panel" className="about" aria-labelledby="about-title">
      <div className="about-col">
        <section className="about-card about-profile" data-k="0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="about-photo" src={ABOUT.photo} alt={`Portrait of ${ABOUT.name}`} width={88} height={88} />
          <div className="about-who">
            <span className="about-ch">
              <i aria-hidden="true" />
              CH 00 · Meet my human
            </span>
            <h2 id="about-title" className="about-name">
              {ABOUT.name}
            </h2>
            <p className="about-role">
              {ABOUT.role} · {ABOUT.age} · {ABOUT.city}
            </p>
            {ABOUT.available && (
              <span className="about-free">
                <i aria-hidden="true" />
                Available for new projects
              </span>
            )}
          </div>
          <p className="about-bio">{ABOUT.bio}</p>
          <a className="about-cv" href={ABOUT.cv} download aria-label="Download my CV (PDF)">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 3v12m0 0-5-5m5 5 5-5M4 19h16" />
            </svg>
            Download CV
            <span>PDF</span>
          </a>
        </section>

        <section className="about-card about-stats" data-k="1" aria-label="In numbers">
          {ABOUT.stats.map((s) => (
            <div key={s.label} className="about-stat">
              {/* the real value for screen readers; the count-up is only drawn */}
              <b aria-hidden="true">
                <span className="about-num" data-v={s.value}>
                  {s.value}
                </span>
                {s.plus && "+"}
              </b>
              <span className="sr-only">
                {s.value}
                {s.plus && "+"}
              </span>
              <span className="about-stat-label">{s.label}</span>
            </div>
          ))}
        </section>

        <section className="about-card about-story" data-k="2" aria-labelledby="about-story-title">
          <h3 id="about-story-title" className="about-h3">
            The story so far
          </h3>
          <ol className="about-line">
            {ABOUT.story.map((s, i) => (
              <li key={s.year} style={{ ["--n" as string]: i }}>
                <b>{s.year}</b>
                <span>{s.text}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="about-card about-tools" data-k="3" aria-labelledby="about-tools-title">
          <h3 id="about-tools-title" className="about-h3">
            Tools
          </h3>
          <ul className="about-logos">
            {ABOUT.tools.map((t, i) => (
              <li key={t} style={{ ["--n" as string]: i, ["--c" as string]: TOOL_LOGOS[t].color }} title={TOOL_LOGOS[t].name}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={toolLogoSrc(t)} alt={TOOL_LOGOS[t].name} width={28} height={28} decoding="async" />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
});
