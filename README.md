# PIXO Portfolio

The new portfolio, hosted by PIXO (a small robot with a CRT screen for a head). It replaces the space portfolio.

- Decisions: `D:\space portfolio\ROBOT-PORTFOLIO.md`
- Design system: https://claude.ai/artifact/NXjHxEVhi8gKMrzzqGQFKv and the PDF `D:\space portfolio\pixo-ds\PIXO-Design-System.pdf`

## Run

```
npm install
npm run dev
```

Then open http://localhost:3100.

## What is here (step 1: the 3D model)

- `src/components/pixo/Pixo.tsx`: PIXO built in Three.js (React Three Fiber) with PBR materials. The head follows the mouse (about 15 degrees), PIXO floats on a 4 s loop, and idle blinks every 3 to 6 s.
- `src/components/pixo/faces.ts`: the CRT face drawn on a canvas texture. Same 5x5 eye maps as the design system (boot, idle, happy, blink, thinking, error).
- `src/components/pixo/Tools.tsx`: the tool for each room: pen, phone, paint roller, keyboard.
- `src/app/page.tsx`: preview page to try every face and room, and replay the boot sequence.
- `src/app/tokens.css`: generated from the design system's `tokens.json`.
