// PIXO's face, drawn on a canvas that becomes the CRT screen texture.
// Eye maps are 5x5 pixel grids, the same maps as the design system's ScreenFace.

export type Mood =
  | "boot"
  | "idle"
  | "happy"
  | "blink"
  | "thinking"
  | "error"
  | "sleep"
  | "drowsy"
  | "surprised"
  | "embarrassed"
  | "proud"
  | "wink"
  | "excited"
  | "blank";

export type Face = Exclude<Mood, "boot" | "blank">;

/** One map for both eyes, or [left, right] when the eyes differ (wink). */
type EyeMap = string[] | [string[], string[]];

export const EYES: Record<Face, EyeMap> = {
  idle: [".###.", "#####", "#####", "#####", ".###."],
  happy: [".....", ".###.", "#...#", ".....", "....."],
  blink: [".....", ".....", "#####", ".....", "....."],
  thinking: ["..###", "..###", ".....", ".....", "....."],
  error: ["#...#", ".#.#.", "..#..", ".#.#.", "#...#"],
  // half-open, heavy lids
  drowsy: [".....", ".....", "#####", "#####", ".###."],
  // closed eyes, drooping
  sleep: [".....", ".....", ".....", "#...#", ".###."],
  // wide open rings
  surprised: [".###.", "#...#", "#...#", "#...#", ".###."],
  // looking down and away (blush is drawn under the eyes)
  embarrassed: [".....", ".....", "...##", "...##", "....."],
  // flat, confident half-lids
  proud: [".....", "#####", "#####", ".....", "....."],
  // left eye open, right eye a closed ^
  wink: [
    [".###.", "#####", "#####", "#####", ".###."],
    [".....", ".###.", "#...#", ".....", "....."],
  ],
  // sparkly stars
  excited: ["..#..", "#####", ".###.", ".#.#.", "#...#"],
};

/** Faces that get pink blush pixels under the eyes. */
export const BLUSH: Partial<Record<Face, boolean>> = { embarrassed: true };

export function eyePair(face: Face): [string[], string[]] {
  const m = EYES[face];
  return Array.isArray(m[0]) ? (m as [string[], string[]]) : [m as string[], m as string[]];
}

export const SCREEN_W = 320;
export const SCREEN_H = 240;

const GLASS = "#0a1428"; // tube-900
const PHOSPHOR = "#4da3ff"; // phosphor-400
const BLUSH_INK = "#ff6b8b"; // chapter-social
const SCANLINE = "rgba(5, 11, 24, 0.55)"; // scanline

export function drawFace(
  ctx: CanvasRenderingContext2D,
  mood: Mood,
  opts: { text?: string; caret?: boolean; flicker?: number; screenFont?: string; zz?: number } = {}
) {
  const { text = "BOOTING", caret = true, flicker = 1, screenFont = "monospace", zz = 0 } = opts;
  ctx.save();
  ctx.fillStyle = GLASS;
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

  ctx.globalAlpha = flicker;
  ctx.shadowColor = PHOSPHOR;
  ctx.shadowBlur = 22;
  ctx.fillStyle = PHOSPHOR;

  if (mood === "boot") {
    ctx.font = `80px ${screenFont}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text + (caret ? "_" : " "), SCREEN_W / 2, SCREEN_H / 2 + 4);
  } else if (mood !== "blank") {
    const u = 17;
    const x0 = (SCREEN_W - 15 * u) / 2;
    const y0 = (SCREEN_H - 5 * u) / 2;
    eyePair(mood).forEach((map, e) => {
      const ox = e * 10 * u;
      map.forEach((row, y) =>
        row.split("").forEach((c, x) => {
          if (c === "#") ctx.fillRect(x0 + ox + x * u, y0 + y * u, u - 1.5, u - 1.5);
        })
      );
    });
    if (BLUSH[mood]) {
      ctx.fillStyle = BLUSH_INK;
      ctx.shadowColor = BLUSH_INK;
      for (const ox of [0, 10 * u]) {
        for (let i = 0; i < 3; i++) ctx.fillRect(x0 + ox + (i + 1) * u, y0 + 5.6 * u, u - 4, u * 0.5);
      }
    }
    if (mood === "sleep") {
      // three z's drifting up and fading, phase 0..1
      ctx.textAlign = "center";
      for (let i = 0; i < 3; i++) {
        const ph = (zz + i / 3) % 1;
        ctx.globalAlpha = Math.min(1, flicker * 1.8) * Math.sin(ph * Math.PI);
        ctx.font = `${34 + i * 12}px ${screenFont}`;
        ctx.fillText(i === 2 ? "Z" : "z", 222 + i * 22 + ph * 14, 96 - ph * 66 - i * 8);
      }
    }
  }
  ctx.restore();

  // scanlines
  ctx.fillStyle = SCANLINE;
  for (let y = 0; y < SCREEN_H; y += 4) ctx.fillRect(0, y + 2, SCREEN_W, 2);

  // tube vignette
  const g = ctx.createRadialGradient(SCREEN_W / 2, SCREEN_H / 2, SCREEN_H * 0.3, SCREEN_W / 2, SCREEN_H / 2, SCREEN_W * 0.62);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(0,0,0,0.55)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
}
