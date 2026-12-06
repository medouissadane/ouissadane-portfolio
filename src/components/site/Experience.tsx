"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Html, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { Pixo, PixoRig, SCREEN_CENTER } from "@/components/pixo/Pixo";
import { PixoReflection } from "@/components/pixo/PixoReflection";
import { BubbleState, SpeechBubble3D } from "@/components/pixo/SpeechBubble3D";
import { POSTER_WALL, Project, projectsFor } from "@/content/projects";
import { BrandingRoom } from "./BrandingRoom";
import { TubeHome } from "./TubeHome";
import { useSectionStops } from "./useSectionStops";
import { THUMBNAILS } from "@/content/thumbnails";
import { PrintWall } from "./PrintWall";
import { WebDesk, type WebDeskHandle } from "./WebDesk";
import { GlassPaint, type GlassPaintState } from "../pixo/GlassPaint";
import type { Mood } from "@/components/pixo/faces";
import { SNORE_SRC, VOICE_SRC, WELCOME } from "@/content/script";
import { ScreenScroll } from "./ScreenScroll";
import { ScreenTalk } from "./ScreenTalk";
import { ContactPanel, ContactScreen, useContactChat } from "./ContactChat";
import { AboutPanel } from "./AboutSection";
import { Loader } from "./Loader";
import { ABOUT_LINES } from "@/content/about";

/**
 * The opening of the site, all on PIXO's face:
 *  sleep   close-up on PIXO napping (z's, closed eyes, head down)
 *  wake    he stirs, half opens his eyes, dozes off again, then lifts his head
 *  talk    he types his welcome on his screen (src/content/script.ts)
 *  reveal  the screen turns into the hero broadcast, "PIXO TV"
 *  live    scrolling pulls the camera back to show all of PIXO, who asks you to follow
 *  about   CH 00, "Meet my human": PIXO steps aside, happy, and the profile, numbers, story and tools about his
 *          human come out of his screen one by one
 *
 * Then, still in the same sticky scene, the scroll continues:
 *  walk    PIXO turns and walks to the amber drafting-table corner (the camera follows, the studio slides by,
 *          the amber lamp comes on and he pulls out his pen)
 *  room    CH 01 Branding: the drafting table with the projects as paper sheets; PIXO comments on the one you point at
 *  phone   the papers fly off, PIXO turns to you, swaps the pen for his phone and holds it up; the phone grows
 *          out of his hand until it fills the screen
 *  feed    CH 02 Thumbnails: that phone grows into "PIXO Tube", a YouTube-like home page; the scroll scrolls its grid
 *  wipe    the phone shrinks back into his hand, he takes the paint roller and walks across the screen,
 *          painting the wall mint behind him
 *  wall    CH 03 Posters & Print: the wall pans sideways and each poster is pasted as it passes PIXO
 *  delete  CH 04 Web & UI: PIXO deletes the wall, then his desktop of websites, one window at a time
 *  contact CH 05: the windows close into the dock, PIXO puts the keyboard away, walks to the middle and the camera
 *          comes back onto his screen, like at the start: he asks his questions there, the answers go under it
 */
type Phase = "sleep" | "wake" | "talk" | "reveal" | "live";

const SLEEP_MS = 2000; // napping on screen before he stirs
// He wakes up once: eyes half open, a blink, then fully awake.
const STIR: [number, Mood][] = [
  [0, "drowsy"], // eyes half open
  [1100, "blink"],
  [1300, "idle"], // awake
];
const LIFT_AT = 300; // the head lifts slowly as he opens his eyes
const TALK_AT = 2400; // after waking starts
const REVEAL_MS = 1200;
const TV_Z: [number, number] = [5, 0];
const FOLLOW_LINES = ["Hi! I'm PIXO.", "First, meet my human."];
const ROOM_LINES = ["My human's branding desk.", "Point at a sheet!"];
const BRAND_PROJECTS = projectsFor("brand");
const ALL_POSTERS = projectsFor("print");
// the wall shows a few (POSTER_WALL); "See all" opens every poster
const PRINT_POSTERS = POSTER_WALL.map((id) => ALL_POSTERS.find((p) => p.id === id)).filter((p): p is Project => !!p);
const WEB_SITES = projectsFor("web");
const DELETE_LINES = ["Ctrl + A…", "DELETE!"];
const WEB_LINES = ["Deleted. Rebuilt.", "Click a window!"];
const WALL_LINES = ["Fresh paint!", "Point at a poster."];
const CONTACT_LINES = ["Closing my windows…", "Now, let's talk!"];

// scroll lengths of each part, in viewport heights (vh)
/** how slow the whole site scrolls: every part below is this many times longer (1 = the old pace) */
const PACE = 1.5;
const HERO_VH = 160 * PACE;
/** CH 00, "Meet my human", right after the hero (the scroll after it is shifted by this much) */
const ABOUT_VH = 280 * PACE;
const WALK_VH = 110 * PACE;
const ROOM_VH = 180 * PACE;
const PHONE_VH = 100 * PACE;
/** CH 02: the PIXO Tube home page, its grid of thumbnails scrolled by the page scroll */
// Its length follows the real grid on this screen (measured once mounted and on resize, see FEED_RATE),
// so the thumbnails move at the same calm pace on a laptop (4 columns) and on a phone (2 columns).
// Before the first measure: a guess for rows of 4.
let FEED_VH = (60 + 25 * Math.ceil(THUMBNAILS.length / 4)) * PACE;
/** scroll needed per px of grid: 1.6 → the grid moves ~0.78 px per px scrolled, all the way (higher = calmer) */
const FEED_RATE = 1.6;
/** the grid moves between these points of CH 02 (before: the window settles; after: a last look) */
const FEED_FROM = 0.12;
const FEED_TO = 0.92;
/** the shortest CH 02 can be (a chip with a few thumbnails): just a short stop on the open window */
const FEED_MIN_VH = 50 * PACE;
const WIPE_VH = 200 * PACE;
const WALL_VH = 240 * PACE;
const DEL_VH = 130 * PACE;
const WEB_VH = (90 * WEB_SITES.length + 30) * PACE;
const CONTACT_VH = 170 * PACE;
/** CH 05: the chat is on from here (contact progress) */
const CHAT_ON = 0.86;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** CH 00: when each card comes out of PIXO's screen (about progress), and when they all go back in */
const ABOUT_IN = [0.18, 0.32, 0.48, 0.64] as const;
const ABOUT_OUT = 0.82;

/** CH 03: the part of the wipe where the roller is pressed on the glass */
const PAINT = [0.22, 0.8] as const;
/** after the painting: he steps back and the camera pulls back to the wall */
const BACK = [0.88, 1] as const;
/** on each stroke the pole roller goes from low in front of him (LO) to over his head (HI): his arm's angle */
const STROKE_LO = 1.0;
const STROKE_HI = 2.5;

/**
 * How PIXO paints the screen's glass: he walks up close to the camera and rolls vertical strokes from the left
 * edge of the screen to the right edge, ending where the poster wall starts.
 */
function paintPlan(aspect: number, fov: number) {
  const narrow = aspect < 1.1;
  const z = 0.8; // where he stands to paint
  const glassZ = z + 1.1; // about where the pole roller is
  const h = 2.5; // the view's height at the glass: his strokes reach from the floor to over his head
  const d = h / (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2))); // camera to glass
  const w = h * aspect;
  const off = 0.64; // the roller is this far to the right of his centre
  const end = narrow ? 0.35 : 2.4;
  const cx = end + off - w / 2 - 0.2;
  const cy = 1.08;
  return {
    z,
    xs: cx - w / 2 - off - 0.2,
    xe: end,
    strokes: Math.max(2, Math.ceil((w + 0.4) / 0.55)) + 1,
    camPos: new THREE.Vector3(cx, cy, glassZ + d),
    camLook: new THREE.Vector3(cx, cy, 0),
  };
}

/**
 * Where PIXO stands by the poster wall: on the floor in front of it, at the right of the screen, out of the
 * posters' way (they are pasted only to his left). In world units, before the sideways pan.
 */
function wallSpot(aspect: number, fov: number) {
  const narrow = aspect < 1.1;
  const z = narrow ? 1.2 : 1.4;
  const camZ = narrow ? 13 : 8.6;
  const w = 2 * (camZ - z) * Math.tan(THREE.MathUtils.degToRad(fov / 2)) * aspect;
  const frac = narrow ? 0.8 : 0.84; // his centre, across the screen
  return { x: (frac - 0.5) * w - 0.1, z };
}

/** phones, CH 04: where the camera goes (far and high), so PIXO is small at the bottom of the screen */
const PHONE_WEB = { camZ: 20, y: 4.9 };

/**
 * CH 05: the camera close on PIXO's screen (he stands in the middle, at depth z), high in the view so the answers
 * fit under it. Returns where the screen ends, as a share of the view's height.
 */
function contactView(aspect: number, fov: number, heightPx: number, z: number) {
  const narrow = aspect < 1.1;
  const t = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  const frac = narrow ? 0.4 : 0.5; // at most this share of the view's height
  const d = Math.max(1.0 / (frac * 2 * t), 1.3 / ((narrow ? 0.94 : 0.9) * 2 * t * aspect)); // the bezel is 1.3 x 1.0
  const h = 2 * d * t;
  const share = 1.0 / h;
  const top = (narrow ? 68 : 84) / heightPx; // under the top bar
  const center = narrow ? top + share / 2 + 0.02 : Math.max(0.36, top + share / 2 + 0.01);
  const y = SCREEN_CENTER.y - (0.5 - center) * h;
  return { pos: new THREE.Vector3(0, y, z + SCREEN_CENTER.z + d), look: new THREE.Vector3(0, y, z), bottom: center + share / 2 };
}

type Shared = {
  phase: Phase;
  /** hero pull-back, walk and room progress, each 0..1 */
  p: number;
  w: number;
  r: number;
  f: number;
  q: number;
  k: number;
  u: number;
  /** CH 04: the DELETE (d) and the desktop of websites (v), each 0..1 */
  d: number;
  v: number;
  /** CH 05: the contact, 0..1 */
  c: number;
  /** CH 00: meet my human, 0..1 */
  a: number;
  /** where PIXO's roller is on screen, in px (the posters are pasted there) */
  roller?: number;
  revealStart: number;
  reduced: boolean;
  lifted: boolean;
};

/** Moves the camera for each phase and fades the broadcast. */
function CameraRig({
  shared,
  tv,
  rig,
  bg,
  pointer,
  bubble,
  amber,
  pink,
  social,
  mint,
  print,
  glass,
  contact,
  about,
}: {
  shared: React.RefObject<Shared>;
  tv: React.RefObject<HTMLDivElement | null>;
  rig: React.RefObject<PixoRig>;
  bg: React.RefObject<HTMLDivElement | null>;
  pointer: React.RefObject<{ x: number; y: number }>;
  bubble: React.RefObject<BubbleState>;
  amber: React.RefObject<THREE.PointLight | null>;
  pink: React.RefObject<THREE.PointLight | null>;
  social: React.RefObject<HTMLDivElement | null>;
  mint: React.RefObject<THREE.PointLight | null>;
  print: React.RefObject<HTMLDivElement | null>;
  glass: React.RefObject<GlassPaintState>;
  contact: React.RefObject<HTMLDivElement | null>;
  about: React.RefObject<HTMLDivElement | null>;
}) {
  const rollerWorld = useMemo(() => new THREE.Vector3(), []);
  const { gl } = useThree();
  const phoneWorld = useMemo(() => new THREE.Vector3(), []);
  const drift = useRef({ x: 0, y: 0 });
  const lastX = useRef(0);
  const gait = useRef(0);
  const stepHold = useRef(0);
  const { camera, size } = useThree();
  const look = useRef(new THREE.Vector3(0, SCREEN_CENTER.y, 0));
  const v = useMemo(() => ({ pos: new THREE.Vector3(), look: new THREE.Vector3(), far: new THREE.Vector3(), close: new THREE.Vector3() }), []);
  const placed = useRef(false);

  useFrame((_, dt) => {
    const s = shared.current;
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / size.height;

    // distance at which the whole bezel (1.3 x 1.0) fits the viewport
    const vf = THREE.MathUtils.degToRad(cam.fov);
    const hf = 2 * Math.atan(Math.tan(vf / 2) * aspect);
    const d = Math.max(0.65 / Math.tan(hf / 2), 0.5 / Math.tan(vf / 2)) * 1.13;
    v.close.set(0, SCREEN_CENTER.y, SCREEN_CENTER.z + d);
    const farZ = aspect < 1.1 ? 6.0 + (1.1 - aspect) * 4.2 : 6.0;
    v.far.set(0, 1.25, farZ);

    const asleep = s.phase === "sleep" || (s.phase === "wake" && !s.lifted);
    let k = 3;
    if (asleep) {
      // close on his face, a little to the side and above, looking down at the drooping head
      v.pos.set(0.18, SCREEN_CENTER.y + 0.12, SCREEN_CENTER.z + d * 1.2);
      v.look.set(0, SCREEN_CENTER.y - 0.12, 0);
      k = 1.2;
    } else if (s.phase !== "live") {
      v.pos.copy(v.close);
      v.look.set(0, SCREEN_CENTER.y, 0);
      k = s.phase === "wake" ? 1.1 : 2.4;
    } else {
      const q = smooth(0, 1, s.p);
      v.pos.lerpVectors(v.close, v.far, q);
      v.look.set(0, THREE.MathUtils.lerp(SCREEN_CENTER.y, aspect < 1.1 ? 1.12 : 0.95, q), 0); // tall screens: PIXO sits lower, under the bubble
      // walk to the drafting table: the camera follows PIXO and frames him on the left (desktop) or on top (phone)
      // CH 00: the camera moves aside so his human's cards fit next to him (phones: under him), and back
      if (s.a > 0 && s.a < 1) {
        const m = smooth(0.03, 0.2, s.a) * (1 - smooth(0.86, 1, s.a));
        if (aspect < 1.1) {
          v.pos.lerp(new THREE.Vector3(0, 1.6, farZ + 2.6), m);
          v.look.lerp(new THREE.Vector3(0, 0.1, 0), m);
        } else {
          // a little further back and higher than the hero's end: his bubble fits over his head, under the top bar
          const dist = farZ + 0.6;
          const shift = -0.2 * 2 * dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * aspect; // PIXO at 70% across
          v.pos.lerp(new THREE.Vector3(shift, 1.85, dist), m);
          v.look.lerp(new THREE.Vector3(shift, 1.7, 0), m);
        }
      }
      if (s.w > 0) {
        const m = smooth(0, 1, s.w);
        const narrow = aspect < 1.1;
        // phones: PIXO and his bubble fit in the top half, the table takes the bottom half
        const roomPos = narrow ? new THREE.Vector3(-1.0, 0.6, 12.5) : new THREE.Vector3(-0.85, 1.7, 6.9);
        const roomLook = narrow ? new THREE.Vector3(-1.0, -0.2, 0) : new THREE.Vector3(-0.85, 1.55, 0); // headroom for his bubble, room on the left for it
        v.pos.lerp(roomPos, m);
        v.look.lerp(roomLook, m);
      }
      // into his phone: the camera moves in on the phone he holds up
      if (s.f > 0) {
        const n = smooth(0.22, 1, s.f);
        const px = (rig.current.x ?? 0) + 0.7;
        v.pos.lerp(new THREE.Vector3(px, 1.18, 0.54 + (aspect < 1.1 ? 2.4 : 1.7)), n);
        v.look.lerp(new THREE.Vector3(px, 1.1, 0.54), n);
      }
      // out of the phone: close on PIXO painting the screen's glass, then back to the wall, then along it
      if (s.k > 0) {
        const plan = paintPlan(aspect, cam.fov);
        const along = 0; // along the wall the camera stays put: only the posters move
        const wallPos = aspect < 1.1 ? new THREE.Vector3(along, 1.9, 13) : new THREE.Vector3(along, 1.8, 8.6);
        const wallLook = aspect < 1.1 ? new THREE.Vector3(along, 1.9, 0) : new THREE.Vector3(along, 1.6, 0);
        const back = smooth(BACK[0], BACK[1], s.k);
        const o = smooth(0, PAINT[0], s.k);
        if (aspect < 1.1 && s.d > 0) {
          // phones, CH 04: the camera steps back and up, so PIXO stands small at the bottom, under the desktop
          const m = smooth(0.6, 0.95, s.d);
          wallPos.lerp(new THREE.Vector3(0, PHONE_WEB.y, PHONE_WEB.camZ), m);
          wallLook.lerp(new THREE.Vector3(0, PHONE_WEB.y, 0), m);
        }
        v.pos.lerp(plan.camPos.lerp(wallPos, back), o);
        v.look.lerp(plan.camLook.lerp(wallLook, back), o);
      }
      // CH 05: back onto his screen, like at the start
      if (s.c > 0) {
        const cv = contactView(aspect, cam.fov, size.height, rig.current.z ?? 0);
        const m = smooth(0.4, 0.88, s.c);
        v.pos.lerp(cv.pos, m);
        v.look.lerp(cv.look, m);
        contact.current?.style.setProperty("--ctop", (cv.bottom * size.height).toFixed(1));
      }
      k = 7;
    }
    if (s.reduced || !placed.current) k = 1000; // first frame: start in place
    placed.current = true;
    const a = 1 - Math.exp(-dt * k);
    cam.position.lerp(v.pos, a);
    look.current.lerp(v.look, a);
    cam.lookAt(look.current);

    // broadcast opacity: in during the reveal, out as the camera pulls back
    let o = 0;
    if (s.phase === "reveal") o = s.reduced ? 1 : smooth(0, 1, (performance.now() - s.revealStart) / REVEAL_MS);
    if (s.phase === "live") o = 1 - smooth(0.32, 0.5, s.p);
    if (tv.current) {
      tv.current.style.opacity = String(o);
      tv.current.style.pointerEvents = o > 0.6 ? "auto" : "none";
      tv.current.classList.toggle("on", o > 0.2);
    }

    rig.current.sleep = asleep;
    rig.current.still = s.phase !== "live" || s.p < 0.5;
    rig.current.follow = s.phase === "live" && s.p > 0.5 && !(s.a > 0.03 && s.a < 0.97); // CH 00: he faces you, his screen is on air
    // PIXO walks left to the table, facing where he goes, then turns toward the table
    const narrowView = aspect < 1.1;
    const targetX = THREE.MathUtils.lerp(0, narrowView ? -1.0 : -2.6, smooth(0.06, 0.92, s.w));
    let walkX = targetX;
    let walkZ = 0;
    const plan = paintPlan(aspect, cam.fov);
    const paintT = clamp01((s.k - PAINT[0]) / (PAINT[1] - PAINT[0]));
    const back = smooth(BACK[0], BACK[1], s.k);
    if (s.k > 0) {
      // walks up to the glass, rolls across it, then steps back to the wall
      const app = smooth(0.04, PAINT[0], s.k);
      let x = THREE.MathUtils.lerp(targetX, plan.xs, app);
      let z = THREE.MathUtils.lerp(0, plan.z, app);
      if (s.k > PAINT[0]) {
        // a stroke up and back down in place, then a side step at the bottom to the next strip (strips overlap)
        const n = plan.strokes;
        const c = Math.min(n - 1e-6, paintT * n);
        const i = Math.floor(c);
        const step = (i + smooth(0.82, 1, c - i)) / (n - 1);
        x = THREE.MathUtils.lerp(plan.xs, plan.xe, Math.min(1, step));
      }
      const spot = wallSpot(aspect, cam.fov);
      x = THREE.MathUtils.lerp(x, spot.x, back);
      z = THREE.MathUtils.lerp(z, spot.z, back);
      if (narrowView && s.d > 0) {
        // phones, CH 04: he walks to the bottom right corner, out of the desktop's way
        const w = 2 * (PHONE_WEB.camZ - spot.z) * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * aspect;
        x = THREE.MathUtils.lerp(x, 0.34 * w, smooth(0.6, 0.95, s.d)); // right of the phone-shaped desktop
      }
      walkX = x; // he stands still by the wall and watches the posters go by
      walkZ = z;
      // CH 05: he walks to the middle of the screen
      if (s.c > 0) walkX = THREE.MathUtils.lerp(walkX, 0, smooth(0.14, 0.48, s.c));
    }
    rig.current.x = walkX;
    rig.current.z = walkZ;
    let yaw = 0;
    if (s.w > 0 && s.w < 0.97) yaw = s.w < 0.1 ? THREE.MathUtils.lerp(0, -1.3, s.w / 0.1) : s.w < 0.85 ? -1.3 : THREE.MathUtils.lerp(-1.3, narrowView ? 0 : 0.45, (s.w - 0.85) / 0.12);
    else if (s.w >= 0.97) yaw = narrowView ? 0 : 0.45;
    if (s.f > 0) yaw = THREE.MathUtils.lerp(yaw, 0, smooth(0, 0.2, s.f));
    if (s.k > 0) {
      // turns to walk up to the glass, faces you to paint it, turns right to the wall, faces you a little along it
      const dir = Math.atan2(plan.xs - targetX, plan.z);
      if (s.k < PAINT[0]) yaw = s.k < 0.06 ? THREE.MathUtils.lerp(0, dir, s.k / 0.06) : THREE.MathUtils.lerp(dir, 0, smooth(PAINT[0] - 0.06, PAINT[0], s.k));
      else yaw = THREE.MathUtils.lerp(0, -0.55, back); // turns to look at the posters on his left
      if (s.u > 0) yaw = -0.55;
      // CH 05: turns left, walks to the middle, then turns to you
      if (s.c > 0) {
        yaw = THREE.MathUtils.lerp(yaw, -Math.PI / 2, smooth(0.1, 0.16, s.c));
        yaw = THREE.MathUtils.lerp(yaw, 0, smooth(0.44, 0.56, s.c));
      }
    }
    rig.current.yaw = yaw;
    // the roller: up to the glass, then up and down strokes, then back to his side
    // the pole comes out as he walks up to the glass, and goes back in as he steps back to the wall
    rig.current.pole = s.k > 0 && s.u === 0 ? smooth(0.08, PAINT[0] - 0.03, s.k) * (1 - smooth(BACK[0], BACK[1] - 0.03, s.k)) : 0;
    rig.current.poleAngle = s.k > PAINT[0] ? STROKE_LO + (STROKE_HI - STROKE_LO) * (0.5 - 0.5 * Math.cos(Math.PI * 2 * plan.strokes * paintT)) : STROKE_LO;
    rig.current.raise = smooth(0.18, 0.42, s.f) * (1 - smooth(0.02, 0.1, s.k)) + (s.k > 0 ? smooth(BACK[0], BACK[1], s.k) * 0.45 * (1 - smooth(0.02, 0.1, s.d)) : 0);
    const gs = glass.current;
    gs.on = s.k >= PAINT[0] - 0.004 && s.k <= PAINT[1];
    gs.clear = s.k < PAINT[0] - 0.02;
    gs.flood = smooth(PAINT[1], BACK[0], s.k);
    gs.fade = s.u > 0 ? 1 : smooth(BACK[0] + 0.02, BACK[1] - 0.02, s.k);
    // legs move only while he actually moves (i.e. while you scroll)
    const speed = Math.abs(walkX - lastX.current) / Math.max(dt, 1e-3);
    lastX.current = walkX;
    if (speed > 0.05) stepHold.current = 0.45; // keep stepping a moment after each scroll tick
    stepHold.current = Math.max(0, stepHold.current - dt);
    const gaitTarget = stepHold.current > 0 ? 1 : 0;
    gait.current += (gaitTarget - gait.current) * (1 - Math.exp(-dt * 8));
    rig.current.walk = gait.current;
    // no floating while he walks or stands in a room: his feet stay on the floor
    if (s.w > 0.02) rig.current.still = true;

    const inRoom = s.w > 0.9 && s.f < 0.05;
    const inWall = s.u > 0.04;
    bubble.current.show = ((s.phase === "live" && s.p > 0.55 && s.w < 0.05) || inRoom || inWall) && s.c < 0.36;
    bubble.current.p = s.p;
    bubble.current.x = walkX;
    bubble.current.z = walkZ;
    bubble.current.above = s.w > 0.5 || (s.a > 0.1 && s.a < 0.9); // CH 00: beside his head, by the cards
    bubble.current.left = aspect < 1.1 && s.d > 0.6; // phones, CH 04: he stands at the right edge

    if (amber.current) amber.current.intensity = smooth(0.3, 0.9, s.w) * 6 * (1 - smooth(0, 0.3, s.f));
    if (pink.current) pink.current.intensity = smooth(0.1, 0.5, s.f) * 7;

    if (mint.current) {
      // the print corner's mint light turns blue with the blueprint
      mint.current.intensity = smooth(0.1, 0.4, s.k) * 6;
      mint.current.color.set("#3ee0c0").lerp(new THREE.Color("#4da3ff"), smooth(0.3, 0.8, s.d));
    }

    // where his phone is on screen, so the TV can grow out of it (and shrinks back into it)
    const g = smooth(0.45, 1, s.f) * (1 - smooth(0, 0.08, s.k));
    const so = social.current;
    if (so) {
      phoneWorld.set((rig.current.x ?? 0) + 0.7, 1.1, 0.54).project(cam);
      so.style.setProperty("--hx", (((phoneWorld.x + 1) / 2) * size.width).toFixed(1));
      so.style.setProperty("--hy", (((1 - phoneWorld.y) / 2) * size.height).toFixed(1));
      so.style.setProperty("--g", g.toFixed(3));
      so.dataset.active = g > 0.9 ? "1" : "0";
    }
    // the studio fades behind the phone
    gl.domElement.style.opacity = String(1 - g * 0.8);

    // the paint follows his roller across the screen, then covers the rest of the wall
    const pr = print.current;
    if (pr) {
      // the posters are pasted only to the left of PIXO, so they never pass behind him
      rollerWorld.set(walkX - (aspect < 1.1 ? 0.72 : 0.95), 1.6, walkZ).project(cam);
      s.roller = ((rollerWorld.x + 1) / 2) * size.width - 16;
      // the wall behind is painted the moment the glass is fully covered, so the glass can fade onto it
      const edge = s.k >= BACK[0] || s.u > 0 ? size.width + 40 : 0;
      pr.style.setProperty("--edge", Math.max(0, edge).toFixed(1));
      // where the 3D floor meets the wall, so the painted wall stops there and PIXO stands on a floor
      rollerWorld.set(walkX, 0, -0.6).project(cam);
      pr.style.setProperty("--floor", (((1 - rollerWorld.y) / 2) * size.height).toFixed(1));
    }

    // CH 00: where his screen is, so the cards come out of it; phones: where his feet are, the cards go under them
    const ab = about.current;
    if (ab && s.a > 0 && s.a < 1) {
      phoneWorld.set(walkX, SCREEN_CENTER.y, SCREEN_CENTER.z).project(cam);
      ab.style.setProperty("--sx", (((phoneWorld.x + 1) / 2) * size.width).toFixed(1));
      ab.style.setProperty("--sy", (((1 - phoneWorld.y) / 2) * size.height).toFixed(1));
      phoneWorld.set(walkX, -0.05, 0.3).project(cam);
      ab.style.setProperty("--atop", (((1 - phoneWorld.y) / 2) * size.height).toFixed(1));
      // where each card ends up (its centre), so it can fly there from his screen
      const cr = ab.querySelector<HTMLElement>(".about-col")?.getBoundingClientRect();
      if (cr)
        ab.querySelectorAll<HTMLElement>(".about-card").forEach((card) => {
          card.style.setProperty("--cx", (cr.left + card.offsetLeft + card.offsetWidth / 2).toFixed(1));
          card.style.setProperty("--cy", (cr.top + card.offsetTop + card.offsetHeight / 2).toFixed(1));
        });
    }

    // studio background: parallax with the mouse, and depth of field (blurred while we are close to his face)
    const el = bg.current;
    if (el) {
      const kp = s.reduced ? 0 : 1 - Math.exp(-dt * 3);
      drift.current.x += (pointer.current.x - drift.current.x) * kp;
      drift.current.y += (pointer.current.y - drift.current.y) * kp;
      el.style.setProperty("--px", (drift.current.x * -14).toFixed(2) + "px");
      el.style.setProperty("--py", (drift.current.y * 9).toFixed(2) + "px");
      const close = s.phase !== "live" || s.p < 0.45 || s.c > 0.6;
      el.dataset.depth = close ? "close" : s.w > 0.85 ? "room" : "far";
      el.style.setProperty("--walk", smooth(0, 1, s.w).toFixed(3));
      el.dataset.dim = asleep ? "1" : "0";
    }
  });
  return null;
}

export function Experience() {
  useSectionStops(); // fast scrolling stops at the start of each section
  const [phase, setPhase] = useState<Phase>("sleep");
  const [mood, setMood] = useState<Mood>("sleep");
  const [shown, setShown] = useState(false); // first frame rendered
  const [loaded, setLoaded] = useState(false); // the loading screen (ou. animation) is gone
  const started = shown && loaded; // the intro starts once the visitor can see it
  const loaderDone = useCallback(() => setLoaded(true), []);
  const [follow, setFollow] = useState(false);
  const [faceOn, setFaceOn] = useState(false);
  const [penOut, setPenOut] = useState(false); // PIXO pulled out his pen on the way to the table
  const [inRoom, setInRoom] = useState(false);
  const [hovered, setHovered] = useState<Project | null>(null);
  const [inPhone, setInPhone] = useState(false);
  const [inPrint, setInPrint] = useState(false); // PIXO holds the roller
  const [inWall, setInWall] = useState(false);
  const [webTool, setWebTool] = useState(false); // PIXO holds the keyboard
  const [deleting, setDeleting] = useState(false);
  const [inWeb, setInWeb] = useState(false);
  const [aboutOn, setAboutOn] = useState(false); // CH 00: PIXO presents his human, with a happy face
  const [aboutStage, setAboutStage] = useState<keyof typeof ABOUT_LINES | null>(null);
  const aboutRef = useRef<HTMLDivElement>(null);
  const [leaving, setLeaving] = useState(false); // CH 05: PIXO closes his windows
  const [inContact, setInContact] = useState(false); // CH 05: the chat is on his screen
  const chat = useContactChat();
  const contactRef = useRef<HTMLDivElement>(null);
  const [webIndex, setWebIndex] = useState(0);
  const [site, setSite] = useState<Project | null>(null);
  const [poster, setPoster] = useState<Project | null>(null);
  const [reduced, setReduced] = useState(false);
  // Sound is on by default. Browsers block audio until the visitor clicks or presses a key on the page,
  // so if playback is refused we wait for that first gesture ("blocked") and start right then.
  const [soundOn, setSoundOn] = useState(true);
  const [blocked, setBlocked] = useState(false);
  const voice = useRef<HTMLAudioElement>(null);
  const snore = useRef<HTMLAudioElement>(null);
  const snoreFade = useRef(0);

  const shared = useRef<Shared>({ phase: "sleep", p: 0, w: 0, r: 0, f: 0, q: 0, k: 0, u: 0, d: 0, v: 0, c: 0, a: 0, revealStart: 0, reduced: false, lifted: false });
  const rig = useRef<PixoRig>({ follow: false, still: true, sleep: true });
  const pointer = useRef({ x: 0, y: 0 });
  const studioBg = useRef<HTMLDivElement>(null);
  const bubbleState = useRef<BubbleState>({ show: false, p: 0 });
  const amberLight = useRef<THREE.PointLight>(null);
  const roomRef = useRef<HTMLDivElement>(null);
  const socialRef = useRef<HTMLDivElement>(null);
  const [feedVh, setFeedVh] = useState(FEED_VH);
  const pinkLight = useRef<THREE.PointLight>(null);
  const mintLight = useRef<THREE.PointLight>(null);
  const glass = useRef<GlassPaintState>({ on: false, clear: true, flood: 0, fade: 0 });
  const printRef = useRef<HTMLDivElement>(null);
  const webRef = useRef<WebDeskHandle>(null);
  const tv = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLElement>(null);
  // A fixed DOM target for drei <Html>. Without it, Html re-parents its layer when R3F connects
  // its events, and the old root unmounts late and wipes the new one (the screen goes empty).
  const htmlPortal = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  const go = useCallback((p: Phase) => {
    // never go back into the intro once it was skipped or finished
    const cur = shared.current.phase;
    if ((cur === "reveal" || cur === "live") && p !== "live") return;
    shared.current.phase = p;
    setPhase(p);
  }, []);

  // ---------- reduced motion, pointer, scroll
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    shared.current.reduced = mq.matches;
    setReduced(mq.matches);
    window.scrollTo(0, 0);

    const move = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", move);
    // the animations follow a smoothed copy of the scroll, so one wheel notch glides instead of jumping
    let smoothed: number | null = null;
    let snap = false;
    let raf = 0;
    let last = 0;
    const scroll = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const tick = (now: number) => {
      raf = 0;
      const el = track.current;
      if (!el) return;
      const target = -el.getBoundingClientRect().top / (window.innerHeight / 100); // scrolled, in vh
      const dt = last && now - last < 100 ? now - last : 16;
      last = now;
      // a far jump (a link) lands at once, and so does a chip's jump back to the grid's first row
      if (smoothed === null || snap || Math.abs(target - smoothed) > 400) smoothed = target;
      else smoothed += (target - smoothed) * (1 - Math.exp(-dt / 140));
      if (Math.abs(target - smoothed) < 0.02) smoothed = target;
      else raf = requestAnimationFrame(tick);
      snap = false;
      update(smoothed);
    };
    const update = (scrolled: number) => {
      // CH 00 sits between the hero and the walk: everything after it is measured as if it were not there
      const a = clamp01((scrolled - HERO_VH) / ABOUT_VH);
      const y = scrolled <= HERO_VH ? scrolled : Math.max(HERO_VH, scrolled - ABOUT_VH);
      shared.current.a = a;
      const on = a > 0 && a < 1;
      setAboutOn(a > 0.03 && a < 0.97);
      setAboutStage(!on ? null : a < ABOUT_IN[0] ? "tune" : a < ABOUT_IN[1] ? "profile" : a < ABOUT_IN[2] ? "stats" : a < ABOUT_IN[3] ? "story" : a < ABOUT_OUT ? "tools" : "out");
      const ab = aboutRef.current;
      if (ab) {
        const narrow = window.innerWidth / window.innerHeight < 1.1;
        ab.dataset.active = on && a > ABOUT_IN[0] && a < ABOUT_OUT + 0.04 ? "1" : "0";
        ab.inert = ab.dataset.active !== "1";
        ab.querySelectorAll<HTMLElement>(".about-card").forEach((card, k) => {
          const start = ABOUT_IN[k];
          // in: out of his screen; out (desktop): all back into it, the last one first; phones: each makes room for the next
          const back = smooth(ABOUT_OUT + (3 - k) * 0.015, ABOUT_OUT + 0.05 + (3 - k) * 0.015, a);
          const t = smooth(start, start + 0.09, a) * (narrow ? 1 : 1 - back);
          const o = narrow ? (k < 3 ? smooth(ABOUT_IN[k + 1], ABOUT_IN[k + 1] + 0.05, a) : smooth(ABOUT_OUT, ABOUT_OUT + 0.06, a)) : 0;
          card.style.setProperty("--t", t.toFixed(3));
          card.style.setProperty("--o", o.toFixed(3));
          card.style.visibility = t > 0.002 && o < 0.998 ? "" : "hidden"; // out of sight: no focus, no clicks
        });
        // the numbers count up
        const n = smooth(ABOUT_IN[1] + 0.03, ABOUT_IN[1] + 0.13, a);
        ab.querySelectorAll<HTMLElement>(".about-num").forEach((el) => {
          el.textContent = String(Math.round(Number(el.dataset.v) * n));
        });
      }
      const p = clamp01(y / HERO_VH);
      const w = clamp01((y - HERO_VH) / WALK_VH);
      const rr = clamp01((y - HERO_VH - WALK_VH) / ROOM_VH);
      const f = clamp01((y - HERO_VH - WALK_VH - ROOM_VH) / PHONE_VH);
      const q = clamp01((y - HERO_VH - WALK_VH - ROOM_VH - PHONE_VH) / FEED_VH);
      shared.current.p = p;
      shared.current.w = w;
      shared.current.r = rr;
      const before = HERO_VH + WALK_VH + ROOM_VH + PHONE_VH + FEED_VH;
      const k = clamp01((y - before) / WIPE_VH);
      const u = clamp01((y - before - WIPE_VH) / WALL_VH);
      shared.current.f = f;
      shared.current.q = q;
      shared.current.k = k;
      shared.current.u = u;
      setInPrint(k > 0.07);
      setInWall(u > 0.04);
      // CH 04: PIXO presses DELETE, the wall breaks into pixels; then his desktop of websites
      const afterWall = before + WIPE_VH + WALL_VH;
      const d = clamp01((y - afterWall) / DEL_VH);
      const v = clamp01((y - afterWall - DEL_VH) / WEB_VH);
      shared.current.d = d;
      shared.current.v = v;
      // CH 05: the contact
      const c = clamp01((y - afterWall - DEL_VH - WEB_VH) / CONTACT_VH);
      shared.current.c = c;
      setLeaving(c > 0.02);
      setInContact(c > CHAT_ON);
      const cp = contactRef.current;
      if (cp) {
        cp.style.setProperty("--cin", smooth(CHAT_ON - 0.04, 0.97, c).toFixed(3));
        cp.dataset.active = c > CHAT_ON ? "1" : "0";
        cp.inert = c <= CHAT_ON;
      }
      setWebTool(d > 0.08 && c < 0.1); // he puts the keyboard away
      setDeleting(d > 0.12 && d < 0.85);
      setInWeb(d > 0.85);
      const web = webRef.current;
      if (web?.el) {
        const floor = parseFloat(printRef.current?.style.getPropertyValue("--floor") || "") || window.innerHeight * 0.78;
        web.setDelete(clamp01((d - 0.16) / 0.6) * 1.15, floor);
        const wl = web.el;
        wl.style.setProperty("--din", clamp01((d - 0.72) / 0.28).toFixed(3));
        wl.style.setProperty("--floor", floor.toFixed(1));
        wl.style.setProperty("--area", (shared.current.roller ?? window.innerWidth * 0.72).toFixed(1));
        const live = d > 0.95 && c < 0.04;
        wl.dataset.active = live ? "1" : "0";
        wl.inert = !live;
        // each window: it slides up to the front, its site scrolls top to bottom, then the next one comes
        const n = WEB_SITES.length;
        const raw = v * n;
        const wi = Math.min(n - 1, Math.floor(raw));
        const wf = Math.min(1, raw - wi);
        const pos = Math.min(n - 1, wi + smooth(0.78, 1, wf));
        wl.querySelectorAll<HTMLElement>(".win-slot").forEach((sl, j) => {
          sl.style.setProperty("--d", (j - pos).toFixed(3));
          sl.style.setProperty("--s", (j < wi ? 1 : j === wi ? smooth(0.06, 0.74, wf) : 0).toFixed(3));
        });
        setWebIndex(Math.round(pos));
        // CH 05: the windows close into the dock, front one first, then the desktop and the blueprint go
        wl.querySelectorAll<HTMLElement>(".win-slot").forEach((sl, j) => {
          const r = n - 1 - j;
          sl.style.setProperty("--m", smooth(0.02 + r * 0.05, 0.12 + r * 0.05, c).toFixed(3));
        });
        wl.style.setProperty("--dout", smooth(0.22, 0.34, c).toFixed(3));
        wl.style.setProperty("--wout", smooth(0.3, 0.56, c).toFixed(3));
        wl.style.visibility = c >= 0.56 ? "hidden" : "";
      }
      // the poster wall is gone once the blueprint covers it
      if (printRef.current) printRef.current.style.visibility = d > 0.8 ? "hidden" : "";
      // the wall: pans sideways; each poster is pasted as it passes PIXO's roller
      const pr = printRef.current;
      if (pr) {
        const vw = window.innerWidth;
        const tall = vw / window.innerHeight < 1;
        pr.style.setProperty("--win", clamp01((k - 0.9) / 0.1).toFixed(3));
        pr.dataset.active = u > 0.02 ? "1" : "0";
        pr.inert = u <= 0.02; // no keyboard focus on posters that are not on screen yet
        const row = pr.querySelector<HTMLElement>(".wall-row");
        if (row) {
          const pasteLine = shared.current.roller ?? vw * (tall ? 0.72 : 0.76);
          const rowX = THREE.MathUtils.lerp(vw * 1.02, pasteLine - 12 - row.scrollWidth, u); // ends with the last poster fully pasted
          pr.style.setProperty("--rowx", rowX.toFixed(1));
          row.querySelectorAll<HTMLElement>(".poster-slot").forEach((sl) => {
            const left = rowX + sl.offsetLeft;
            sl.style.setProperty("--paste", clamp01((pasteLine - left) / sl.offsetWidth).toFixed(3));
          });
        }
      }
      setInPhone(f > 0.18);
      // PIXO Tube: once the window is open, the page scroll scrolls its grid of thumbnails
      const feed = socialRef.current?.querySelector<HTMLElement>(".yt-feed");
      if (feed) {
        const max = Math.max(0, feed.scrollHeight - (feed.parentElement?.clientHeight ?? 0));
        // at an even speed, like a normal page (an eased start felt heavy on the short grid of one chip)
        feed.style.transform = `translateY(${(-max * clamp01((q - FEED_FROM) / (FEED_TO - FEED_FROM))).toFixed(1)}px)`;
      }
      setFollow(p > 0.55 && a < 0.03);
      setFaceOn(p > 0.38);
      setPenOut(w > 0.45);
      setInRoom(w > 0.9);
      // the room slides in at the end of the walk; the sheets are dealt one by one
      const room = roomRef.current;
      if (room) {
        // in at the end of the walk, out as PIXO reaches for his phone
        const rin = Math.min(clamp01((w - 0.75) / 0.17), 1 - clamp01(f / 0.22));
        room.style.setProperty("--rin", rin.toFixed(3));
        room.dataset.active = rin > 0.5 ? "1" : "0";
        const sheets = room.querySelectorAll<HTMLElement>(".sheet-slot");
        // more sheets, dealt a little faster: all are down by the same point of the room
        const step = Math.min(0.1, 0.4 / Math.max(1, sheets.length - 1));
        sheets.forEach((sh, i) => {
          sh.style.setProperty("--t", clamp01((rr + 0.12 - i * step) / 0.2).toFixed(3));
        });
      }
    };
    window.addEventListener("scroll", scroll, { passive: true });

    // CH 02's length from the grid as laid out on this screen
    let first = true;
    const measure = () => {
      const feed = socialRef.current?.querySelector<HTMLElement>(".yt-feed");
      if (!feed) return;
      // the grid shown now (all, or one chip's): a short grid makes a short section, so it scrolls as fast as "All"
      const max = Math.max(0, feed.scrollHeight - (feed.parentElement?.clientHeight ?? 0));
      const next = Math.round(Math.max(FEED_MIN_VH, ((FEED_RATE * max) / window.innerHeight) * 100));
      if (Math.abs(next - FEED_VH) > 2) {
        FEED_VH = next;
        setFeedVh(next);
        // the page got longer or shorter: a link like #web must land on its part again
        if (first && location.hash) requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
      }
      first = false;
      window.dispatchEvent(new Event("scroll"));
    };
    // measure as soon as the grid is there, and again whenever its size changes (fonts, rotation)
    const ro = new ResizeObserver(measure);
    let wait = 0;
    const attach = () => {
      const feed = socialRef.current?.querySelector(".yt-feed");
      if (feed) ro.observe(feed);
      else wait = window.setTimeout(attach, 200);
    };
    attach();
    window.addEventListener("resize", measure);
    // a chip changed the grid: size the section to it, and go back to its first row
    const onFilter = () => {
      measure(); // FEED_VH is the new length now, even before React redraws the anchors
      const el = track.current;
      if (!el) return;
      // the start of CH 02 does not depend on its length; go a little into it, where the grid shows its first row
      const at = HERO_VH + ABOUT_VH + WALK_VH + ROOM_VH + PHONE_VH + FEED_VH * FEED_FROM * 0.5;
      snap = true;
      window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top + (at * window.innerHeight) / 100, behavior: "instant" });
      window.dispatchEvent(new Event("scroll")); // place the new grid now, even if the page did not move
    };
    window.addEventListener("tube-filter", onFilter);

    const t = timers.current;
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", measure);
      window.removeEventListener("tube-filter", onFilter);
      ro.disconnect();
      clearTimeout(wait);
      t.forEach(clearTimeout);
    };
  }, []);

  const reveal = useCallback(() => {
    if (shared.current.phase === "reveal" || shared.current.phase === "live") return;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    shared.current.lifted = true;
    setMood("blank");
    shared.current.revealStart = performance.now();
    go("reveal");
    later(() => go("live"), shared.current.reduced ? 0 : REVEAL_MS);
  }, [go, later]);

  // ---------- the intro timeline, started once PIXO is on screen
  useEffect(() => {
    if (!started) return;
    // The story always plays, also with reduced motion (then the camera cuts instead of moving).
    later(() => {
      go("wake");
      for (const [at, m] of STIR) later(() => setMood(m), at);
      later(() => {
        shared.current.lifted = true;
      }, LIFT_AT);
      later(() => {
        setMood("blank");
        go("talk");
      }, TALK_AT);
    }, SLEEP_MS);
  }, [started, go, later, reveal]);

  // ---------- snoring while he sleeps, fading out as he wakes
  const snoring = soundOn && started && phase === "sleep";
  useEffect(() => {
    const a = snore.current;
    if (!a) return;
    clearInterval(snoreFade.current);
    if (snoring) {
      a.volume = 0.8;
      a.play().catch(() => setBlocked(true));
      return;
    }
    if (a.paused) return;
    // fade out over ~0.8 s
    snoreFade.current = window.setInterval(() => {
      a.volume = Math.max(0, a.volume - 0.08);
      if (a.volume <= 0) {
        clearInterval(snoreFade.current);
        a.pause();
      }
    }, 80);
  }, [snoring]);

  useEffect(() => {
    if (!soundOn) voice.current?.pause();
  }, [soundOn]);

  // the first click / key / touch anywhere unlocks the sound
  useEffect(() => {
    if (!blocked) return;
    const unlock = () => {
      setBlocked(false);
      const s = snore.current;
      if (s && shared.current.phase === "sleep" && soundOn) s.play().catch(() => {});
      const v = voice.current;
      if (v && v.paused) v.play().then(() => v.pause()).catch(() => {});
    };
    const opts = { once: true, capture: true } as const;
    window.addEventListener("pointerdown", unlock, opts);
    window.addEventListener("keydown", unlock, opts);
    return () => {
      window.removeEventListener("pointerdown", unlock, opts);
      window.removeEventListener("keydown", unlock, opts);
    };
  }, [blocked, soundOn]);

  // lock scrolling until the hero is live
  useEffect(() => {
    document.documentElement.style.overflow = phase === "live" ? "" : "hidden";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [phase]);

  // pointing at a sheet makes him happy
  useEffect(() => {
    if (inContact) return setMood("blank"); // his face is drawn by the chat layer
    if (!inRoom && !inWall) return;
    if (deleting) return setMood("excited");
    setMood((inWeb ? site : inWall ? poster : hovered) ? "happy" : "idle");
  }, [hovered, poster, inRoom, inWall, deleting, inWeb, site, inContact]);

  // once the broadcast fades, PIXO looks at you again
  useEffect(() => {
    // (not when a link jumped straight to the contact: there the chat draws his face)
    if (phase !== "live" || shared.current.c > CHAT_ON) return;
    setMood(faceOn ? "happy" : "blank");
    if (!faceOn) return;
    const inAbout = () => shared.current.a > 0.03 && shared.current.a < 0.97; // CH 00 keeps him happy
    const id = window.setTimeout(() => shared.current.c <= CHAT_ON && !inAbout() && setMood("idle"), 1400);
    return () => clearTimeout(id);
  }, [faceOn, phase]);

  // CH 00: he is happy to present his human, then back to his usual face
  const wasAbout = useRef(false);
  useEffect(() => {
    if (aboutOn && phase === "live") {
      wasAbout.current = true;
      return setMood("happy");
    }
    if (wasAbout.current && phase === "live" && !inRoom) setMood("idle");
    wasAbout.current = false;
  }, [aboutOn, phase, inRoom]);

  const tour = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY + (HERO_VH / 100) * window.innerHeight;
    window.scrollTo({ top, behavior: shared.current.reduced ? "auto" : "smooth" });
  }, []);
  const talkDone = useCallback(() => later(reveal, 500), [later, reveal]);

  const intro = phase !== "live" && phase !== "reveal";
  // what PIXO holds; CH 05: nothing, he put the keyboard away
  const handsFree = leaving && !webTool;
  const tool = handsFree ? null : webTool ? "keyboard" : inPrint ? "roller" : inPhone ? "phone" : penOut ? "pen" : null;
  const accent = handsFree ? undefined : webTool ? "#4da3ff" : inPrint ? "#3ee0c0" : inPhone ? "#ff6b8b" : penOut ? "#ffb547" : undefined;
  const bubbleLines = useMemo(() => {
    if (aboutStage) return ABOUT_LINES[aboutStage];
    if (leaving) return CONTACT_LINES;
    if (inWeb) return site ? (site.pixo.filter(Boolean) as string[]) : WEB_LINES;
    if (deleting) return DELETE_LINES;
    if (inWall) return poster ? (poster.pixo.filter(Boolean) as string[]) : WALL_LINES;
    if (inRoom) return hovered ? (hovered.pixo.filter(Boolean) as string[]) : ROOM_LINES;
    return FOLLOW_LINES;
  }, [inRoom, hovered, inWall, poster, inWeb, site, deleting, leaving, aboutStage]);
  const trackVh = 100 + HERO_VH + ABOUT_VH + WALK_VH + ROOM_VH + PHONE_VH + feedVh + WIPE_VH + WALL_VH + DEL_VH + WEB_VH + CONTACT_VH;
  const webTop = HERO_VH + ABOUT_VH + WALK_VH + ROOM_VH + PHONE_VH + feedVh + WIPE_VH + WALL_VH + DEL_VH;
  // the dock: scroll to that website's window
  const pickSite = useCallback(
    (i: number) => {
      const el = track.current;
      if (!el) return;
      const vh = window.innerHeight / 100;
      const top = el.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: top + (webTop + ((i + 0.08) / WEB_SITES.length) * WEB_VH) * vh, behavior: reduced ? "auto" : "smooth" });
    },
    [webTop, reduced]
  );

  return (
    <section
      ref={track}
      id="top"
      className={`tv-track phase-${phase}`}
      style={{ height: `${trackVh}svh` }}
      data-hero-vh={HERO_VH}
      aria-label="ouissadane's studio, guided by PIXO: introduction, Meet my human, Branding, Thumbnails, Posters and Print, Web and UI, Contact"
    >
      {/* scroll anchor for the Branding room (the nav's CH1 and "Enter the studio" land here) */}
      <div id="about" className="room-anchor" style={{ top: `${HERO_VH + ABOUT_VH * (ABOUT_IN[0] + 0.12)}svh`, height: `${ABOUT_VH * 0.6}svh` }} aria-hidden="true" />
      <div id="brand" className="room-anchor" style={{ top: `${HERO_VH + ABOUT_VH + WALK_VH}svh`, height: `${ROOM_VH}svh` }} aria-hidden="true" />
      <div id="social" className="room-anchor" style={{ top: `${HERO_VH + ABOUT_VH + WALK_VH + ROOM_VH + PHONE_VH}svh`, height: `${feedVh}svh` }} aria-hidden="true" />
      <div id="web" className="room-anchor" style={{ top: `${webTop}svh`, height: `${WEB_VH}svh` }} aria-hidden="true" />
      <div id="contact" className="room-anchor" style={{ top: `${webTop + WEB_VH + CONTACT_VH}svh`, height: "1px" }} aria-hidden="true" />
      <div id="print" className="room-anchor" style={{ top: `${HERO_VH + ABOUT_VH + WALK_VH + ROOM_VH + PHONE_VH + feedVh + WIPE_VH}svh`, height: `${WALL_VH}svh` }} aria-hidden="true" />
      {/* the loading screen, until PIXO's first frame (and the ou. animation) */}
      <Loader ready={shown} onDone={loaderDone} />
      <div className="tv-sticky" ref={htmlPortal}>
        {/* the studio behind PIXO (desktop 16:9 / phone 9:16) */}
        <div className="studio-bg" ref={studioBg} data-depth="close" data-dim="1" aria-hidden="true" />
        {/* CH 03: the wall PIXO paints, behind him */}
        <PrintWall ref={printRef} posters={PRINT_POSTERS} all={ALL_POSTERS} onHover={setPoster} />
        {/* CH 04: the blueprint and PIXO OS, behind him too */}
        <WebDesk ref={webRef} sites={WEB_SITES} index={webIndex} onHover={setSite} onPick={pickSite} />
        <Canvas
          style={{ pointerEvents: "none" }}
          shadows
          dpr={[1, 2]}
          camera={{ position: [0.18, 1.84, 2.6], fov: 34 }}
          gl={{ antialias: true, alpha: true }}
          aria-hidden="true"
        >
          <FirstFrame onFrame={() => setShown(true)} />
          <ambientLight intensity={phase === "sleep" ? 0.18 : 0.25} />
          <directionalLight position={[3, 5, 4]} intensity={phase === "sleep" ? 0.9 : 1.6} castShadow shadow-mapSize={[1024, 1024]} />
          <directionalLight position={[-4, 2.5, -3]} intensity={1.2} color="#4da3ff" />
          <pointLight position={[-2.2, 0.8, 1.8]} intensity={phase === "sleep" ? 2 : 6} distance={6} color="#4da3ff" />
          {/* the drafting table's amber lamp, switched on during the walk */}
          <pointLight ref={amberLight} position={[-4.6, 0.9, 1.4]} intensity={0} distance={7} color="#ffb547" />
          {/* the pink glow of the phone wall, for the Thumbnails part */}
          <pointLight ref={pinkLight} position={[-1.2, 1.6, 2.2]} intensity={0} distance={6} color="#ff6b8b" />
          {/* the mint light of the print corner */}
          <pointLight ref={mintLight} position={[3.5, 1.8, 2.4]} intensity={0} distance={8} color="#3ee0c0" />
          <Environment resolution={128}>
            <Lightformer form="rect" intensity={2} position={[0, 3, 4]} scale={[6, 2, 1]} color="#dbe9ff" />
            <Lightformer form="rect" intensity={1.5} position={[-5, 1, 0]} rotation-y={Math.PI / 2} scale={[4, 3, 1]} color="#4da3ff" />
          </Environment>

          <Pixo
            mood={mood}
            pointer={pointer}
            rig={rig}
            reducedMotion={reduced}
            tool={tool}
            accent={accent}
            screen={
              <Html transform distanceFactor={0.4} zIndexRange={TV_Z} wrapperClass="tv-html" portal={htmlPortal as React.RefObject<HTMLElement>}>
                <div className="screen-layers">
                  <ScreenTalk lines={WELCOME} active={phase === "talk"} voice={voice} soundOn={soundOn} onDone={talkDone} />
                  <ScreenScroll ref={tv} onScroll={tour} />
                  <ContactScreen chat={chat} active={inContact} />
                </div>
              </Html>
            }
          />
          {/* his speech bubble, a real object lit by the studio */}
          <SpeechBubble3D lines={bubbleLines} state={bubbleState} pointer={pointer} reducedMotion={reduced} />
          {/* his reflection on the shiny studio floor */}
          <PixoReflection mood={mood} pointer={pointer} rig={rig} reducedMotion={reduced} tool={tool} accent={accent} />
          <ContactShadows position={[0, 0, 0]} opacity={0.75} scale={5} blur={2.4} far={2} color="#000000" />
          <CameraRig shared={shared} tv={tv} rig={rig} bg={studioBg} pointer={pointer} bubble={bubbleState} amber={amberLight} pink={pinkLight} social={socialRef} mint={mintLight} print={printRef} glass={glass} contact={contactRef} about={aboutRef} />
          <GlassPaint state={glass} />
        </Canvas>

        {/* PIXO's voice: one recording, each line plays its own slice */}
        <audio ref={voice} src={VOICE_SRC} preload="auto" />
        <audio ref={snore} src={SNORE_SRC} preload="auto" loop />
        {intro && started && (
          <div className="intro-controls">
            <button
              type="button"
              className={`sound-toggle ${soundOn && blocked ? "is-blocked" : ""}`}
              aria-pressed={soundOn && !blocked}
              onClick={() => {
                // a blocked sound is unlocked by this click (the window listener does it); otherwise toggle
                if (soundOn && blocked) return;
                setSoundOn(!soundOn);
                if (!soundOn) {
                  const v = voice.current;
                  if (v && v.paused) v.play().then(() => v.pause()).catch(() => {});
                } else {
                  snore.current?.pause();
                }
              }}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
                {soundOn && !blocked ? <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" /> : <path d="M16 9.5l5 5M21 9.5l-5 5" />}
              </svg>
              {soundOn ? (blocked ? "Click anywhere to hear PIXO" : "Sound on") : "Sound off"}
            </button>
            <button type="button" className="skip-intro" onClick={reveal}>
              Skip intro
            </button>
          </div>
        )}

        {/* after the pull-back */}
        {/* what the 3D bubble says, for screen readers */}
        <p className="sr-only" aria-live="polite">
          {follow && phase === "live" ? "PIXO: Hi! I'm PIXO. First, meet my human." : inRoom && !inContact ? `PIXO: ${bubbleLines.join(" ")}` : ""}
        </p>

        {/* CH 00: meet my human, the cards that come out of PIXO's screen */}
        <AboutPanel ref={aboutRef} />

        {/* CH 01: the drafting table with the projects */}
        <BrandingRoom ref={roomRef} projects={BRAND_PROJECTS} onHover={setHovered} />

        {/* CH 02: PIXO's phone grows into PIXO Tube, a YouTube-like home page of thumbnails */}
        <TubeHome ref={socialRef} />

        {/* CH 05: the answers to PIXO's questions, under his screen */}
        <ContactPanel ref={contactRef} chat={chat} />
        <div className="follow" data-on={(follow && phase === "live") || undefined} aria-hidden={!(follow && phase === "live")}>
          <a className="follow-cue" href="#about" tabIndex={follow ? 0 : -1}>
            Meet my human ↓
          </a>
        </div>
      </div>
    </section>
  );
}

function FirstFrame({ onFrame }: { onFrame: () => void }) {
  const done = useRef(false);
  useFrame(() => {
    if (done.current) return;
    done.current = true;
    onFrame();
  });
  return null;
}
