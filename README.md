<div align="center">

# MW-AM Receiver — Team 23

**531–1602 kHz Medium-Wave Analog AM Radio & Interactive 3D PCB Showcase**

[![React 19](https://img.shields.io/badge/React-19-09090B?style=flat-square&logo=react&logoColor=38BDF8)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-09090B?style=flat-square&logo=typescript&logoColor=38BDF8)](https://www.typescriptlang.org/)
[![Three.js / R3F](https://img.shields.io/badge/Three.js-R3F-09090B?style=flat-square&logo=threedotjs&logoColor=FAFAFA)](https://docs.pmnd.rs/react-three-fiber)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-09090B?style=flat-square&logo=tailwindcss&logoColor=38BDF8)](https://tailwindcss.com/)
[![Vite](https://img.shields.io/badge/Vite-6-09090B?style=flat-square&logo=vite&logoColor=EAB308)](https://vite.dev/)

<br />

**[Live Interactive Showcase →](https://islamelrefaey.github.io/A-m-Radio-Wepsite/)**

<br />

<img src="./public/media/home/hero-pcb-macro.webp" alt="Team 23 Final Unified 9 V Single-Sided AM Radio PCB" width="100%" />

</div>

---

## About the Project

This repository pairs a real **531–1602 kHz Tuned Radio-Frequency (TRF) AM radio receiver**—designed, hand-wound, etched, and assembled on a single-sided **9 V** copper PCB—with an **interactive web showcase**. Explore a real-time **3D PCB digital twin** with controllable `D5`–`D9` signal-meter LEDs, interactive breadboard and soldered dot-board diagrams, clickable vector schematics across every stage, and live over-the-air reception demos.

---

## Hardware & Circuit Gallery

<table>
  <tr>
    <td align="center" width="33%">
      <img src="./public/media/home/pcb-closeup-leds-ics.webp" alt="Populated Final PCB — ICs and LED Array" width="100%" />
      <br /><sub><b>Final Populated PCB</b><br />LM386, LM358, LM339 &amp; 5-LED Array</sub>
    </td>
    <td align="center" width="33%">
      <img src="./public/media/home/pcb-bottom-copper.webp" alt="Single-Sided Etched Bottom Copper Layer" width="100%" />
      <br /><sub><b>Etched Copper Layer</b><br />Single-Sided Routing &amp; Hand-Soldered Joints</sub>
    </td>
    <td align="center" width="33%">
      <img src="./public/media/home/home-enclosure-hero.webp" alt="Custom Matte-Black Radio Enclosure" width="100%" />
      <br /><sub><b>Enclosed Receiver</b><br />Matte-Black Housing &amp; Front Tuning Panel</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <img src="./public/media/m1/m1-breadboard-esp32-setup.webp" alt="Milestone 1 — Hand-Wound LC Tank and Detector Breadboard" width="100%" />
      <br /><sub><b>M1 · LC Tank &amp; Detector</b><br />75-Turn PVC Coil, VC1 &amp; 1N60P Stage</sub>
    </td>
    <td align="center" width="33%">
      <img src="./public/media/m2/m2-breadboard-full.webp" alt="Milestone 2 — Two-Stage 2N3904 RF Amplifier Breadboard" width="100%" />
      <br /><sub><b>M2 · Dual RF Amplifier</b><br />Straight-Line 2× 2N3904 Anti-Oscillation Layout</sub>
    </td>
    <td align="center" width="33%">
      <img src="./public/media/m3/m3-dotboard-unified.webp" alt="Milestone 3 — Unified Soldered Dot-Board with LM386 Audio" width="100%" />
      <br /><sub><b>M3 · Unified Dot-Board</b><br />Soldered RF Front-End + LM386N-1 Audio Stage</sub>
    </td>
  </tr>
</table>

---

## The 4 Build Milestones (`M1 → M4`)

| Milestone | Stage | What It Added to the Signal Chain |
| :--- | :--- | :--- |
| **M1** | **Tuner & Peak Detector** | Hand-wound 75-turn copper coil (`L1`) on a 50 mm PVC former paired with a 20–280 pF variable tuning capacitor (`VC1`) to select medium-wave stations (`531–1602 kHz`), plus a standalone `1N60P` envelope detector (`R6` ∥ `C5`). |
| **M2** | **RF Amplifier & Biased Detector** | 6-turn inductive coupling link (`L2`), RF gain potentiometer (`RV1`), two cascaded self-biased `2N3904` common-emitter RF stages (`Q1`, `Q2`), and a forward-biased `1N4148` detector (`D2`) splitting demodulated audio (`OUT`) from carrier strength (`LEVEL`). |
| **M3** | **Soldered Dot-Board & Audio Power Stage** | Migrated the RF front-end onto a soldered perfboard and added an `LM386N-1` audio power amplifier (`U1`, `RV2` volume control, RF low-pass input filter `R7`/`C7`/`C8`), a `100 µH` output RF choke (`L3`) with Zobel damping (`R8`/`C9`), and `C10` driving an 8 Ω speaker (`LS1`). |
| **M4** | **4-LED Signal Meter & Unified 3D PCB** | Integrated all four stages onto one custom single-sided **9 V** etched copper PCB and added the signal-strength meter: blue reference `D5`, `LM358` zero-reference buffer and difference amplifier (`U2`), and `LM339` quad comparator (`U3`) driving the 4-color LED bar (`D6` Red → `D7` Orange → `D8` Yellow → `D9` Green). |

---

## Key Circuit Modifications

- **Blue Reference LED (`D5`) & `R11` Zeroing-Range Fix (`15 kΩ → 10 kΩ`):** Replacing the baseline red reference LED with a blue LED raised the reference voltage enough to saturate the single-supply `LM358` output to ground. Lowering `R11` from `15 kΩ` to `10 kΩ` restored clean zero calibration via `RV3` with substantially wider margin across real-world `2N3904` batches.
- **Anti-Motorboating Reservoir (`C15 = 220 µF`):** Added a local `220 µF` electrolytic capacitor (`C15`) directly across `LM386` Pin 6 in parallel with `C11` (`0.1 µF`) to absorb 8 Ω speaker current peaks locally and eliminate low-frequency rail pulsing on a single battery.
- **Per-Stage Protection & Rail-Isolation Diodes (`D1`, `D3`, `D4`):** Extended reverse-polarity protection beyond the RF stage (`D1`) by adding `D3` on the audio rail and `D4` on the meter rail, isolating each stage's decoupling capacitors from inter-stage supply transients.
- **Unified Single-Battery 9 V Bus & Isolation Jumpers (`J1`, `J2`, `OUT/IN`, `LEVEL`):** Consolidated separate multi-battery packs into one 9 V supply while keeping removable headers so individual stages can be isolated and calibrated independently on the bench.
- **RF Stability & Etched PCB Transition:** Enforced a straight-line breadboard gap (`≥ 10` empty rows between `Q1` input and `Q2` output) during M2 prototyping, added the `100 µH` speaker-lead RF choke (`L3`) in M3, and transitioned to a rigid single-sided etched PCB with board-mounted `VC1` and a 4-color tuning bar (`D6`–`D9`) to eliminate stray breadboard capacitance and wiring feedback.

---

## Local Run

```bash
npm install
npm run dev      # Start local dev server
npm run build    # Type-check and build production bundle
```

---

## Credits

**Team 23** — *ELEG103 · Analog and Digital Electronics*  
Systems & Biomedical Engineering (SBME) Department, Cairo University (Fall 2026)

- **Team Members:** Islam Mahmoud Abdelmoneim, Rahma Ashraf Mohamed, Fady Nasser Aziz, Joyce Wael Fathy
- **Course Staff:** Dr. Asem Alaa · TAs Sara Habo, Mikhail Nady Daoud
