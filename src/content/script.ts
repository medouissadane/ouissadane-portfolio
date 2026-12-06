import type { Face } from "@/components/pixo/faces";

/**
 * What PIXO says when he wakes up, as "beats" on his screen.
 *  - a `say` beat types text
 *  - an `fx` beat shows a sound with no words (a beep pulses, a gasp shakes the screen, a glitch scrambles the text...)
 * `at` is where the beat sits in /audio/pixo-welcome.mp3, in seconds [start, end]. With the sound on, beats follow
 * the recording exactly; with it off, they play one after another at a steady pace.
 * `face` is PIXO's expression for the line; an fx beat may change it for a moment (see FX_FACE in ScreenTalk).
 */
export type Fx = "yawn" | "static" | "beep" | "gasp" | "nervous" | "glitch" | "chuckle";
export type Beat = { say: string; at: [number, number] } | { fx: Fx; at: [number, number] };
export type Line = { face: Face; beats: Beat[]; hold?: number };

export const VOICE_SRC = "/audio/pixo-welcome.mp3";
/** Robot snore, one breath, loops while PIXO sleeps (made by pixo-ds/robot-voice/snore.py). */
export const SNORE_SRC = "/audio/pixo-snore.mp3";

export const WELCOME: Line[] = [
  {
    face: "drowsy",
    beats: [
      { fx: "yawn", at: [0.3, 0.9] },
      { say: "...five more minutes.", at: [1.2, 2.5] },
      { fx: "static", at: [2.85, 3.25] },
    ],
  },
  {
    face: "surprised",
    beats: [
      { fx: "beep", at: [3.6, 3.8] },
      { fx: "gasp", at: [3.95, 4.25] },
      { say: "WAIT.", at: [4.5, 4.75] },
      { say: " Someone's here?!", at: [5.2, 6.0] },
    ],
  },
  {
    face: "embarrassed",
    beats: [
      { fx: "nervous", at: [6.4, 7.15] },
      { say: "I wasn't sleeping.", at: [7.25, 8.6] },
      { fx: "glitch", at: [8.85, 9.15] },
      { say: " I was buffering.", at: [9.3, 10.25] },
    ],
  },
  {
    face: "happy",
    beats: [
      { fx: "beep", at: [10.75, 10.95] },
      { fx: "beep", at: [11.15, 11.55] },
      { say: "Hi!", at: [11.85, 12.2] },
      { say: " I'm PIXO.", at: [12.4, 13.2] },
    ],
  },
  {
    face: "proud",
    beats: [{ say: "My human makes brands and websites.", at: [13.4, 15.8] }],
  },
  {
    face: "wink",
    beats: [
      { say: "I just make the jokes.", at: [16.1, 17.3] },
      { fx: "chuckle", at: [17.35, 18.1] },
      { say: " Bad ones.", at: [18.25, 18.9] },
    ],
  },
  {
    face: "excited",
    beats: [
      { fx: "beep", at: [19.25, 19.45] },
      { say: "Come in!", at: [19.65, 20.2] },
      { say: " Don't touch the cables.", at: [20.45, 21.4] },
    ],
    hold: 1200,
  },
];

/** Typing speed with the sound off, ms per character. */
export const TYPE_MS = 45;
/** How long each effect lasts with the sound off (ms). */
export const FX_MS: Record<Fx, number> = { yawn: 900, static: 450, beep: 350, gasp: 500, nervous: 800, glitch: 450, chuckle: 800 };
