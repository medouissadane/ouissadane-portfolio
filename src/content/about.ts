import type { ToolId } from "./toolLogos";

/**
 * "Meet my human": who is behind PIXO, shown right after the hero (CH 00), next to a happy PIXO.
 * All real (from Mohammed's answers, 2026-12-05).
 */
export const ABOUT = {
  name: "Mohammed Ouissadane",
  age: 22,
  role: "Graphic designer & Web developer",
  photo: "/me.jpg",
  /** the CV behind the "Download CV" button (made in D:\space portfolio\cv, copied here) */
  cv: "/cv/CV-Mohammed-Ouissadane.pdf",
  city: "Casablanca",
  /** shows a green "available" badge under the name */
  available: true,
  bio: "I design brands, posts, posters and YouTube thumbnails, then build the websites that carry them. One person, from the first sketch to the live site.",
  stats: [
    { value: 4, plus: true, label: "years experience" },
    { value: 500, plus: true, label: "projects" },
    { value: 40, plus: true, label: "happy clients" },
  ],
  story: [
    { year: "2021", text: "First designs" },
    { year: "2022", text: "Freelance designer, first clients" },
    { year: "2024", text: "Started building websites" },
    { year: "2025", text: "Brands and websites, end to end" },
  ],
  /** shown as logos (src/content/toolLogos.ts) */
  tools: ["photoshop", "illustrator", "html", "css", "js", "react", "next", "laravel", "mysql", "tailwind"] as ToolId[],
};

/** what PIXO says about each part (short: it goes in his speech bubble) */
export const ABOUT_LINES = {
  tune: ["Let me introduce…", "my favourite human!"],
  profile: ["Meet my human!", "He built me."],
  stats: ["Numbers don't lie.", "I counted twice."],
  story: ["His story so far.", "Mine starts in 2025."],
  tools: ["His toolbox.", "I'm his favourite tool."],
  out: ["Enough about him.", "Follow me!"],
};
