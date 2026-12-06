"use client";

import { useEffect, useMemo } from "react";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";

export type ToolName = "pen" | "phone" | "roller" | "keyboard";

const DARK = "#12203d";
const GLASS = "#0a1428";
const METAL = "#5272a8";
const INK = "#dbe9ff";
const GOLD = "#e8c27a";

type V3 = [number, number, number];

function useCanvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, deps: unknown[]) {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    if (ctx) draw(ctx);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  // Dev StrictMode runs effects twice: re-flag the upload after a dispose.
  useEffect(() => {
    tex.needsUpdate = true;
    return () => tex.dispose();
  }, [tex]);
  return tex;
}

function heartPath(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.3);
  ctx.bezierCurveTo(x, y, x - s * 0.5, y, x - s * 0.5, y + s * 0.3);
  ctx.bezierCurveTo(x - s * 0.5, y + s * 0.6, x, y + s * 0.8, x, y + s);
  ctx.bezierCurveTo(x, y + s * 0.8, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.3);
  ctx.bezierCurveTo(x + s * 0.5, y, x, y, x, y + s * 0.3);
  ctx.closePath();
}

/** The tool PIXO holds in each room, colored with that room's accent. */
export function Tool({ name, accent, hand }: { name: ToolName; accent: string; hand: V3 }) {
  const m = useMemo(
    () => ({
      accent: new THREE.MeshPhysicalMaterial({ color: accent, roughness: 0.3, metalness: 0.1, clearcoat: 0.8 }),
      wet: new THREE.MeshPhysicalMaterial({ color: accent, roughness: 0.08, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05 }),
      glow: new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 1.6, toneMapped: false }),
      dark: new THREE.MeshPhysicalMaterial({ color: DARK, roughness: 0.3, clearcoat: 0.8 }),
      rubber: new THREE.MeshStandardMaterial({ color: "#0b1222", roughness: 0.9 }),
      metal: new THREE.MeshStandardMaterial({ color: METAL, roughness: 0.25, metalness: 0.9 }),
      gold: new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.2, metalness: 1 }),
      white: new THREE.MeshPhysicalMaterial({ color: INK, roughness: 0.45, clearcoat: 0.4 }),
      keycap: new THREE.MeshPhysicalMaterial({ color: "#1e3358", roughness: 0.4, clearcoat: 0.5 }),
    }),
    [accent]
  );

  // ---------- phone screen: a social post with likes
  const phoneScreen = useCanvasTexture(
    256,
    480,
    (ctx) => {
      ctx.fillStyle = GLASS;
      ctx.fillRect(0, 0, 256, 480);
      // status bar + profile row
      ctx.fillStyle = "#8ea3c4";
      ctx.fillRect(20, 22, 40, 8);
      ctx.fillRect(196, 22, 40, 8);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(38, 72, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.fillRect(64, 62, 110, 10);
      ctx.fillStyle = "#8ea3c4";
      ctx.fillRect(64, 78, 70, 8);
      // post image
      const g = ctx.createLinearGradient(16, 100, 240, 330);
      g.addColorStop(0, accent);
      g.addColorStop(1, "#4da3ff");
      ctx.fillStyle = g;
      ctx.fillRect(16, 100, 224, 230);
      ctx.fillStyle = "rgba(5,11,24,0.35)";
      ctx.beginPath();
      ctx.arc(128, 215, 56, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.font = "bold 44px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("#1", 128, 217);
      // action row: heart, comment, share
      ctx.fillStyle = accent;
      heartPath(ctx, 34, 348, 30);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(92, 362, 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(130, 350);
      ctx.lineTo(156, 362);
      ctx.lineTo(130, 374);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = "bold 26px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("1,284 likes", 20, 410);
      ctx.fillStyle = "#8ea3c4";
      ctx.fillRect(20, 432, 200, 8);
      ctx.fillRect(20, 450, 140, 8);
    },
    [accent]
  );

  // ---------- keyboard legends
  const ROWS = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
  const KEY = 0.074, GAP = 0.012, PITCH = KEY + GAP;
  const legends = useCanvasTexture(
    1024,
    360,
    (ctx) => {
      ctx.clearRect(0, 0, 1024, 360);
      ctx.fillStyle = accent;
      ctx.shadowColor = accent;
      ctx.shadowBlur = 10;
      ctx.font = "bold 46px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const W = 1.0, H = 0.352; // world size of the legend plane
      ROWS.forEach((row, r) => {
        const off = r * 0.03;
        row.split("").forEach((ch, i) => {
          const x = -0.43 + off + i * PITCH;
          const z = -0.13 + r * PITCH;
          ctx.fillText(ch, ((x + W / 2) / W) * 1024, ((z + H / 2) / H) * 360);
        });
      });
    },
    [accent]
  );

  if (name === "pen") {
    // A fountain pen, big and readable: dark barrel, gold bands and clip, accent nib.
    return (
      <group position={[hand[0] + 0.06, hand[1] + 0.12, hand[2] + 0.14]} rotation={[0.2, -0.2, -0.5]} scale={1.45}>
        <mesh position={[0, 0.08, 0]} material={m.accent} castShadow>
          <cylinderGeometry args={[0.06, 0.06, 0.5, 28]} />
        </mesh>
        <mesh position={[0, -0.24, 0]} material={m.dark} castShadow>
          <cylinderGeometry args={[0.06, 0.045, 0.16, 28]} />
        </mesh>
        <mesh position={[0, -0.33, 0]} material={m.dark}>
          <sphereGeometry args={[0.045, 20, 12]} />
        </mesh>
        {[0.33, -0.15].map((y) => (
          <mesh key={y} position={[0, y, 0]} material={m.gold}>
            <cylinderGeometry args={[0.064, 0.064, 0.035, 28]} />
          </mesh>
        ))}
        {/* clip */}
        <RoundedBox args={[0.025, 0.26, 0.02]} radius={0.008} position={[0, -0.03, 0.072]} material={m.gold} />
        {/* grip section */}
        <mesh position={[0, 0.39, 0]} material={m.rubber}>
          <cylinderGeometry args={[0.05, 0.055, 0.09, 24]} />
        </mesh>
        {/* nib */}
        <mesh position={[0, 0.52, 0]} scale={[1, 1, 0.45]} material={m.gold} castShadow>
          <coneGeometry args={[0.07, 0.2, 4]} />
        </mesh>
        <mesh position={[0, 0.5, 0.034]} material={m.rubber}>
          <boxGeometry args={[0.006, 0.12, 0.004]} />
        </mesh>
        <mesh position={[0, 0.47, 0.033]} material={m.rubber}>
          <sphereGeometry args={[0.012, 12, 8]} />
        </mesh>
      </group>
    );
  }

  if (name === "phone") {
    // A smartphone showing a social post, with likes popping out.
    return (
      <group position={[hand[0] + 0.06, hand[1] + 0.28, hand[2] + 0.1]} rotation={[0.08, -0.3, -0.1]}>
        <RoundedBox args={[0.32, 0.6, 0.04]} radius={0.05} smoothness={4} material={m.dark} castShadow />
        <RoundedBox args={[0.335, 0.615, 0.03]} radius={0.055} smoothness={4} material={m.metal} position={[0, 0, -0.008]} />
        <mesh position={[0, 0, 0.0215]}>
          <planeGeometry args={[0.28, 0.54]} />
          <meshBasicMaterial map={phoneScreen} toneMapped={false} />
        </mesh>
        {/* camera notch */}
        <RoundedBox args={[0.08, 0.018, 0.005]} radius={0.008} position={[0, 0.25, 0.024]} material={m.rubber} />
      </group>
    );
  }

  if (name === "roller") {
    // A paint roller loaded with wet paint, dripping.
    return (
      <group position={[hand[0] + 0.08, hand[1] - 0.14, hand[2] + 0.1]} rotation={[0.1, -0.25, -0.12]} scale={1.1}>
        {/* rubber handle with grip rings */}
        <mesh position={[0, 0.02, 0]} material={m.rubber} castShadow>
          <cylinderGeometry args={[0.042, 0.048, 0.26, 20]} />
        </mesh>
        {[-0.06, 0, 0.06].map((y) => (
          <mesh key={y} position={[0, 0.02 + y, 0]} material={m.accent}>
            <torusGeometry args={[0.046, 0.008, 8, 24]} />
          </mesh>
        ))}
        <mesh position={[0, 0.16, 0]} material={m.metal}>
          <cylinderGeometry args={[0.05, 0.04, 0.04, 20]} />
        </mesh>
        {/* bent wire frame */}
        <mesh position={[0, 0.27, 0]} material={m.metal}>
          <cylinderGeometry args={[0.014, 0.014, 0.2, 10]} />
        </mesh>
        <mesh position={[0.13, 0.37, 0]} rotation={[0, 0, Math.PI / 2]} material={m.metal}>
          <cylinderGeometry args={[0.014, 0.014, 0.26, 10]} />
        </mesh>
        <mesh position={[0.26, 0.44, 0]} material={m.metal}>
          <cylinderGeometry args={[0.014, 0.014, 0.14, 10]} />
        </mesh>
        {/* roller sleeve: wet paint with a fluffy nap edge */}
        <group name="roller-sleeve" position={[0.07, 0.51, 0]} rotation={[0, 0, Math.PI / 2]}>
          <mesh material={m.wet} castShadow>
            <cylinderGeometry args={[0.1, 0.1, 0.44, 32]} />
          </mesh>
          {[-0.2, 0.2].map((y) => (
            <mesh key={y} position={[0, y, 0]} material={m.white}>
              <cylinderGeometry args={[0.104, 0.104, 0.04, 32]} />
            </mesh>
          ))}
          <mesh position={[0, 0.235, 0]} material={m.metal}>
            <cylinderGeometry args={[0.04, 0.04, 0.03, 16]} />
          </mesh>
        </group>
        {/* drips hanging from the roller, and drops falling */}
        {[
          [-0.06, 0.07],
          [0.06, 0.11],
          [0.17, 0.05],
        ].map(([x, len]) => (
          <group key={x} position={[x, 0.41 - len / 2, 0.02]}>
            <mesh material={m.wet}>
              <capsuleGeometry args={[0.014, len, 6, 12]} />
            </mesh>
            <mesh position={[0, -len / 2 - 0.012, 0]} material={m.wet}>
              <sphereGeometry args={[0.022, 16, 12]} />
            </mesh>
          </group>
        ))}
        <mesh position={[0.06, 0.2, 0.03]} material={m.wet}>
          <sphereGeometry args={[0.02, 16, 12]} />
        </mesh>
        <mesh position={[0.17, 0.26, 0.03]} material={m.wet}>
          <sphereGeometry args={[0.014, 16, 12]} />
        </mesh>
      </group>
    );
  }

  // Keyboard: real keycaps in QWERTY rows with glowing letters and a space bar,
  // tilted toward the camera so it reads as a keyboard.
  return (
    <group position={[0, hand[1] - 0.08, hand[2] + 0.12]} rotation={[1.0, 0, 0]} scale={1.15}>
      <RoundedBox args={[1.0, 0.05, 0.38]} radius={0.02} material={m.white} castShadow />
      {ROWS.map((row, r) =>
        row.split("").map((_, i) => (
          <RoundedBox
            key={`${r}-${i}`}
            args={[KEY, 0.035, KEY]}
            radius={0.01}
            smoothness={2}
            position={[-0.43 + r * 0.03 + i * PITCH, 0.04, -0.13 + r * PITCH]}
            material={m.keycap}
          />
        ))
      )}
      {/* space bar and side keys */}
      <RoundedBox args={[0.42, 0.035, KEY]} radius={0.01} position={[0, 0.04, -0.13 + 3 * PITCH]} material={m.keycap} />
      <RoundedBox args={[0.11, 0.035, KEY]} radius={0.01} position={[0.39, 0.04, -0.13 + 2 * PITCH]} material={m.accent} />
      <RoundedBox args={[0.16, 0.035, KEY]} radius={0.01} position={[-0.38, 0.04, -0.13 + 3 * PITCH]} material={m.keycap} />
      <RoundedBox args={[0.16, 0.035, KEY]} radius={0.01} position={[0.38, 0.04, -0.13 + 3 * PITCH]} material={m.keycap} />
      {/* legends */}
      <mesh position={[0, 0.059, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.0, 0.352]} />
        <meshBasicMaterial map={legends} transparent toneMapped={false} depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
      {/* status light */}
      <mesh position={[0.44, 0.03, -0.165]} material={m.glow}>
        <sphereGeometry args={[0.012, 12, 8]} />
      </mesh>
    </group>
  );
}
