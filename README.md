# Maison Aurelle — Interior Design Experience

An interactive concept portfolio for commercial interior design, combining an editorial website with browser-based 3D architectural walkthroughs. It presents illustrative workspace and reception designs rather than completed client commissions.

## Features

- Interactive visitor lounge, material library, office walkthrough and assembly sequence.
- Blender models, camera paths and a shared 3D renderer for the office scene and cutaway.
- Project gallery, studio notes, services and an enquiry form for workplace fit-outs.

## Tech stack

Next.js 16, React 19, TypeScript, Three.js, React Three Fiber, Drei, GSAP, Lenis, Zustand and Tailwind CSS.

## Run locally

Use a current Node.js LTS release, npm, and a browser with WebGL support.

```bash
git clone https://github.com/Gustavo007-del/interiordesign.git
cd interiordesign
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). To validate and build:

```bash
npm run typecheck
npm run build
npm start
```

With the development server running on port 3000 and Chrome installed, run `npm run check:room` and `npm run check:site` to exercise the scene and site flows.

## Project layout

- `app/` — Next.js pages and routing.
- `components/` — page sections and interactive rendering.
- `blender/` — editable architectural model assets.
- `public/` — browser-served assets.
- `scripts/` — asset and verification scripts.
- [PHASE-2.md](PHASE-2.md) — commercial walkthrough implementation notes.

## Deployment notes

Local enquiries are saved by the server-side enquiry route. Before a production launch, configure a durable lead destination, ensure submitted details are protected, and confirm the studio identity, budget ranges and contact information. The portfolio models and figures are illustrative.
