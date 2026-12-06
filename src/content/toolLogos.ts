/**
 * Logos of the tools in About (CH 00): today's official logos in their real colours, from Devicon (MIT, v2.18.0, "original"
 * versions), copied to public/work/tools/<id>.svg. They sit on the dark tiles of the card; `color` is the brand colour of the
 * glow around a tile on hover.
 * To add one: put its .svg in public/work/tools/ and add it here and in ABOUT.tools.
 */
export const TOOL_LOGOS = {
  photoshop: { name: "Photoshop", color: "#31A8FF" },
  illustrator: { name: "Illustrator", color: "#FF9A00" },
  html: { name: "HTML5", color: "#E34F26" },
  css: { name: "CSS", color: "#9b6fd6" },
  js: { name: "JavaScript", color: "#F7DF1E" },
  react: { name: "React", color: "#61DAFB" },
  next: { name: "Next.js", color: "#ffffff" },
  laravel: { name: "Laravel", color: "#FF2D20" },
  mysql: { name: "MySQL", color: "#5f9ad6" },
  tailwind: { name: "Tailwind CSS", color: "#06B6D4" },
} as const;

export type ToolId = keyof typeof TOOL_LOGOS;

export const toolLogoSrc = (id: ToolId) => `/work/tools/${id}.svg`;
