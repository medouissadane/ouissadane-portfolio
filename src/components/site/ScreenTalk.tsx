"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BLUSH, eyePair, Face } from "@/components/pixo/faces";
import { Beat, Fx, FX_MS, Line, TYPE_MS } from "@/content/script";

type Props = {
  lines: Line[];
  /** start when true */
  active: boolean;
  /** the voice recording; each line plays its own slice when sound is on */
  voice: React.RefObject<HTMLAudioElement | null>;
  soundOn: boolean;
  onDone: () => void;
};

/** Faces an effect borrows for its moment (others keep the line's face). */
const FX_FACE: Partial<Record<Fx, Face>> = { yawn: "sleep", gasp: "surprised", nervous: "embarrassed", chuckle: "happy" };
const SCRAMBLE = "#@$%&*!?/<>=+~^";

type Slot = { beat: Beat; start: number; dur: number };

/** Where each beat sits on the line's clock (ms from the line's start). */
function plan(line: Line, voiced: boolean) {
  const slots: Slot[] = [];
  let end: number;
  if (voiced) {
    const t0 = line.beats[0].at[0];
    for (const beat of line.beats) slots.push({ beat, start: (beat.at[0] - t0) * 1000, dur: (beat.at[1] - beat.at[0]) * 1000 });
    end = (line.beats[line.beats.length - 1].at[1] - t0) * 1000 + 450;
  } else {
    let t = 0;
    for (const beat of line.beats) {
      const dur = "say" in beat ? beat.say.length * TYPE_MS : FX_MS[beat.fx];
      slots.push({ beat, start: t, dur });
      t += dur + 160;
    }
    end = t + (line.hold ?? 900);
  }
  return { slots, end };
}

/**
 * PIXO talking: his eyes at the top of the screen, the words he types below, and the sounds he makes
 * (beeps, gasps, glitches...) shown as effects with no words. Shares the 1140 x 840 px layer with the broadcast.
 */
export function ScreenTalk({ lines, active, voice, soundOn, onDone }: Props) {
  const [i, setI] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [voiced, setVoiced] = useState(false); // sound state frozen for the current line
  const done = useRef(false);
  const sound = useRef(soundOn);
  sound.current = soundOn;

  const line = lines[Math.min(i, lines.length - 1)];
  const { slots, end } = useMemo(() => plan(line, voiced), [line, voiced]);

  // run one line: play its slice of the recording and tick its clock
  useEffect(() => {
    if (!active || done.current) return;
    if (i >= lines.length) {
      done.current = true;
      onDone();
      return;
    }
    const v = sound.current;
    setVoiced(v);
    setElapsed(0);
    const ln = lines[i];
    const total = plan(ln, v).end;
    const a = voice.current;
    let stop = 0;
    if (v && a) {
      const from = ln.beats[0].at[0];
      const to = ln.beats[ln.beats.length - 1].at[1];
      a.currentTime = from;
      a.play().catch(() => {
        /* blocked: the screen keeps going */
      });
      stop = window.setTimeout(() => a.pause(), (to - from) * 1000);
    }
    const t0 = performance.now();
    const tick = window.setInterval(() => setElapsed(performance.now() - t0), 40);
    const next = window.setTimeout(() => setI((n) => n + 1), total);
    return () => {
      clearInterval(tick);
      clearTimeout(next);
      clearTimeout(stop);
      a?.pause();
    };
  }, [active, i, lines, voice, onDone]);

  // turning the sound off mid-line stops the voice
  useEffect(() => {
    if (!soundOn) voice.current?.pause();
  }, [soundOn, voice]);

  // ---------- what is on screen right now
  let text = "";
  let fx: Fx | null = null;
  let typing = false;
  for (const s of slots) {
    if (elapsed < s.start) break;
    const p = Math.min(1, (elapsed - s.start) / Math.max(1, s.dur * ("say" in s.beat && voiced ? 0.92 : 1)));
    if ("say" in s.beat) {
      const n = Math.floor(p * s.beat.say.length);
      text += s.beat.say.slice(0, n);
      if (p < 1) typing = true;
    } else if (elapsed < s.start + s.dur) {
      fx = s.beat.fx;
    }
  }
  if (fx === "glitch") {
    // scramble what is already written
    text = text
      .split("")
      .map((c) => (c !== " " && Math.random() < 0.55 ? SCRAMBLE[Math.floor(Math.random() * SCRAMBLE.length)] : c))
      .join("");
  }
  const face: Face = (fx && FX_FACE[fx]) || line.face;
  const finished = elapsed >= (slots[slots.length - 1]?.start ?? 0) + (slots[slots.length - 1]?.dur ?? 0);
  const fullText = line.beats.map((b) => ("say" in b ? b.say : "")).join("");

  return (
    <div className={`talk ${active ? "on" : ""} ${fx ? `fx-${fx}` : ""}`}>
      <div className="talk-inner">
        <div className="talk-eyes" aria-hidden="true">
          {eyePair(face).map((map, e) => (
            <div key={e} className="talk-eye-wrap">
              <div className="talk-eye">
                {map.join("").split("").map((c, k) => (
                  <i key={k} className={c === "#" ? "on" : ""} />
                ))}
              </div>
              {BLUSH[face] && <span className="talk-blush" />}
              {e === 1 && <span className="talk-sweat" />}
            </div>
          ))}
        </div>
        <span className="talk-mouth" aria-hidden="true" />
        <div className="talk-beep" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <p className="talk-line" aria-hidden="true">
          <span>{text}</span>
          <span className={`talk-caret ${typing ? "is-typing" : ""}`}>_</span>
        </p>
      </div>
      {/* sound effects with no words */}
      <div className="talk-static" aria-hidden="true" />
      {/* the full line for screen readers, once it is done */}
      <span className="sr-only" aria-live="polite">
        {finished ? fullText : ""}
      </span>
    </div>
  );
}
