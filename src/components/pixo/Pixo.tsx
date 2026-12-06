"use client";

import { ReactNode, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { drawFace, Mood, SCREEN_H, SCREEN_W } from "./faces";
import { Tool, ToolName } from "./Tools";

// Colors from the PIXO design system tokens.
export const COLORS = {
  tube900: "#0a1428",
  tube800: "#12203d",
  edge400: "#5272a8",
  scan200: "#dbe9ff",
  phosphor400: "#4da3ff",
};

export type PixoProps = {
  mood: Mood;
  bootText?: string;
  accent?: string;
  tool?: ToolName | null;
  /** pointer in normalized device coords (-1..1), read every frame */
  pointer?: React.RefObject<{ x: number; y: number }>;
  reducedMotion?: boolean;
  /** Live controls read every frame: follow the pointer, hold still (no float), sleep pose. */
  rig?: React.RefObject<PixoRig>;
  /** DOM content shown on the CRT screen (rendered by the caller with drei <Html>). */
  screen?: ReactNode;
};

export type PixoRig = {
  follow: boolean;
  still: boolean;
  sleep: boolean;
  /** where he stands and which way he faces (radians, 0 = toward the camera) */
  x?: number;
  z?: number;
  yaw?: number;
  /** 0 standing .. 1 walking: swings legs and arms and bobs the body */
  walk?: number;
  /** 0 arm down .. 1 right arm raised, holding the tool up in front of him, facing the camera */
  raise?: number;
  /** 0..1: the roller's extension pole comes out (Posters & Print), so he can paint the screen's glass */
  pole?: number;
  /** the arm's angle with the pole out (radians from straight down: ~1 low in front .. ~2.5 over his head) */
  poleAngle?: number;
};

/** the pole roller: shortest (like the hand roller) and fully extended, and its sleeve length */
const POLE_MIN = 0.55;
const POLE_MAX = 1.5;
const POLE_SLEEVE = 0.7;

/** Screen centre relative to PIXO's root (head pivot 1.14 + 0.56 + 0.02), and its size. */
export const SCREEN_CENTER = { y: 1.72, z: 0.515, w: 1.14, h: 0.84 };

const UP = new THREE.Vector3(0, 1, 0);

/** A capsule stretched between two points (arms and legs). */
function Limb({ from, to, radius = 0.075, material }: { from: [number, number, number]; to: [number, number, number]; radius?: number; material: THREE.Material }) {
  const { position, quaternion, length } = useMemo(() => {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
    const dir = b.clone().sub(a);
    return {
      length: dir.length(),
      position: a.clone().add(b).multiplyScalar(0.5),
      quaternion: new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize()),
    };
  }, [from, to]);
  return (
    <mesh position={position} quaternion={quaternion} material={material} castShadow>
      <capsuleGeometry args={[radius, Math.max(0.01, length - radius * 2), 6, 16]} />
    </mesh>
  );
}

/** Slightly bulged CRT glass. */
function useScreenGeometry(w: number, h: number, bulge: number) {
  return useMemo(() => {
    const g = new THREE.PlaneGeometry(w, h, 32, 24);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / (w / 2), y = p.getY(i) / (h / 2);
      p.setZ(i, bulge * (1 - x * x * 0.85) * (1 - y * y * 0.85));
    }
    g.computeVertexNormals();
    return g;
  }, [w, h, bulge]);
}

export function Pixo({ mood, bootText = "BOOTING", accent = COLORS.phosphor400, tool = null, pointer, reducedMotion = false, rig, screen }: PixoProps) {
  const body = useRef<THREE.Group>(null);
  const legL = useRef<THREE.Group>(null);
  const legR = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const footL = useRef<THREE.Group>(null);
  const toolPivot = useRef<THREE.Group>(null);
  const poleRef = useRef<THREE.Group>(null);
  const poleShaft = useRef<THREE.Mesh>(null);
  const poleHead = useRef<THREE.Group>(null);
  const poleS = useRef(0);
  const raiseS = useRef(0);
  const footR = useRef<THREE.Group>(null);
  // gait: the stride phase advances with the distance he really covers, so his feet never slide
  const gait = useRef({ phase: 0, amp: 0, hold: 0, lastX: 0, lastZ: 0, floatY: 0 });
  const root = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);

  // ---------- screen texture
  const canvas = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = SCREEN_W;
    c.height = SCREEN_H;
    return c;
  }, []);
  const texture = useMemo(() => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [canvas]);
  const screenFont = useMemo(
    () => (typeof window === "undefined" ? "monospace" : getComputedStyle(document.body).getPropertyValue("--font-screen") || "monospace"),
    []
  );
  const state = useRef({ mood, bootText, blinkUntil: 0, nextBlink: 2 + Math.random() * 3, last: "" });
  state.current.mood = mood;
  state.current.bootText = bootText;

  // Rounded corners for the CRT glass: a white rounded rectangle used as an alpha mask.
  // Radius 0.09 of the 1.14 x 0.84 screen, matching the 80 px radius of the content shown on it.
  const roundMask = useMemo(() => {
    const W = 456, H = 336, R = 36; // 400 px per unit
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.roundRect(1, 1, W - 2, H - 2, R);
      ctx.fill();
    }
    return new THREE.CanvasTexture(c);
  }, []);

  useEffect(() => () => texture.dispose(), [texture]);
  useEffect(() => () => roundMask.dispose(), [roundMask]);

  // ---------- materials
  const rollerWet = useMemo(() => new THREE.MeshPhysicalMaterial({ color: accent ?? "#3ee0c0", roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.2 }), [accent]);
  const mats = useMemo(
    () => ({
      shell: new THREE.MeshPhysicalMaterial({ color: COLORS.tube800, roughness: 0.38, metalness: 0.05, clearcoat: 0.6, clearcoatRoughness: 0.3 }),
      bezel: new THREE.MeshStandardMaterial({ color: COLORS.edge400, roughness: 0.35, metalness: 0.6 }),
      body: new THREE.MeshPhysicalMaterial({ color: COLORS.scan200, roughness: 0.55, metalness: 0, clearcoat: 0.3, clearcoatRoughness: 0.5 }),
      metal: new THREE.MeshStandardMaterial({ color: COLORS.edge400, roughness: 0.3, metalness: 0.85 }),
      screen: new THREE.MeshStandardMaterial({ map: texture, emissiveMap: texture, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 1.25, roughness: 0.18, metalness: 0, alphaMap: roundMask, alphaTest: 0.5 }),
      glass: new THREE.MeshPhysicalMaterial({ color: "#ffffff", transparent: true, opacity: 0.06, roughness: 0.05, metalness: 0, clearcoat: 1, alphaMap: roundMask }),
      light: new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 2.2, toneMapped: false }),
      ring: new THREE.MeshStandardMaterial({ color: "#1e3358", roughness: 0.4, metalness: 0.5 }),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [texture, roundMask]
  );
  useEffect(() => {
    mats.light.color.set(accent);
    mats.light.emissive.set(accent);
  }, [accent, mats]);

  const screenGeo = useScreenGeometry(1.14, 0.84, 0.05);

  // ---------- per-frame: face, blink, float, head follow
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const s = state.current;

    // idle blink every 3 to 6 seconds
    let face: Mood = s.mood;
    if (s.mood === "idle") {
      if (t > s.nextBlink) {
        s.blinkUntil = t + 0.14;
        s.nextBlink = t + 3 + Math.random() * 3;
      }
      if (t < s.blinkUntil) face = "blink";
    }
    const caret = reducedMotion ? true : Math.floor(t * 2) % 2 === 0;
    const flicker = s.mood === "boot" && !reducedMotion ? 0.85 + Math.random() * 0.15 : 1;
    const zz = face === "sleep" && !reducedMotion ? Math.floor(((t / 3.2) % 1) * 32) / 32 : 0;
    const dim = face === "sleep" ? 0.45 : face === "drowsy" ? 0.7 : flicker;
    const key = `${face}|${s.bootText}|${caret}|${dim.toFixed(2)}|${zz}`;
    if (key !== s.last) {
      const ctx = canvas.getContext("2d");
      if (ctx) {
        drawFace(ctx, face, { text: s.bootText, caret, flicker: dim, screenFont, zz });
        texture.needsUpdate = true;
      }
      s.last = key;
    }

    const r = rig?.current ?? { follow: true, still: false, sleep: false };
    const kf = 1 - Math.exp(-dt * 3);
    // ---------- walking, like a real robot: one foot in front of the other
    // A step is 0.3 units; the phase moves half a cycle per step, driven by how far he moved this frame.
    const g = gait.current;
    const x = r.x ?? 0;
    const z = r.z ?? 0;
    const dx = Math.hypot(x - g.lastX, z - g.lastZ); // how far he moved, in any direction
    g.lastX = x;
    g.lastZ = z;
    if (!reducedMotion) {
      g.phase += (dx / 0.3) * Math.PI;
      if (dx / Math.max(dt, 1e-3) > 0.04) g.hold = 0.22; // still walking for a moment after each scroll tick
      g.hold = Math.max(0, g.hold - dt);
      g.amp += ((g.hold > 0 ? 1 : 0) - g.amp) * (1 - Math.exp(-dt * 7));
      // when he stops, finish the step: bring the legs back together
      if (g.hold === 0) g.phase += (Math.round(g.phase / Math.PI) * Math.PI - g.phase) * (1 - Math.exp(-dt * 5));
    } else g.amp = 0;
    const ph = g.phase, amp = g.amp;
    const swing = Math.sin(ph) * 0.42 * amp; // hip angle
    // the leg swinging through lifts its foot (highest when the legs pass each other)
    const liftL = Math.max(0, Math.cos(ph)) * 0.085 * amp;
    const liftR = Math.max(0, -Math.cos(ph)) * 0.085 * amp;
    if (legL.current) {
      legL.current.rotation.x = swing;
      legL.current.position.y = 0.36 + liftL;
    }
    if (legR.current) {
      legR.current.rotation.x = -swing;
      legR.current.position.y = 0.36 + liftR;
    }
    // feet stay flat to the floor
    if (footL.current) footL.current.rotation.x = -swing;
    if (footR.current) footR.current.rotation.x = swing;
    // arms swing against the legs (the pen hand a little less)
    if (armL.current) armL.current.rotation.x = -swing * 0.85;
    // raising the phone: the right arm comes up in front, the tool turns back to face the camera
    raiseS.current += ((r.raise ?? 0) - raiseS.current) * (reducedMotion ? 1 : 1 - Math.exp(-dt * 6));
    poleS.current += ((r.pole ?? 0) - poleS.current) * (reducedMotion ? 1 : 1 - Math.exp(-dt * 6));
    const ps = poleS.current;
    if (armR.current) armR.current.rotation.x = THREE.MathUtils.lerp(swing * 0.5 - raiseS.current * 1.25, -(r.poleAngle ?? 1), Math.min(1, ps * 3));
    if (toolPivot.current) {
      toolPivot.current.rotation.x = raiseS.current * 1.25;
      toolPivot.current.visible = ps < 0.01;
    }
    // the pole telescopes out from his hand, straight along his arm, with the roller at its end
    if (poleRef.current) {
      poleRef.current.visible = ps >= 0.01;
      const len = THREE.MathUtils.lerp(POLE_MIN, POLE_MAX, ps);
      if (poleShaft.current) {
        poleShaft.current.scale.y = len - 0.44;
        poleShaft.current.position.y = -(0.44 + len) / 2;
      }
      if (poleHead.current) poleHead.current.position.y = -len;
    }
    if (root.current) {
      const floatTarget = !reducedMotion && !r.still && !r.sleep ? Math.sin(t * (Math.PI * 2) / 4) * 0.04 : 0; // 4 s float
      g.floatY += (floatTarget - g.floatY) * (r.still ? kf : 1);
      // the body rises as the legs pass under it and settles when both feet are down
      const bob = (1 - Math.abs(Math.sin(ph))) * 0.035 * amp;
      root.current.position.y = g.floatY + bob;
      root.current.position.x = x;
      root.current.position.z = r.z ?? 0;
      const ky = reducedMotion ? 1 : 1 - Math.exp(-dt * 5);
      root.current.rotation.y += ((r.yaw ?? 0) - root.current.rotation.y) * ky;
      // weight shifts onto the standing leg
      root.current.rotation.z = Math.sin(ph) * 0.04 * amp;
    }
    if (body.current) {
      // slow breathing while asleep
      const breathe = r.sleep && !reducedMotion ? 1 + Math.sin(t * 1.3) * 0.025 : 1;
      body.current.scale.y += (breathe - body.current.scale.y) * kf;
      // a little torso twist with each step
      body.current.rotation.y = Math.sin(ph) * 0.06 * amp;
    }
    if (head.current) {
      const p = r.follow ? pointer?.current ?? { x: 0, y: 0 } : { x: 0, y: 0 };
      const max = 0.26; // about 15 degrees
      const k = 1 - Math.exp(-dt * (r.sleep ? 2 : r.follow ? 4 : 1.8)); // waking lifts the head slowly
      // asleep: head hangs low and nods slowly with each breath
      const tx = r.sleep ? 0.36 + (reducedMotion ? 0 : Math.sin(t * 1.3) * 0.035) : -p.y * max * 0.7;
      const ty = r.sleep ? 0 : p.x * max;
      const tz = r.sleep ? 0.14 : s.mood === "thinking" ? 0.12 : 0;
      head.current.rotation.x += (tx - head.current.rotation.x) * k;
      head.current.rotation.y += (ty - head.current.rotation.y) * k;
      head.current.rotation.z += (tz - head.current.rotation.z) * k;
    }
  });

  const keyboard = tool === "keyboard";
  const handR: [number, number, number] = keyboard ? [0.32, 0.46, 0.42] : [0.64, 0.44, 0.08];
  const handL: [number, number, number] = keyboard ? [-0.32, 0.46, 0.42] : [-0.64, 0.44, 0.08];

  return (
    <group ref={root}>
      {/* feet and legs, swinging from the hip (y = 0.36) */}
      {[-0.22, 0.22].map((x) => (
        <group key={x} ref={x < 0 ? legL : legR} position={[x, 0.36, 0]}>
          <Limb from={[0, -0.26, 0]} to={[0, 0, 0]} radius={0.085} material={mats.metal} />
          {/* ankle: the foot counter-rotates to stay flat */}
          <group ref={x < 0 ? footL : footR} position={[0, -0.29, 0]}>
            <RoundedBox args={[0.3, 0.1, 0.38]} radius={0.05} position={[0, -0.02, 0.04]} material={mats.body} castShadow />
          </group>
        </group>
      ))}

      {/* body (breathes from its base) */}
      <group ref={body} position={[0, 0.31, 0]}>
      <RoundedBox args={[0.9, 0.74, 0.6]} radius={0.24} smoothness={6} position={[0, 0.37, 0]} material={mats.body} castShadow />
      <mesh position={[0, 0.43, 0.302]} material={mats.light}>
        <circleGeometry args={[0.075, 32]} />
      </mesh>
      <mesh position={[0, 0.43, 0.3]} material={mats.ring}>
        <torusGeometry args={[0.12, 0.018, 12, 40]} />
      </mesh>
      </group>

      {/* arms, swinging from the shoulders; the tool stays in the right hand */}
      <group ref={armR} position={[0.42, 0.88, 0]}>
        <group position={[-0.42, -0.88, 0]}>
          <Limb from={[0.42, 0.88, 0]} to={handR} radius={0.065} material={mats.metal} />
          <mesh position={handR} material={mats.body} castShadow>
            <sphereGeometry args={[0.095, 24, 16]} />
          </mesh>
          {tool === "roller" && (
            <group ref={poleRef} position={[handR[0], 0.88, handR[2]]} visible={false}>
              <group>
                {/* the shaft, from his hand to the roller (scaled to the pole's length) */}
                <mesh ref={poleShaft} material={mats.metal}>
                  <cylinderGeometry args={[0.022, 0.022, 1, 12]} />
                </mesh>
                <group ref={poleHead}>
                  {/* the roller, across the end of the pole, loaded with mint paint */}
                  <group name="roller-sleeve" rotation={[0, 0, Math.PI / 2]} userData={{ half: POLE_SLEEVE / 2 }}>
                    <mesh material={rollerWet} castShadow>
                      <cylinderGeometry args={[0.11, 0.11, POLE_SLEEVE, 32]} />
                    </mesh>
                    {[-POLE_SLEEVE / 2, POLE_SLEEVE / 2].map((y) => (
                      <mesh key={y} position={[0, y, 0]} material={mats.metal}>
                        <cylinderGeometry args={[0.05, 0.05, 0.03, 16]} />
                      </mesh>
                    ))}
                  </group>
                  <mesh position={[0, 0.06, 0]} material={mats.metal}>
                    <boxGeometry args={[0.05, 0.12, 0.05]} />
                  </mesh>
                </group>
              </group>
            </group>
          )}
          {tool && (
            <group ref={toolPivot} position={handR}>
              <group position={[-handR[0], -handR[1], -handR[2]]}>
                <Tool name={tool} accent={accent} hand={handR} />
              </group>
            </group>
          )}
        </group>
      </group>
      <group ref={armL} position={[-0.42, 0.88, 0]}>
        <group position={[0.42, -0.88, 0]}>
          <Limb from={[-0.42, 0.88, 0]} to={handL} radius={0.065} material={mats.metal} />
          <mesh position={handL} material={mats.body} castShadow>
            <sphereGeometry args={[0.095, 24, 16]} />
          </mesh>
        </group>
      </group>

      {/* neck */}
      <mesh position={[0, 1.1, 0]} material={mats.metal}>
        <cylinderGeometry args={[0.12, 0.14, 0.14, 24]} />
      </mesh>

      {/* head pivots at the neck */}
      <group ref={head} position={[0, 1.14, 0]}>
        <group position={[0, 0.56, 0]}>
          <RoundedBox args={[1.44, 1.12, 0.9]} radius={0.22} smoothness={6} material={mats.shell} castShadow />
          {/* bezel frame around the glass */}
          <RoundedBox args={[1.26, 0.96, 0.06]} radius={0.12} smoothness={4} position={[0, 0.02, 0.43]} material={mats.bezel} />
          <mesh geometry={screenGeo} position={[0, 0.02, 0.462]} material={mats.screen} />
          <mesh geometry={screenGeo} position={[0, 0.02, 0.468]} material={mats.glass} />
          {screen && <group position={[0, 0.02, 0.515]}>{screen}</group>}
          {/* knobs */}
          {[0.5, 0.36].map((x) => (
            <mesh key={x} position={[x, -0.5, 0.42]} rotation={[Math.PI / 2, 0, 0]} material={mats.metal}>
              <cylinderGeometry args={[0.035, 0.035, 0.05, 16]} />
            </mesh>
          ))}
          {/* antenna */}
          <mesh position={[0, 0.68, 0]} material={mats.metal}>
            <cylinderGeometry args={[0.022, 0.022, 0.26, 12]} />
          </mesh>
          <mesh position={[0, 0.84, 0]} material={mats.light}>
            <sphereGeometry args={[0.065, 24, 16]} />
          </mesh>
          <pointLight position={[0, -0.75, 0.7]} color={COLORS.phosphor400} intensity={mood === "boot" || mood === "sleep" ? 0.4 : 0.9} distance={2.2} />
        </group>
      </group>
    </group>
  );
}
