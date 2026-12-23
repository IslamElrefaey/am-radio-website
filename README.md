# MW-AM Receiver · Team 23 Engineering Showcase

Interactive hardware documentation and 3D PCB showcase for **Team 23's Medium-Wave AM Radio Receiver (531–1602 kHz)** — built for **ELEG103 · Analog and Digital Electronics** at the **Systems & Biomedical Engineering (SBME) Department, Cairo University** (Fall 2026).

- **Team 23:** Islam Mahmoud Abdelmoneim, Rahma Ashraf Mohamed, Fady Nasser Aziz, Joyce Wael Fathy
- **Lecturer:** Dr. Asem Alaa
- **Teaching Assistants:** Sara Habo, Mikhail Nady Daoud


## What's Inside

- **Overview:** Full-bleed Cycles macro hero, direct interactive 3D PCB inspector pop-up, 12-column multi-video bench highlight mosaic, and Team 23 & Faculty gallery.
- **Milestones `M1`–`M4`:** Interactive 2D Breadboard (`M1`, `M2`), Soldered Dot-Board (`M3`), IEEE/IEC Vector Schematics, unified full-radio vector schematic (`M1`–`M4` with interactive zone isolation), KaTeX LC Tank & Blue-LED (`D5` + `R11 = 10 kΩ`) simulators, and the real-time Three.js 3D PCB with controllable `D5`–`D9` LEDs.
- **Live Reception Audio:** Full-width dark-room showcase player with a real-time Web Audio API waveform visualizer.

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## Updating Official Lab Measurements

All **13 official Part B measurement tables** (`LAB2`–`LAB5`, `164` experimental slots across `M1`–`M4`) live in a single centralized file:

- `src/data/measurements.ts`

Every experimental value starts as `null` (rendered cleanly as `—` inside each milestone's **Measurements** modal). To populate final bench measurements, replace any `null` inside `rows[].values` or `extraFields[].value` with a `number` or formatted `string` and rebuild.

## Deployment

Pushes to `main` automatically build and deploy to GitHub Pages via `.github/workflows/deploy.yml` with subpath-safe relative URLs (`base: './'`).
