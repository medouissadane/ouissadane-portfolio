import type { ToolName } from "@/components/pixo/Tools";

export type Room = {
  id: "brand" | "social" | "print" | "web";
  n: number;
  label: string;
  tool: ToolName;
  toolName: string;
  place: string;
  accent: string;
  intro: string;
};

// Order is fixed by the design system: 01 Branding, 02 Thumbnails, 03 Posters & Print, 04 Web & UI.
export const ROOMS: Room[] = [
  { id: "brand", n: 1, label: "Branding", tool: "pen", toolName: "pen", place: "Drafting table", accent: "#ffb547", intro: "Logos, colour systems and brand books for businesses that want to be remembered." },
  { id: "social", n: 2, label: "Thumbnails", tool: "phone", toolName: "phone", place: "PIXO TV", accent: "#ff6b8b", intro: "YouTube thumbnails that make people click." },
  { id: "print", n: 3, label: "Posters & Print", tool: "roller", toolName: "paint roller", place: "The press", accent: "#3ee0c0", intro: "Posters, packaging and print that people keep." },
  { id: "web", n: 4, label: "Web & UI", tool: "keyboard", toolName: "keyboard", place: "The desk", accent: "#4da3ff", intro: "Fast websites with a bit of magic. Next.js, React Three Fiber, GSAP." },
];
