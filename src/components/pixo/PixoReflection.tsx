"use client";

import { useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { Pixo, PixoProps } from "./Pixo";

type Props = Omit<PixoProps, "screen"> & {
  /** how visible the reflection is right under his feet (0..1) */
  strength?: number;
  /** how far below the floor it fades out completely (world units) */
  depth?: number;
};

/**
 * PIXO's reflection on the studio's polished concrete floor.
 * A mirrored copy (scale y < -1, so it smears a little longer like reflections on rough floors) whose materials
 * are patched so the reflection is:
 *  - faint and fading with distance below the floor,
 *  - broken up by a procedural concrete texture (blotches, pores, fine cracks),
 *  - streaked vertically, the way a rough floor stretches reflected light toward the viewer,
 *  - darker and less saturated than PIXO himself.
 * Lights and shadows of the copy are switched off.
 */

// value noise + fbm, and a crack pattern from cellular distance, all in world XZ
const NOISE = /* glsl */ `
varying vec3 vReflWorld;
uniform float uReflStrength;
uniform float uReflDepth;
float rHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float rNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(rHash(i), rHash(i + vec2(1.0, 0.0)), u.x), mix(rHash(i + vec2(0.0, 1.0)), rHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float rFbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int k = 0; k < 5; k++) { v += a * rNoise(p); p *= 2.03; a *= 0.5; }
  return v;
}
float rCracks(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  float d1 = 8.0, d2 = 8.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y));
    vec2 o = vec2(rHash(i + g), rHash(i + g + 17.3));
    float d = length(g + o - f);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) { d2 = d; }
  }
  return smoothstep(0.0, 0.06, d2 - d1); // 0 on the crack lines
}
`;

const APPLY = /* glsl */ `
  // the floor seen from the camera: x across, the mirrored y stands in for depth along the floor
  vec2 fp = vec2(vReflWorld.x, vReflWorld.z + vReflWorld.y * 0.35);
  float blotch = rFbm(fp * 3.2);                                   // large wet / dry patches
  float pores = rFbm(fp * 38.0);                                   // fine grain of the concrete
  float streak = rFbm(vec2(fp.x * 26.0, fp.y * 2.2));              // vertical smear of the reflected light
  float cracks = rCracks(fp * 4.5);
  float surface = mix(0.35, 1.0, smoothstep(0.2, 0.8, blotch)) * mix(0.6, 1.0, pores) * mix(0.5, 1.0, streak) * mix(0.3, 1.0, cracks);
  float fade = smoothstep(-uReflDepth, 0.0, vReflWorld.y);
  fade *= fade; // falls off faster, like real reflections on a rough floor
  gl_FragColor.rgb = mix(vec3(dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114))), gl_FragColor.rgb, 0.7) * 0.75;
  gl_FragColor.a *= uReflStrength * fade * surface;
`;

export function PixoReflection({ strength = 0.4, depth = 1.3, ...props }: Props) {
  const group = useRef<THREE.Group>(null);

  // runs after every render so materials created later (a new tool, a new face texture) get patched too
  useLayoutEffect(() => {
    group.current?.traverse((o) => {
      if ((o as THREE.Light).isLight) {
        o.visible = false;
        return;
      }
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (!m || m.userData.reflection) continue;
        m.userData.reflection = true;
        m.transparent = true;
        m.depthWrite = false;
        m.onBeforeCompile = (shader) => {
          shader.uniforms.uReflStrength = { value: strength };
          shader.uniforms.uReflDepth = { value: depth };
          shader.vertexShader =
            "varying vec3 vReflWorld;\n" +
            shader.vertexShader.replace(
              "#include <project_vertex>",
              "#include <project_vertex>\n  vReflWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;"
            );
          shader.fragmentShader = NOISE + shader.fragmentShader.replace("#include <dithering_fragment>", "#include <dithering_fragment>\n" + APPLY);
        };
        m.customProgramCacheKey = () => `pixo-reflection-concrete-${strength}-${depth}`;
        m.needsUpdate = true;
      }
    });
  });

  return (
    // slightly longer than the real PIXO: rough floors stretch reflections toward the viewer
    <group ref={group} scale={[1, -1.12, 1]}>
      <Pixo {...props} />
    </group>
  );
}
