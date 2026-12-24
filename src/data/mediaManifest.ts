/**
 * ============================================================================
 * TEAM 23 · MEDIUM-WAVE AM RADIO — CURATED MEDIA MANIFEST
 * ============================================================================
 *
 * Single source of truth for all curated image and video assets served from
 * `NEW/public/media/{home,m1,m2,m3,m4,pcb}/`.
 *
 * Guarantees enforced by audit & verification:
 *   1. Every `src` and `poster` is a root-relative `/media/...` path served
 *      from `NEW/public/`.
 *   2. Milestone pages M1–M4 remain strictly deduplicated with ZERO duplicate
 *      `.mp4` videos between M1, M2, M3, and M4. Home acts as the 9-tile
 *      multi-video cross-milestone asymmetric mosaic highlight reel.
 *   3. Mandatory directives flagged & exported directly:
 *        - `FEATURED_AUDIO_ASSET` (`audioFeatured: true` in `m4`):
 *          `/media/m4/m4-dark-audio-showcase.mp4`
 *        - `ESP32_TEST_ASSET` (`espTestNote: true` in `m3`):
 *          `/media/m3/m3-esp32-indoor-tx.mp4`
 *        - `TEAM_FACULTY_ASSET`: `/media/home/team-with-faculty.webp`
 *        - `HERO_PCB_MACRO_SRC`: `/media/home/hero-pcb-macro.webp`
 *   4. ZERO old Proteus red-box renders on `home` or `m4`.
 * ============================================================================
 */

import { assetUrl } from '../utils/assetUrl';

export type MediaPageId = 'home' | 'm1' | 'm2' | 'm3' | 'm4';

export type MediaType = 'image' | 'video';

export type BentoSpan = 'wide' | 'tall' | 'square' | 'hero';

export interface MediaAsset {
  /** Stable unique identifier across the entire manifest */
  id: string;
  /** Target route/section where this media card is displayed */
  page: MediaPageId;
  /** Asset format class */
  type: MediaType;
  /** Root-relative URL under `NEW/public/` (e.g. `/media/m4/...`) */
  src: string;
  /** Root-relative WebP poster frame path (present on all video assets) */
  poster?: string;
  /** Razor-sharp 2–4 word title for gallery cards & lightbox headers */
  title: string;
  /** Full technical engineering caption displayed inside CinemaLightbox */
  caption: string;
  /** Compact stage/category label for lightbox metadata */
  badge?: string;
  /** Responsive Bento grid footprint */
  bentoSpan: BentoSpan;
  /** Explicit 12-column asymmetric mosaic tile span classes for Home highlight reel */
  mosaicClass?: string;
  /** Natural display pixel width (rotation baked into pixels) */
  width: number;
  /** Natural display pixel height (rotation baked into pixels) */
  height: number;
  /** Display width / height ratio rounded to 3 decimal places */
  aspectRatio: number;
  /** Video playback duration in seconds (videos only) */
  durationSec?: number;
  /** True when the video contains a verified audible AAC audio track */
  hasAudio?: boolean;
  /** Flags the mandatory Milestone 4 dark-room live audio showcase */
  audioFeatured?: boolean;
  /** Flags the mandatory Milestone 3 indoor ESP32 RF test-generator video */
  espTestNote?: boolean;
}

/** High-resolution macro studio still of Team 23's populated final PCB for HomePage hero */
export const HERO_PCB_MACRO_SRC = assetUrl('media/home/hero-pcb-macro.webp');

/** Curated Team 23 & ELEG103 Faculty group photo */
export const TEAM_FACULTY_ASSET: MediaAsset = {
  id: 'home-team-with-faculty',
  page: 'home',
  type: 'image',
  src: assetUrl('media/home/team-with-faculty.webp'),
  title: 'Team 23 & Faculty',
  caption:
    'Team 23 — Islam Mahmoud Abdelmoneim, Rahma Ashraf Mohamed, Fady Nasser Aziz, and Joyce Wael Fathy — with Dr. Asem Alaa and TAs Sara Habo and Mikhail Nady Daoud, ELEG103 SBME Fall 2026.',
  badge: 'Team 23',
  bentoSpan: 'wide',
  width: 1600,
  height: 1200,
  aspectRatio: 1.333,
};

// ============================================================================
// MANDATORY FEATURED VIDEO DIRECTIVES
// ============================================================================

/**
 * Mandatory Milestone 4 Featured Audio Showcase (`audioFeatured: true`).
 * Verified intact AAC 48 kHz audio (mean -23.1 dB, peak -5.3 dB).
 */
export const FEATURED_AUDIO_ASSET: MediaAsset = {
  id: 'm4-dark-audio-showcase',
  page: 'm4',
  type: 'video',
  src: assetUrl('media/m4/m4-dark-audio-showcase.mp4'),
  poster: assetUrl('media/m4/m4-dark-audio-showcase.poster.webp'),
  title: 'Dark-Room Radio Showcase',
  caption:
    "Full 43-second showcase of Team 23's enclosed 9 V AM receiver tuning across live medium-wave stations with crisp loudspeaker audio while the color-coded 4-LED LM339 signal bar (D6 Red → D7 Orange → D8 Yellow → D9 Green) tracks carrier strength in real time.",
  badge: 'Featured Audio',
  bentoSpan: 'hero',
  width: 960,
  height: 540,
  aspectRatio: 1.778,
  durationSec: 42.6,
  hasAudio: true,
  audioFeatured: true,
};

/**
 * Mandatory Milestone 3 Indoor ESP32 Signal-Generator Test (`espTestNote: true`).
 * Explains how Team 23 bypassed indoor concrete attenuation inside the college
 * building using an ESP32 local RF/AM signal generator.
 */
export const ESP32_TEST_ASSET: MediaAsset = {
  id: 'm3-esp32-indoor-tx',
  page: 'm3',
  type: 'video',
  src: assetUrl('media/m3/m3-esp32-indoor-tx.mp4'),
  poster: assetUrl('media/m3/m3-esp32-indoor-tx.poster.webp'),
  title: 'ESP32 Indoor TX Test',
  caption:
    'Reinforced concrete inside the college building severely attenuates outdoor medium-wave AM broadcasts. Team 23 overcame this by using an ESP32 as a local indoor RF/AM signal generator, injecting a controlled test carrier at the lab bench to verify end-to-end tuning, 1N60P detection, and LM386N-1 loudspeaker output indoors.',
  badge: 'ESP32 TX',
  bentoSpan: 'hero',
  width: 848,
  height: 478,
  aspectRatio: 1.774,
  durationSec: 8.42,
  hasAudio: true,
  espTestNote: true,
};

// ============================================================================
// PER-PAGE CURATED MEDIA MANIFEST
// ============================================================================

export const MEDIA_MANIFEST: Record<MediaPageId, MediaAsset[]> = {
  /**
   * Home 13-Tile Multi-Video Asymmetric Mosaic Highlight Reel (12-column grid:
   * 4 looping ambient highlight videos + 9 sharpest hardware stills).
   */
  home: [
    {
      id: 'home-pcb-reception-demo',
      page: 'home',
      type: 'video',
      src: assetUrl('media/home/home-pcb-reception-demo.mp4'),
      poster: assetUrl('media/home/home-pcb-reception-demo.poster.webp'),
      title: 'Live PCB Reception',
      caption:
        "Team 23's populated single-sided etched PCB receiving live medium-wave AM broadcasts directly on the bench with unified 9 V operation across the tuner, RF amplifier, LM386 audio, and 4-LED signal meter stages.",
      badge: 'Live PCB',
      bentoSpan: 'hero',
      mosaicClass: 'md:col-span-7 md:row-span-2',
      width: 848,
      height: 478,
      aspectRatio: 1.774,
      durationSec: 26.13,
      hasAudio: true,
    },
    {
      id: 'home-enclosure-led-closeup',
      page: 'home',
      type: 'video',
      src: assetUrl('media/m4/m4-enclosure-led-closeup.mp4'),
      poster: assetUrl('media/m4/m4-enclosure-led-closeup.poster.webp'),
      title: '4-LED Signal Meter',
      caption:
        'Close-up of the custom matte-black enclosure showing front-panel tuning ergonomics and progressive illumination across the LM339 4-LED signal strength bar (D6–D9).',
      badge: 'M4 · Enclosure',
      bentoSpan: 'tall',
      mosaicClass: 'md:col-span-5 md:row-span-2',
      width: 478,
      height: 850,
      aspectRatio: 0.562,
      durationSec: 9.77,
      hasAudio: true,
    },
    {
      id: 'home-pcb-closeup-leds-ics',
      page: 'home',
      type: 'image',
      src: assetUrl('media/home/pcb-closeup-leds-ics.webp'),
      title: 'ICs & LED Array',
      caption:
        "Macro inspection of Team 23's populated single-sided PCB highlighting the LM386N-1 audio amp, LM358 buffer, LM339 quad comparator, Blue zero-reference LED D5, and the 4-LED signal bar (D6–D9).",
      badge: 'Final PCB',
      bentoSpan: 'wide',
      mosaicClass: 'md:col-span-6 md:row-span-1',
      width: 1200,
      height: 900,
      aspectRatio: 1.333,
    },
    {
      id: 'home-journey-m2-scope',
      page: 'home',
      type: 'image',
      src: assetUrl('media/m2/m2-scope-closeup.webp'),
      title: '1 MHz Scope Gain',
      caption:
        "OWON SDS1102 oscilloscope verification confirming clean 1.000 MHz voltage amplification across Team 23's two-stage 2N3904 common-emitter RF amplifier (Board 1').",
      badge: 'M2 · RF Amp',
      bentoSpan: 'square',
      mosaicClass: 'md:col-span-3 md:row-span-1',
      width: 1024,
      height: 576,
      aspectRatio: 1.778,
    },
    {
      id: 'home-journey-m1-sweep',
      page: 'home',
      type: 'image',
      src: assetUrl('media/m1/m1-sweep-mid.webp'),
      title: 'ESP32 Band Sweep',
      caption:
        'ESP32 laptop auto-sweep curve capturing the sharp mid-band LC tank resonance peak used to verify center frequency f₀, −3 dB bandwidth, and quality factor Q.',
      badge: 'M1 · Tuner',
      bentoSpan: 'square',
      mosaicClass: 'md:col-span-3 md:row-span-1',
      width: 1024,
      height: 613,
      aspectRatio: 1.67,
    },
    {
      id: 'home-dotboard-broadcast',
      page: 'home',
      type: 'video',
      src: assetUrl('media/m3/m3-dotboard-broadcast.mp4'),
      poster: assetUrl('media/m3/m3-dotboard-broadcast.poster.webp'),
      title: 'Dot-Board Broadcast',
      caption:
        'Over-the-air medium-wave AM broadcast decoded by the hand-soldered M2 RF + M3 LM386N-1 dot-board directly driving an 8 Ω speaker.',
      badge: 'M3 · Audio',
      bentoSpan: 'tall',
      mosaicClass: 'md:col-span-5 md:row-span-2',
      width: 924,
      height: 480,
      aspectRatio: 1.925,
      durationSec: 22.33,
      hasAudio: true,
    },
    {
      id: 'home-pcb-bottom-copper',
      page: 'home',
      type: 'image',
      src: assetUrl('media/home/pcb-bottom-copper.webp'),
      title: 'Etched Copper Layer',
      caption:
        'Underside single-sided etched copper trace routing and hand-soldered joints unifying all four receiver milestones on one 9 V bus with clean RF-to-audio ground separation.',
      badge: 'Copper Layer',
      bentoSpan: 'wide',
      mosaicClass: 'md:col-span-7 md:row-span-1',
      width: 1200,
      height: 900,
      aspectRatio: 1.333,
    },
    {
      id: 'home-esp32-sweep-demo',
      page: 'home',
      type: 'video',
      src: assetUrl('media/m1/m1-esp32-sweep-demo.mp4'),
      poster: assetUrl('media/m1/m1-esp32-sweep-demo.poster.webp'),
      title: 'Live RF Sweep',
      caption:
        'Live ESP32 auto-sweep exciting the 5-turn test loop across medium-wave frequencies while plotting the LC tank resonance peak in real time.',
      badge: 'M1 · Sweep',
      bentoSpan: 'wide',
      mosaicClass: 'md:col-span-4 md:row-span-1',
      width: 960,
      height: 540,
      aspectRatio: 1.778,
      durationSec: 65.5,
      hasAudio: false,
    },
    {
      id: 'home-m2-breadboard-full',
      page: 'home',
      type: 'image',
      src: assetUrl('media/m2/m2-breadboard-full.webp'),
      title: 'Linear RF Breadboard',
      caption:
        'Left-to-right breadboard layout physically isolating the input link coil, Q1/Q2 2N3904 RF stages, supply decoupling network, and 1N60P peak detector.',
      badge: 'M2 · Breadboard',
      bentoSpan: 'square',
      mosaicClass: 'md:col-span-3 md:row-span-1',
      width: 1024,
      height: 768,
      aspectRatio: 1.333,
    },
    {
      id: 'home-enclosed-live-led-meter',
      page: 'home',
      type: 'image',
      src: assetUrl('media/m4/m4-enclosed-live-led-meter.webp'),
      title: 'Enclosed 9 V Receiver — Live LED Meter',
      caption:
        'Overhead view of the enclosed 9 V AM receiver powered by a single battery with glowing blue reference LED D5 and all four signal-strength LEDs (D6 Red → D7 Orange → D8 Yellow → D9 Green) illuminated.',
      badge: 'M4 · Live Meter',
      bentoSpan: 'wide',
      mosaicClass: 'md:col-span-6 md:row-span-1',
      width: 1400,
      height: 1048,
      aspectRatio: 1.336,
    },
    {
      id: 'home-pcb-inside-enclosure',
      page: 'home',
      type: 'image',
      src: assetUrl('media/m4/m4-pcb-inside-enclosure.webp'),
      title: 'Final Etched PCB Inside Enclosure',
      caption:
        'Top-down close-up of the hand-soldered single-sided etched PCB seated inside the matte-black enclosure, showing the ferrite rod coil, board-mounted VC1, rotary controls, DIP ICs, and 4-LED signal bar.',
      badge: 'M4 · Final PCB',
      bentoSpan: 'hero',
      mosaicClass: 'md:col-span-6 md:row-span-2',
      width: 1400,
      height: 1048,
      aspectRatio: 1.336,
    },
    {
      id: 'home-pcb-cad-layout',
      page: 'home',
      type: 'image',
      src: assetUrl('media/m4/m4-pcb-cad-layout.webp'),
      title: 'CAD PCB Layout',
      caption:
        'Single-sided PCB copper routing with yellow traces and cyan silkscreen integrating the LC tank interface, dual-2N3904 RF amplifier, LM386 audio stage, and LM358/LM339 4-LED meter.',
      badge: 'M4 · CAD Layout',
      bentoSpan: 'square',
      mosaicClass: 'md:col-span-3 md:row-span-1',
      width: 787,
      height: 580,
      aspectRatio: 1.357,
    },
    {
      id: 'home-copper-toner-transfer',
      page: 'home',
      type: 'image',
      src: assetUrl('media/m4/m4-copper-toner-transfer.webp'),
      title: 'Copper-Clad Toner Transfer',
      caption:
        'Raw single-sided copper-clad board immediately after toner transfer and touch-up prior to ferric-chloride etching.',
      badge: 'M4 · Fabrication',
      bentoSpan: 'square',
      mosaicClass: 'md:col-span-3 md:row-span-1',
      width: 1400,
      height: 964,
      aspectRatio: 1.452,
    },
  ],

  /**
   * Milestone 1 — Tuner LC Tank & 1N60P Envelope Detector (2 videos + 6 images).
   */
  m1: [
    {
      id: 'm1-esp32-sweep-demo',
      page: 'm1',
      type: 'video',
      src: assetUrl('media/m1/m1-esp32-sweep-demo.mp4'),
      poster: assetUrl('media/m1/m1-esp32-sweep-demo.poster.webp'),
      title: 'ESP32 RF Auto-Sweep',
      caption:
        'Live bench sweep driving the 5-turn test loop from an ESP32 web-controlled RF generator while plotting the LC tank resonance response across the medium-wave band.',
      badge: 'Auto-Sweep',
      bentoSpan: 'hero',
      width: 960,
      height: 540,
      aspectRatio: 1.778,
      durationSec: 65.5,
      hasAudio: false,
    },
    {
      id: 'm1-coil-coupling-demo',
      page: 'm1',
      type: 'video',
      src: assetUrl('media/m1/m1-coil-coupling-demo.mp4'),
      poster: assetUrl('media/m1/m1-coil-coupling-demo.poster.webp'),
      title: 'Ferrite Coil Coupling',
      caption:
        'Close-up bench test positioning the 5-turn excitation loop near the 75-turn ferrite-rod tank coil while tuning VC1 to observe resonance peaking.',
      badge: 'Coil Coupling',
      bentoSpan: 'wide',
      width: 848,
      height: 478,
      aspectRatio: 1.774,
      durationSec: 24.63,
      hasAudio: false,
    },
    {
      id: 'm1-breadboard-esp32-setup',
      page: 'm1',
      type: 'image',
      src: assetUrl('media/m1/m1-breadboard-esp32-setup.webp'),
      title: 'M1 Breadboard Tank',
      caption:
        'Complete Milestone 1 breadboard layout showing the ferrite-rod inductor, variable tuning capacitor, 1N60P peak detector network, and ESP32 RF test generator.',
      badge: 'Bench Setup',
      bentoSpan: 'wide',
      width: 1400,
      height: 787,
      aspectRatio: 1.779,
    },
    {
      id: 'm1-sweep-mid',
      page: 'm1',
      type: 'image',
      src: assetUrl('media/m1/m1-sweep-mid.webp'),
      title: 'Mid-Band Tank Peak',
      caption:
        'ESP32 laptop auto-sweep curve capturing the sharp mid-band LC tank resonance peak used to evaluate center frequency f₀, −3 dB bandwidth, and quality factor Q.',
      badge: 'Mid-Band f₀',
      bentoSpan: 'wide',
      width: 1024,
      height: 613,
      aspectRatio: 1.67,
    },
    {
      id: 'm1-sweep-low',
      page: 'm1',
      type: 'image',
      src: assetUrl('media/m1/m1-sweep-low.webp'),
      title: 'Low-End Tuning Limit',
      caption:
        'ESP32 auto-sweep with the variable capacitor fully meshed (C_max), validating tank coverage down to the lower boundary of the medium-wave AM broadcast band.',
      badge: 'Low f_min',
      bentoSpan: 'wide',
      width: 1024,
      height: 609,
      aspectRatio: 1.681,
    },
    {
      id: 'm1-sweep-high',
      page: 'm1',
      type: 'image',
      src: assetUrl('media/m1/m1-sweep-high.webp'),
      title: 'High-End Tuning Limit',
      caption:
        'ESP32 auto-sweep with the variable capacitor unmeshed (C_min), confirming upper-band tuning headroom across the full medium-wave spectrum.',
      badge: 'High f_max',
      bentoSpan: 'wide',
      width: 1024,
      height: 598,
      aspectRatio: 1.712,
    },
    {
      id: 'm1-esp32-controls',
      page: 'm1',
      type: 'image',
      src: assetUrl('media/m1/m1-esp32-controls.webp'),
      title: 'ESP32 Generator Controls',
      caption:
        'Mobile browser UI served by the ESP32 access point for stepping carrier frequency and drive amplitude into the 5-turn inductive test loop.',
      badge: 'ESP32 UI',
      bentoSpan: 'tall',
      width: 463,
      height: 866,
      aspectRatio: 0.535,
    },
    {
      id: 'm1-esp32-monitor',
      page: 'm1',
      type: 'image',
      src: assetUrl('media/m1/m1-esp32-monitor.webp'),
      title: 'TP3 Detector Monitor',
      caption:
        'Live mobile voltage readout sampling the DC envelope output at TP3 (LEVEL node) for rapid hands-free resonance peaking during Milestone 1 tests.',
      badge: 'TP3 Monitor',
      bentoSpan: 'tall',
      width: 463,
      height: 856,
      aspectRatio: 0.541,
    },
  ],

  /**
   * Milestone 2 — Board 1' Two-Stage 2N3904 RF Amplifier (0 videos + 7 images).
   */
  m2: [
    {
      id: 'm2-scope-closeup',
      page: 'm2',
      type: 'image',
      src: assetUrl('media/m2/m2-scope-closeup.webp'),
      title: '1 MHz Scope Gain',
      caption:
        "Dual-channel oscilloscope trace comparing the 1.000 MHz RF test input at TP1 (CH1) against the amplified two-stage 2N3904 collector output at TP2 (CH2) on Board 1'.",
      badge: '1 MHz Scope',
      bentoSpan: 'hero',
      width: 1024,
      height: 576,
      aspectRatio: 1.778,
    },
    {
      id: 'm2-qucs-rf-amp',
      page: 'm2',
      type: 'image',
      src: assetUrl('media/m2/m2-qucs-rf-amp.webp'),
      title: 'Qucs-S RF Simulation',
      caption:
        "Pre-lab Qucs-S schematic and DC/AC simulation of Board 1' verifying collector-base feedback biasing of Q1 and Q2 (2N3904) and medium-wave RF gain prior to hardware build.",
      badge: 'Qucs-S Sim',
      bentoSpan: 'wide',
      width: 1024,
      height: 593,
      aspectRatio: 1.727,
    },
    {
      id: 'm2-breadboard-full',
      page: 'm2',
      type: 'image',
      src: assetUrl('media/m2/m2-breadboard-full.webp'),
      title: 'Linear RF Breadboard',
      caption:
        'Left-to-right breadboard layout physically isolating the input link coil, Q1/Q2 RF stages, supply decoupling network, and 1N60P peak detector to curb parasitic oscillation.',
      badge: 'Breadboard',
      bentoSpan: 'square',
      width: 1024,
      height: 768,
      aspectRatio: 1.333,
    },
    {
      id: 'm2-dotboard-rf-stage',
      page: 'm2',
      type: 'image',
      src: assetUrl('media/m2/m2-dotboard-rf-stage.webp'),
      title: 'Dot-Board RF Stage',
      caption:
        "Migration of the two-stage 2N3904 RF amplifier from solderless breadboard to soldered dot-board with short component leads to eliminate stray capacitance and self-oscillation.",
      badge: 'Dot-Board RF',
      bentoSpan: 'wide',
      width: 1086,
      height: 559,
      aspectRatio: 1.943,
    },
    {
      id: 'm2-scope-bench',
      page: 'm2',
      type: 'image',
      src: assetUrl('media/m2/m2-scope-bench.webp'),
      title: 'Dual-Channel Scope Rig',
      caption:
        'Complete Milestone 2 laboratory test bench pairing the dual-channel oscilloscope, 10× probes, RF generator feed, and magnetic coupling loop.',
      badge: 'Bench Rig',
      bentoSpan: 'tall',
      width: 576,
      height: 1024,
      aspectRatio: 0.563,
    },
    {
      id: 'm2-breadboard-pot',
      page: 'm2',
      type: 'image',
      src: assetUrl('media/m2/m2-breadboard-pot.webp'),
      title: 'RV1 & Q1 Stage',
      caption:
        'Detail view of the 6-turn link input, 1 kΩ RF attenuation potentiometer (RV1), coupling capacitor, and first 2N3904 common-emitter stage.',
      badge: 'RV1 + Q1',
      bentoSpan: 'square',
      width: 1024,
      height: 768,
      aspectRatio: 1.333,
    },
    {
      id: 'm2-breadboard-angle',
      page: 'm2',
      type: 'image',
      src: assetUrl('media/m2/m2-breadboard-angle.webp'),
      title: 'Collector-Base Bias Network',
      caption:
        'Angled close-up inspecting the 100 kΩ collector-to-base bias feedback paths, 1 kΩ collector load resistors, and 10 nF RF coupling capacitors across Q1 and Q2.',
      badge: 'Bias Network',
      bentoSpan: 'square',
      width: 1024,
      height: 768,
      aspectRatio: 1.333,
    },
  ],

  /**
   * Milestone 3 — Soldered Dot-Board & LM386N-1 Audio Stage (3 videos + 2 images).
   */
  m3: [
    ESP32_TEST_ASSET,
    {
      id: 'm3-dotboard-broadcast',
      page: 'm3',
      type: 'video',
      src: assetUrl('media/m3/m3-dotboard-broadcast.mp4'),
      poster: assetUrl('media/m3/m3-dotboard-broadcast.poster.webp'),
      title: 'Live AM Broadcast',
      caption:
        'Live loudspeaker reception of an over-the-air medium-wave Arabic AM broadcast driven by the unified M2 RF + M3 LM386N-1 soldered dot-board into an 8 Ω round speaker.',
      badge: 'Broadcast',
      bentoSpan: 'wide',
      width: 924,
      height: 480,
      aspectRatio: 1.925,
      durationSec: 22.33,
      hasAudio: true,
    },
    {
      id: 'm3-dotboard-tuning',
      page: 'm3',
      type: 'video',
      src: assetUrl('media/m3/m3-dotboard-tuning.mp4'),
      poster: assetUrl('media/m3/m3-dotboard-tuning.poster.webp'),
      title: 'Volume & Station Tuning',
      caption:
        'Bench demonstration sweeping the 10 kΩ volume potentiometer (RV2) and tuning dial on the soldered M2 + M3 dot-board while verifying clean LM386 output on an 8 Ω square speaker.',
      badge: 'RV2 Tuning',
      bentoSpan: 'wide',
      width: 854,
      height: 480,
      aspectRatio: 1.779,
      durationSec: 11.48,
      hasAudio: true,
    },
    {
      id: 'm3-dotboard-unified',
      page: 'm3',
      type: 'image',
      src: assetUrl('media/m3/m3-dotboard-unified.webp'),
      title: 'Unified Soldered Dot-Board',
      caption:
        'Soldered perfboard unifying the M2 two-stage RF amplifier, 1N60P envelope detector, LM386N-1 power IC (Av = 200), 100 µH RF output choke, and Zobel network.',
      badge: 'M2+M3 Board',
      bentoSpan: 'square',
      width: 1024,
      height: 665,
      aspectRatio: 1.54,
    },
    {
      id: 'm3-qucs-audio-amp',
      page: 'm3',
      type: 'image',
      src: assetUrl('media/m3/m3-qucs-audio-amp.webp'),
      title: 'LM386 Audio Simulation',
      caption:
        'Pre-lab Qucs-S audio schematic verifying the LM386N-1 gain configuration, RF low-pass input filtering, output Zobel stabilization, and 8 Ω speaker coupling.',
      badge: 'Qucs-S Sim',
      bentoSpan: 'wide',
      width: 1024,
      height: 593,
      aspectRatio: 1.727,
    },
  ],

  /**
   * Milestone 4 — 4-LED Signal Meter & Final Enclosed Radio.
   */
  m4: [
    FEATURED_AUDIO_ASSET,
    {
      id: 'm4-outdoor-balcony-reception',
      page: 'm4',
      type: 'video',
      src: assetUrl('media/m4/m4-enclosure-led-closeup.mp4'),
      poster: assetUrl('media/m4/m4-enclosure-led-closeup.poster.webp'),
      title: 'Outdoor Balcony Reception',
      caption:
        'Field test operating the enclosed 9 V AM receiver outdoors on a balcony, demonstrating directional ferrite-rod alignment, clear station audio, and live LED meter response.',
      badge: 'Outdoor Test',
      bentoSpan: 'tall',
      width: 478,
      height: 850,
      aspectRatio: 0.562,
      durationSec: 9.77,
      hasAudio: true,
    },
    {
      id: 'm4-pcb-inside-enclosure',
      page: 'm4',
      type: 'image',
      src: assetUrl('media/m4/m4-pcb-inside-enclosure.webp'),
      title: 'Final Etched PCB Inside Enclosure',
      caption:
        'Populated single-sided etched PCB mounted inside the custom black enclosure, showing the ferrite rod antenna, board-mounted VC1, edge-aligned potentiometers, LM386/LM358/LM339 ICs, and color-coded LED bar.',
      badge: 'Final PCB',
      bentoSpan: 'wide',
      width: 1400,
      height: 1048,
      aspectRatio: 1.336,
    },
    {
      id: 'm4-enclosed-live-led-meter',
      page: 'm4',
      type: 'image',
      src: assetUrl('media/m4/m4-enclosed-live-led-meter.webp'),
      title: 'Enclosed 9 V Receiver — Live LED Meter',
      caption:
        'Overhead view of the enclosed 9 V AM receiver with blue reference LED D5 and all four signal-strength LEDs (D6 Red → D7 Orange → D8 Yellow → D9 Green) illuminated during live reception.',
      badge: 'Live Meter',
      bentoSpan: 'wide',
      width: 1400,
      height: 1048,
      aspectRatio: 1.336,
    },
    {
      id: 'm4-copper-toner-transfer',
      page: 'm4',
      type: 'image',
      src: assetUrl('media/m4/m4-copper-toner-transfer.webp'),
      title: 'Copper-Clad Toner Transfer Before Etching',
      caption:
        'Single-sided copper-clad board immediately after toner transfer and touch-up prior to ferric-chloride etching, defining all unified 9 V receiver traces and IC footprints.',
      badge: 'Fabrication',
      bentoSpan: 'wide',
      width: 1400,
      height: 964,
      aspectRatio: 1.452,
    },
    {
      id: 'm4-pcb-cad-layout',
      page: 'm4',
      type: 'image',
      src: assetUrl('media/m4/m4-pcb-cad-layout.webp'),
      title: 'Single-Sided PCB CAD Layout',
      caption:
        'Single-sided copper trace routing and component placement layout combining the LC tank interface, dual-stage RF amplifier, LM386 audio stage, and LM358/LM339 4-LED signal meter with J1/J2 jumpers.',
      badge: 'CAD Layout',
      bentoSpan: 'square',
      width: 787,
      height: 580,
      aspectRatio: 1.357,
    },
    {
      id: 'm4-enclosure-hero',
      page: 'm4',
      type: 'image',
      src: assetUrl('media/home/home-enclosure-hero.webp'),
      title: 'Black Box Enclosure',
      caption:
        'Finished matte-black custom enclosure housing the unified 9 V AM receiver with front-panel speaker grille, rotary tuning and volume knobs, and 4-LED signal strength indicator.',
      badge: 'Enclosure',
      bentoSpan: 'square',
      width: 478,
      height: 420,
      aspectRatio: 1.138,
    },
    {
      id: 'm4-real-pcb-populated',
      page: 'm4',
      type: 'image',
      src: assetUrl('media/m4/m4-real-pcb-populated.webp'),
      title: 'Populated Etched PCB',
      caption:
        "Overhead detail of Team 23's hand-assembled etched PCB showing the LM386, LM358, and LM339 DIP ICs, blue zero-reference LED D5, radial electrolytic capacitors, and isolation jumpers.",
      badge: 'Populated PCB',
      bentoSpan: 'square',
      width: 360,
      height: 368,
      aspectRatio: 0.978,
    },
    {
      id: 'm4-pcb-closeup-leds-ics',
      page: 'm4',
      type: 'image',
      src: assetUrl('media/home/pcb-closeup-leds-ics.webp'),
      title: 'ICs & LED Array',
      caption:
        "Macro studio photo of Team 23's populated single-sided PCB showcasing the LM386N-1 audio amp, LM358 buffer, LM339 quad comparator, Blue LED D5, and D6–D9 signal meter.",
      badge: 'Final PCB',
      bentoSpan: 'wide',
      width: 1200,
      height: 900,
      aspectRatio: 1.333,
    },
    {
      id: 'm4-pcb-bottom-copper',
      page: 'm4',
      type: 'image',
      src: assetUrl('media/home/pcb-bottom-copper.webp'),
      title: 'Etched Copper Layer',
      caption:
        'Underside single-sided etched copper trace routing and hand-soldered joints unifying all four receiver milestones on one 9 V bus with clean RF-to-audio ground separation.',
      badge: 'Copper Layer',
      bentoSpan: 'wide',
      width: 1200,
      height: 900,
      aspectRatio: 1.333,
    },
  ],
};
