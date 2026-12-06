"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";

type Props = {
  /** small label at the top of the bubble */
  from?: string;
  /** one or two short lines */
  lines: string[];
  /**
   * read every frame: should the bubble be out, how far the hero has scrolled (0..1),
   * where PIXO stands (x), and whether it sits above his head (in a room) instead of beside it
   */
  state: React.RefObject<BubbleState>;
  pointer: React.RefObject<{ x: number; y: number }>;
  reducedMotion?: boolean;
};

export type BubbleState = { show: boolean; p: number; x?: number; z?: number; above?: boolean; /** force it to his left, even on phones */ left?: boolean };

const W = 1.6; // bubble size in world units
const H = 0.66;
const TEX_W = 1024;
const TEX_H = Math.round((TEX_W * H) / W);

/**
 * PIXO's speech bubble as a real object in the studio: a glossy rounded panel with a tail pointing at his head,
 * lit by the scene's lights. It pops out as the camera pulls back, drifts out beside him with the scroll,
 * turns toward the viewer, tilts a little with the mouse and floats.
 */
export function SpeechBubble3D({ from = "PIXO", lines, state, pointer, reducedMotion = false }: Props) {
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const tail = useRef<THREE.Mesh>(null);
  const { size } = useThree();
  const pop = useRef(0); // 0 hidden .. 1 shown, with a little overshoot
  const vel = useRef(0);

  // ---------- the text, drawn with the page's own fonts
  const canvas = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = TEX_W;
    c.height = TEX_H;
    return c;
  }, []);
  const texture = useMemo(() => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [canvas]);
  useEffect(() => {
    const draw = () => {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const css = getComputedStyle(document.body);
      const screen = css.getPropertyValue("--font-screen") || "monospace";
      const display = css.getPropertyValue("--font-display") || "sans-serif";
      ctx.clearRect(0, 0, TEX_W, TEX_H);
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = "#8ea3c4"; // scan-400
      ctx.font = `600 40px ${display}`;
      ctx.letterSpacing = "6px";
      ctx.fillText(from.toUpperCase(), 64, 92);
      ctx.letterSpacing = "0px";
      ctx.fillStyle = "#8cc6ff"; // phosphor-300
      ctx.shadowColor = "#4da3ff";
      ctx.shadowBlur = 18;
      ctx.font = `400 92px ${screen}`;
      lines.slice(0, 2).forEach((l, i) => ctx.fillText(l, 64, 196 + i * 100));
      texture.needsUpdate = true;
    };
    draw();
    document.fonts?.ready.then(draw);
  }, [canvas, texture, from, lines]);
  useEffect(() => () => texture.dispose(), [texture]);

  // ---------- the tail: a soft triangle pointing down-left, toward PIXO's head
  const tailGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(0.34, 0);
    s.quadraticCurveTo(0.12, -0.12, -0.12, -0.34);
    s.quadraticCurveTo(0.02, -0.14, 0, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3 });
    g.translate(0, 0, -0.05);
    return g;
  }, []);

  const mats = useMemo(
    () => ({
      panel: new THREE.MeshPhysicalMaterial({ color: "#12203d", roughness: 0.45, metalness: 0.05, clearcoat: 0.45, clearcoatRoughness: 0.45 }),
      rim: new THREE.MeshStandardMaterial({ color: "#5272a8", roughness: 0.3, metalness: 0.8 }),
      text: new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false }),
    }),
    [texture]
  );

  useFrame(({ clock }, dt) => {
    const s = state.current;
    const t = clock.elapsedTime;
    const narrow = size.width / size.height < 1.1;

    // pop in / out with a small spring overshoot
    const target = s.show ? 1 : 0;
    if (reducedMotion) pop.current = target;
    else {
      vel.current += (target - pop.current) * 120 * dt;
      vel.current *= Math.exp(-11 * dt);
      pop.current += vel.current * dt;
    }
    const k = Math.max(0, pop.current);
    if (!root.current || !body.current) return;
    root.current.visible = k > 0.01;

    // the further you scroll, the further it drifts out beside him and turns to face you
    const q = THREE.MathUtils.smoothstep(s.p, 0.55, 1);
    const ox = s.x ?? 0;
    // in a room on desktop the bubble sits to his left, so its tail points right, at his head
    const leftOfHim = (!!s.above && !narrow) || !!s.left;
    if (tail.current) {
      tail.current.position.x = leftOfHim ? W / 2 - 0.16 : -W / 2 + 0.16;
      tail.current.scale.x = leftOfHim ? -1 : 1;
    }
    if (leftOfHim) {
      root.current.position.set(ox - (s.left ? 0.45 : 0.66), s.left ? 3.15 : 2.92, (s.z ?? 0) + 0.3); // phones: over his head, beside the desktop
      root.current.scale.setScalar(0.76 * k);
    } else if (s.above) {
      // phones, in a room: beside the antenna, below the top bar
      root.current.position.set(ox + 0.72, 2.6, 0.3);
      root.current.scale.setScalar(0.7 * k);
    } else if (narrow) {
      root.current.position.set(ox + THREE.MathUtils.lerp(0.1, 0.25, q), THREE.MathUtils.lerp(2.8, 2.92, q), 0.25);
      root.current.scale.setScalar(0.74 * k);
    } else {
      root.current.position.set(ox + THREE.MathUtils.lerp(1.6, 1.8, q), THREE.MathUtils.lerp(1.9, 2.05, q), THREE.MathUtils.lerp(0.15, 0.35, q));
      root.current.scale.setScalar(k);
    }
    const floatY = reducedMotion ? 0 : Math.sin(t * 1.4) * 0.03;
    const p = pointer.current;
    const a = 1 - Math.exp(-dt * 4);
    body.current.position.y += (floatY - body.current.position.y) * a;
    const baseYaw = leftOfHim ? 0.12 : s.above ? 0.08 : THREE.MathUtils.lerp(-0.45, -0.12, q);
    body.current.rotation.y += (baseYaw + p.x * 0.18 - body.current.rotation.y) * a;
    body.current.rotation.x += (-p.y * 0.1 - body.current.rotation.x) * a;
    body.current.rotation.z += ((reducedMotion ? 0 : Math.sin(t * 0.9) * 0.025) - body.current.rotation.z) * a;
  });

  return (
    <group ref={root} visible={false}>
      <group ref={body}>
        {/* metal rim, then the glossy panel, then the glowing text */}
        <RoundedBox args={[W + 0.06, H + 0.06, 0.1]} radius={0.12} smoothness={5} material={mats.rim} castShadow />
        <RoundedBox args={[W, H, 0.12]} radius={0.1} smoothness={5} material={mats.panel} />
        <mesh position={[0, 0, 0.062]} material={mats.text}>
          <planeGeometry args={[W, H]} />
        </mesh>
        {/* tail toward PIXO: bottom-left corner, or bottom-right (mirrored) when the bubble sits to his left */}
        <mesh ref={tail} geometry={tailGeo} position={[-W / 2 + 0.16, -H / 2 + 0.02, 0]} material={mats.panel} castShadow />
      </group>
    </group>
  );
}
