"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Mood } from "@/components/pixo/faces";
import type { ToolName } from "@/components/pixo/Tools";

const PixoStage = dynamic(() => import("@/components/pixo/PixoStage").then((m) => m.PixoStage), {
  ssr: false,
  loading: () => <div className="fallback">BOOTING_</div>,
});

const ROOMS: { id: string; label: string; tool: ToolName | null; accent: string }[] = [
  { id: "none", label: "No room", tool: null, accent: "#4da3ff" },
  { id: "brand", label: "Branding", tool: "pen", accent: "#ffb547" },
  { id: "social", label: "Thumbnails", tool: "phone", accent: "#ff6b8b" },
  { id: "print", label: "Posters & Print", tool: "roller", accent: "#3ee0c0" },
  { id: "web", label: "Web & UI", tool: "keyboard", accent: "#4da3ff" },
];
const MOODS: Mood[] = ["idle", "happy", "blink", "thinking", "error", "boot", "sleep", "drowsy", "surprised", "embarrassed", "proud", "wink", "excited"];

// Hero boot sequence from the design system (about 1.8 s, then settle to idle).
const BOOT: [number, Mood, string][] = [
  [0, "boot", ""],
  [300, "boot", "BOOT"],
  [600, "boot", "98%"],
  [1200, "blink", ""],
  [1500, "happy", ""],
  [2600, "idle", ""],
];

export default function PixoLab() {
  const [mood, setMood] = useState<Mood>("boot");
  const [bootText, setBootText] = useState("");
  const [room, setRoom] = useState(ROOMS[0]);
  const [reduced, setReduced] = useState(false);
  const timers = useRef<number[]>([]);

  const runBoot = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = BOOT.map(([at, m, text]) =>
      window.setTimeout(() => {
        setMood(m);
        setBootText(text);
      }, at)
    );
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    if (mq.matches) setMood("idle");
    else runBoot();
    const t = timers.current;
    return () => t.forEach(clearTimeout);
  }, [runBoot]);

  const pickMood = (m: Mood) => {
    timers.current.forEach(clearTimeout);
    setMood(m);
    setBootText(m === "boot" ? "BOOTING" : "");
  };

  return (
    <main className="lab">
      <aside className="lab-panel">
        <div className="lab-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/pixo-mark.svg" alt="" width={28} height={28} /> PIXO
        </div>
        <div>
          <p className="eyebrow">Model preview · v1</p>
          <h1>Meet PIXO in 3D</h1>
        </div>
        <p>Move your mouse and PIXO follows it. Drag the scene to turn around it. Pick a face or a room to see each state from the design system.</p>

        <section>
          <p className="eyebrow">Face</p>
          <div className="chips" role="group" aria-label="Face">
            {MOODS.map((m) => (
              <button key={m} className="chip" aria-pressed={mood === m} onClick={() => pickMood(m)}>
                {m}
              </button>
            ))}
          </div>
        </section>

        <section>
          <p className="eyebrow">Room and tool</p>
          <div className="chips" role="group" aria-label="Room">
            {ROOMS.map((r) => (
              <button
                key={r.id}
                className="chip"
                aria-pressed={room.id === r.id}
                style={{ ["--chip-fill" as string]: r.accent }}
                onClick={() => setRoom(r)}
              >
                <span className="chip-dot" aria-hidden="true" />
                {r.label}
              </button>
            ))}
          </div>
        </section>

        <button className="btn" onClick={runBoot}>
          Replay the boot
        </button>
        <p className="hint">Idle blinks every 3 to 6 seconds.</p>
      </aside>

      <section className="lab-stage">
        <PixoStage mood={mood} bootText={bootText} accent={room.accent} tool={room.tool} reducedMotion={reduced} />
        <div className="status" aria-live="polite">
          {mood.toUpperCase()} · {room.tool ? room.label.toUpperCase() : "STUDIO"}
        </div>
      </section>
    </main>
  );
}
