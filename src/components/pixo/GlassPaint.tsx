"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

/** What the scene tells the paint, each frame. */
export type GlassPaintState = {
  /** the roller is pressed on the glass: paint where it is */
  on: boolean;
  /** wipe the glass clean (scrolled back before the painting) */
  clear: boolean;
  /** 0..1, the last coat over the spots the roller missed */
  flood: number;
  /** 0..1, the painted glass fades away (the wall behind is painted the same colour) */
  fade: number;
};

// the same mint as the painted wall behind (print.css .paint)
const TOP = "#1c8d7b";
const MID = "#157264";
const BOTTOM = "#0f5a4f";

/**
 * The screen's glass, just behind PIXO's roller. Whatever the roller touches gets painted, stroke by stroke:
 * each frame, the band between where the roller was and where it is now is filled, so the paint follows
 * the roller exactly. The glass sits between the roller and PIXO, so the paint slowly hides him.
 */
export function GlassPaint({ state }: { state: React.RefObject<GlassPaintState> }) {
  const { camera, scene, size } = useThree();
  const paint = useRef<THREE.Mesh>(null);
  const flood = useRef<THREE.Mesh>(null);
  const sleeve = useRef<THREE.Object3D | null>(null);
  const prev = useRef<{ a: THREE.Vector2; b: THREE.Vector2 } | null>(null);
  const dirty = useRef(false);
  const reach = useRef({ top: Infinity, bottom: -Infinity });

  // the canvas has the screen's proportions, so one canvas pixel is square on screen
  const { canvas, ctx, tex, floodTex, streaks } = useMemo(() => {
    const aspect = size.width / Math.max(1, size.height);
    const w = aspect >= 1 ? 1024 : Math.round(1024 * aspect);
    const h = aspect >= 1 ? Math.round(1024 / aspect) : 1024;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const x = c.getContext("2d")!;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;

    // the last coat: the same paint, everywhere
    const fc = document.createElement("canvas");
    fc.width = 4;
    fc.height = 256;
    const fx = fc.getContext("2d")!;
    const fg = fx.createLinearGradient(0, 0, 0, 256);
    fg.addColorStop(0, TOP);
    fg.addColorStop(0.7, MID);
    fg.addColorStop(1, BOTTOM);
    fx.fillStyle = fg;
    fx.fillRect(0, 0, 4, 256);
    const ft = new THREE.CanvasTexture(fc);
    ft.colorSpace = THREE.SRGBColorSpace;

    // roller streaks, running along the strokes (vertical)
    const sc = document.createElement("canvas");
    sc.width = 96;
    sc.height = 8;
    const sx = sc.getContext("2d")!;
    for (let i = 0; i < 96; ) {
      const v = Math.random();
      const wd = 1 + Math.floor(Math.random() * 4);
      sx.fillStyle = v > 0.5 ? `rgba(255,255,255,${(v - 0.5) * 0.07})` : `rgba(0,0,0,${(0.5 - v) * 0.09})`;
      sx.fillRect(i, 0, wd, 8);
      i += wd;
    }
    return { canvas: c, ctx: x, tex: t, floodTex: ft, streaks: x.createPattern(sc, "repeat")! };
  }, [size.width, size.height]);

  const fill = useMemo(() => {
    const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
    g.addColorStop(0, TOP);
    g.addColorStop(0.7, MID);
    g.addColorStop(1, BOTTOM);
    return g;
  }, [ctx, canvas]);

  useEffect(
    () => () => {
      tex.dispose();
      floodTex.dispose();
    },
    [tex, floodTex]
  );

  const tmp = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), fwd: new THREE.Vector3() }), []);

  useEffect(() => {
    // dev only: lets the browser console read the scene while tuning
    if (process.env.NODE_ENV !== "production") (window as unknown as { __three: unknown }).__three = { camera, scene, state, canvas };
  }, [camera, scene, state, canvas]);

  useFrame(() => {
    const s = state.current;
    const cam = camera as THREE.PerspectiveCamera;
    const p = paint.current;
    const f = flood.current;
    if (!p || !f || !s) return;

    if (s.clear && dirty.current) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      tex.needsUpdate = true;
      dirty.current = false;
      prev.current = null;
      reach.current = { top: Infinity, bottom: -Infinity };
    }

    const visible = s.on || dirty.current || s.flood > 0;
    p.visible = f.visible = visible && s.fade < 1;
    if (!p.visible) return;

    // find the roller in his hand (not the one in his reflection)
    if (!sleeve.current || !sleeve.current.parent || !s.on) {
      sleeve.current = null;
      scene.traverse((o) => {
        if (o.name === "roller-sleeve" && o.userData.half && !sleeve.current) {
          o.getWorldPosition(tmp.c);
          if (tmp.c.y > 0) sleeve.current = o;
        }
      });
    }

    // the glass: in front of the camera, just behind the roller, filling the view
    let depth = 2.5;
    cam.getWorldDirection(tmp.fwd);
    if (sleeve.current) {
      sleeve.current.updateWorldMatrix(true, false);
      sleeve.current.getWorldPosition(tmp.c);
      depth = Math.max(0.4, tmp.c.clone().sub(cam.position).dot(tmp.fwd) + 0.13);
    }
    const h = 2 * depth * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    for (const [m, d] of [
      [p, depth],
      [f, depth + 0.002],
    ] as const) {
      m.position.copy(cam.position).addScaledVector(tmp.fwd, d);
      m.quaternion.copy(cam.quaternion);
      m.scale.set((h * cam.aspect * d) / depth, (h * d) / depth, 1);
    }

    // paint where the roller is: the band between where it was and where it is
    if (s.on && sleeve.current) {
      // the sleeve's two ends (it is a cylinder along its local y), on screen
      const half = (sleeve.current.userData.half as number | undefined) ?? 0.21;
      tmp.a.set(0, -half, 0).applyMatrix4(sleeve.current.matrixWorld).project(cam);
      tmp.b.set(0, half, 0).applyMatrix4(sleeve.current.matrixWorld).project(cam);
      const toPx = (v: THREE.Vector3) => new THREE.Vector2(((v.x + 1) / 2) * canvas.width, ((1 - v.y) / 2) * canvas.height);
      const a = toPx(tmp.a);
      const b = toPx(tmp.b);
      // how thick the roller looks on screen
      tmp.c.set(0, 0, 0).applyMatrix4(sleeve.current.matrixWorld);
      const up = tmp.c.clone().add(new THREE.Vector3(0, 0.1, 0)).project(cam);
      const mid = tmp.c.clone().project(cam);
      const thick = Math.max(4, Math.abs(up.y - mid.y) * canvas.height * 0.5 * 2);

      const pv = prev.current ?? { a, b };
      // how high and low his strokes reach on screen, so far
      const r = reach.current;
      const cy = (a.y + b.y) / 2;
      r.top = Math.min(r.top, cy - thick / 2);
      r.bottom = Math.max(r.bottom, cy + thick / 2);
      const x0 = Math.min(a.x, b.x);
      const x1 = Math.max(a.x, b.x);
      const px0 = Math.min(pv.a.x, pv.b.x);
      const px1 = Math.max(pv.a.x, pv.b.x);
      // he stepped to another strip since the last frame (a fast scroll skips frames): paint the path he really
      // took, not a diagonal: the old strip to the end, along the bottom, then up the new strip to the roller
      const stepped = Math.abs((x0 + x1) / 2 - (px0 + px1) / 2) > thick * 0.6;
      const shape = () => {
        ctx.beginPath();
        if (stepped) {
          ctx.rect(px0, r.top, px1 - px0, r.bottom - r.top);
          ctx.rect(Math.min(px0, x0), r.bottom - thick, Math.max(px1, x1) - Math.min(px0, x0), thick);
          if (x0 > px1) ctx.rect(px1, r.top, x0 - px1, r.bottom - r.top); // strips skipped in between
          if (x1 < px0) ctx.rect(x1, r.top, px0 - x1, r.bottom - r.top);
          ctx.rect(x0, cy - thick / 2, x1 - x0, r.bottom - cy + thick / 2);
          return;
        }
        // a big jump up the same strip: he likely went over the top and is coming back down
        const pcy = (pv.a.y + pv.b.y) / 2;
        if (Math.abs(cy - pcy) > thick * 3 && Number.isFinite(r.top)) ctx.rect(Math.min(x0, px0), r.top, Math.max(x1, px1) - Math.min(x0, px0), Math.max(cy, pcy) + thick / 2 - r.top);
        ctx.fill(); // on its own: overlapping shapes of opposite winding would cut holes
        ctx.beginPath();
        ctx.moveTo(pv.a.x, pv.a.y);
        ctx.lineTo(pv.b.x, pv.b.y);
        ctx.lineTo(b.x, b.y);
        ctx.lineTo(a.x, a.y);
        ctx.closePath();
      };
      for (const style of [fill, streaks]) {
        ctx.fillStyle = style;
        ctx.strokeStyle = style;
        shape();
        ctx.fill();
        ctx.lineWidth = thick;
        ctx.lineCap = "butt";
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      // now and then a drip runs down from the roller's lower edge
      if (Math.random() < 0.05) {
        const t = Math.random();
        const x = a.x + (b.x - a.x) * t;
        const y = a.y + (b.y - a.y) * t + thick / 2;
        const len = 20 + Math.random() * 60;
        ctx.fillStyle = fill;
        ctx.fillRect(x - 2.5, y, 5, len);
        ctx.beginPath();
        ctx.arc(x, y + len, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      prev.current = { a, b };
      tex.needsUpdate = true;
      dirty.current = true;
    } else {
      prev.current = null;
    }

    (p.material as THREE.MeshBasicMaterial).opacity = 1 - s.fade;
    (f.material as THREE.MeshBasicMaterial).opacity = s.flood * (1 - s.fade);
  });

  return (
    <>
      <mesh ref={paint} renderOrder={20} visible={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh ref={flood} renderOrder={19} visible={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={floodTex} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
    </>
  );
}
