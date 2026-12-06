"use client";

import { useEffect, useRef } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { Pixo, PixoProps } from "./Pixo";

/** Pulls the camera back on tall, narrow screens so PIXO always fits. */
function FitCamera({ base, lookY }: { base: number; lookY: number }) {
  const { camera, size } = useThree();
  useEffect(() => {
    const aspect = size.width / size.height;
    camera.position.z = aspect < 1.1 ? base + (1.1 - aspect) * 4.2 : base;
    camera.lookAt(0, lookY, 0);
  }, [camera, size, base, lookY]);
  return null;
}

type StageProps = Omit<PixoProps, "pointer"> & {
  /** "lab": inspection page with orbit controls and a solid ground. "hero": transparent, fixed camera. */
  variant?: "lab" | "hero";
};

export function PixoStage({ variant = "lab", ...props }: StageProps) {
  const pointer = useRef({ x: 0, y: 0 });
  const hero = variant === "hero";

  useEffect(() => {
    const move = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, []);

  const accent = props.accent ?? "#4da3ff";

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: hero ? [0, 1.3, 5.0] : [0, 1.45, 6.4], fov: 34 }}
      gl={{ antialias: true, alpha: hero }}
      onCreated={({ camera }) => camera.lookAt(0, hero ? 1.2 : 1.15, 0)}
      aria-hidden={hero ? true : undefined}
      aria-label={hero ? undefined : "PIXO, a small robot with a CRT screen for a head"}
    >
      {!hero && <color attach="background" args={["#050b18"]} />}
      {!hero && <fog attach="fog" args={["#050b18", 7, 14]} />}

      <ambientLight intensity={0.25} />
      <directionalLight position={[3, 5, 4]} intensity={1.6} castShadow shadow-mapSize={[1024, 1024]} />
      <directionalLight position={[-4, 2.5, -3]} intensity={1.2} color="#4da3ff" />
      <pointLight position={[-2.2, 0.8, 1.8]} intensity={6} distance={6} color={accent} />

      <Environment resolution={128}>
        <Lightformer form="rect" intensity={2} position={[0, 3, 4]} scale={[6, 2, 1]} color="#dbe9ff" />
        <Lightformer form="rect" intensity={1.5} position={[-5, 1, 0]} rotation-y={Math.PI / 2} scale={[4, 3, 1]} color="#4da3ff" />
        <Lightformer form="ring" intensity={1} position={[4, 2, -2]} scale={2} color={accent} />
      </Environment>

      {hero && <FitCamera base={5.0} lookY={1.2} />}
      <Pixo {...props} pointer={pointer} />

      <ContactShadows position={[0, 0, 0]} opacity={hero ? 0.75 : 0.6} scale={5} blur={2.4} far={2} color="#000000" />
      {!hero && (
        <mesh rotation-x={-Math.PI / 2} position={[0, -0.002, 0]} receiveShadow>
          <circleGeometry args={[2.2, 64]} />
          <meshStandardMaterial color="#0a1428" roughness={0.9} />
        </mesh>
      )}

      {!hero && (
        <OrbitControls
          target={[0, 1.15, 0]}
          enablePan={false}
          minDistance={3.5}
          maxDistance={8}
          minPolarAngle={Math.PI * 0.3}
          maxPolarAngle={Math.PI * 0.52}
        />
      )}
    </Canvas>
  );
}
