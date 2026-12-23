/**
 * ============================================================================
 * TEAM 23 · MEDIUM-WAVE AM RADIO — TECHNICAL CONTENT & ENGINEERING DATA
 * ============================================================================
 *
 * Strictly Part B (Medium-Wave AM Radio: M1–M4) extracted from LAB2–LAB5 PDFs
 * and verified against Team 23's final Proteus schematic (`Radio.PDF`) and
 * single-sided copper layout (`radio-pcb.pdf`).
 *
 * Zero Part A content. Zero placeholder experimental measurements (all
 * experimental slots live in `NEW/src/data/measurements.ts` as `null`).
 * ============================================================================
 */

import type { MilestoneId } from './measurements';

export type SpecAccent = 'copper' | 'cyan' | 'amber' | 'emerald' | 'rose';

export interface SpecChip {
  label: string;
  value: string;
  accent?: SpecAccent;
}

export interface ProjectMetadata {
  teamNumber: string;
  teamName: string;
  projectTitle: string;
  projectSubtitle: string;
  department: string;
  courseCode: string;
  courseTitle: string;
  courseDisplay: string;
  semester: string;
  lecturer: string;
  teachingAssistants: string[];
  members: string[];
  bandLabel: string;
  architectureLabel: string;
}

export interface SignalChainBlock {
  id: MilestoneId;
  code: 'M1' | 'M2' | 'M3' | 'M4';
  title: string;
  role: string;
  inputNode: string;
  outputNode: string;
  signalDomain: string;
  keyParts: string;
  accent: SpecAccent;
}

export interface ComponentSpec {
  designator: string;
  part: string;
  value: string;
  role: string;
  modified?: boolean;
  modificationTag?: string;
}

export interface TestPointSpec {
  id: string;
  node: string;
  stage: MilestoneId;
  instrument: string;
  role: string;
}

export interface EquationSpec {
  id: string;
  title: string;
  /** Valid KaTeX LaTeX expression */
  latex: string;
  variables: string;
  note?: string;
}

export interface ChallengeFix {
  id: string;
  title: string;
  category: 'RF Layout' | 'Instrumentation' | 'Bias & Supply' | 'Filtering' | 'PCB & Enclosure';
  symptom: string;
  rootCause: string;
  fix: string;
  impact: string;
}

export interface MilestoneData {
  id: MilestoneId;
  code: 'M1' | 'M2' | 'M3' | 'M4';
  labRef: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  summary: string;
  specChips: SpecChip[];
  objectives: string[];
  gradingCriteria: string[];
  testPoints: TestPointSpec[];
  components: ComponentSpec[];
  equations: EquationSpec[];
  challengesAndFixes: ChallengeFix[];
}

export interface BlueLedComparisonCase {
  id: 'lab-original' | 'unmodified-blue' | 'final-fix';
  label: string;
  ledType: string;
  ledDrop_V: number;
  r10_kOhm: number;
  rv3_kOhm: number;
  r11_kOhm: number;
  rTot_kOhm: number;
  vzMin_V: number;
  vzMax_V: number;
  vzSpan_V: number;
  levelMin_V: number;
  levelMax_V: number;
  levelWidth_V: number;
  sensitivity_mVPerDeg: number;
  status: 'baseline' | 'failure' | 'final';
  verdict: string;
}

export interface LadderTapComparison {
  tap: 'T1' | 'T2' | 'T3' | 'T4';
  comparator: string;
  schematicLed: string;
  ratioFraction: string;
  lab5_6V_V: number;
  final_9V_postD4_V: number;
  deltaLevel_6V_mV: number;
  deltaLevel_9V_mV: number;
}

export interface EngineeringModification {
  id:
    | 'blue-led-r11'
    | 'c15-decoupling'
    | 'protection-diodes'
    | 'unified-9v-jumpers'
    | 'etched-pcb-color-meter';
  number: string;
  title: string;
  shortTitle: string;
  stageScope: string;
  designators: string[];
  highlightMetric: string;
  problem: string;
  solution: string;
  engineeringImpact: string[];
  equations?: EquationSpec[];
  tradeoffNote?: string;
}

export interface OverviewData {
  eyebrow: string;
  headline: string;
  subheadline: string;
  heroSpecs: SpecChip[];
  signalChain: SignalChainBlock[];
  guideGradingPillars: {
    title: string;
    detail: string;
  }[];
}

// ============================================================================
// 1. VERIFIED PROJECT & TEAM METADATA
// ============================================================================

export const PROJECT_METADATA: ProjectMetadata = {
  teamNumber: '23',
  teamName: 'Team 23',
  projectTitle: 'Medium-Wave AM Radio',
  projectSubtitle: 'Four-Stage Tuned Radio-Frequency Receiver on a Unified 9 V Single-Sided PCB',
  department: 'SBME Department',
  courseCode: 'ELEG103',
  courseTitle: 'Analog and Digital Electronics',
  courseDisplay: 'ELEG103 · Analog and Digital Electronics',
  semester: 'Fall 2026',
  lecturer: 'Dr. Asem Alaa',
  teachingAssistants: ['Sara Habo', 'Mikhail Nady Daoud'],
  members: [
    'Islam Mahmoud Abdelmoneim',
    'Rahma Ashraf Mohamed',
    'Fady Nasser Aziz',
    'Joyce Wael Fathy',
  ],
  bandLabel: '531–1602 kHz MW AM',
  architectureLabel: 'Single-Battery 9 V Unified PCB',
};

// ============================================================================
// 2. OVERVIEW & END-TO-END SIGNAL CHAIN
// ============================================================================

export const OVERVIEW_DATA: OverviewData = {
  eyebrow: 'SBME · ELEG103 · TEAM 23 HARDWARE GUIDE',
  headline: 'Medium-Wave AM Radio',
  subheadline:
    'Discrete 531–1602 kHz TRF receiver engineered from a hand-wound 75-turn LC tank through dual 2N3904 RF gain, LM386 speaker drive, and a calibrated 4-LED signal meter on one 9 V copper PCB.',
  heroSpecs: [
    { label: 'MW Band', value: '531–1602 kHz', accent: 'cyan' },
    { label: 'LC Tank', value: '75 turns · 20–280 pF', accent: 'copper' },
    { label: 'RF Amp', value: '2× 2N3904 CE', accent: 'amber' },
    { label: 'Audio Stage', value: 'LM386 (Gain = 200)', accent: 'emerald' },
    { label: 'Zero-Range Fix', value: 'Blue D5 · R11: 15 → 10 kΩ', accent: 'cyan' },
    { label: 'Supply Rail', value: 'Unified 9 V + C15 220 µF', accent: 'copper' },
  ],
  signalChain: [
    {
      id: 'm1',
      code: 'M1',
      title: 'Tuner & Tank',
      role: 'Selects one MW carrier by LC resonance',
      inputNode: 'MW EM Waves',
      outputNode: 'TP1 / 6-turn L2',
      signalDomain: '531–1602 kHz · µV–mV RF',
      keyParts: '75-turn L1 · VC1 (20–280 pF)',
      accent: 'copper',
    },
    {
      id: 'm2',
      code: 'M2',
      title: 'RF Amp & Detector',
      role: 'Amplifies carrier & strips audio envelope',
      inputNode: 'IN (RV1)',
      outputNode: 'OUT (AC) & LEVEL (DC)',
      signalDomain: 'Hundreds of mV RF → mV Audio',
      keyParts: 'Q1, Q2 (2N3904) · D2 (1N4148)',
      accent: 'amber',
    },
    {
      id: 'm3',
      code: 'M3',
      title: 'Audio Power Amp',
      role: 'Filters RF & drives 8 Ω moving-coil speaker',
      inputNode: 'IN (RV2)',
      outputNode: 'SPK (LS1 · 8 Ω)',
      signalDomain: 'Av = 200 (46 dB) · Audio',
      keyParts: 'U1 LM386 · L3 100 µH · C15 220 µF',
      accent: 'emerald',
    },
    {
      id: 'm4',
      code: 'M4',
      title: '4-LED Signal Meter',
      role: 'Maps carrier LEVEL rise onto 4 threshold LEDs',
      inputNode: 'LEVEL (TP3)',
      outputNode: 'D6 Red → D9 Green',
      signalDomain: 'v_M = 11·LEVEL − 10·V_Z',
      keyParts: 'U2 LM358 · U3 LM339 · Blue D5',
      accent: 'cyan',
    },
  ],
  guideGradingPillars: [
    {
      title: 'Clarity & Signal Traceability',
      detail: 'Every node (TP1, TP2, TP3/LEVEL, OUT, v_M, V_Z) mapped directly to schematic designators.',
    },
    {
      title: 'Replication-Ready Hardware',
      detail: 'Exact coil dimensions, ≥10-row RF spacing, isolation jumpers, and component swaps documented.',
    },
    {
      title: 'Challenges & Engineering Fixes',
      detail: 'Root-cause math for Blue D5 + R11, C15 motorboating, β ≈ 350 bias shift, and indoor ESP32 testing.',
    },
    {
      title: 'Verified Empty Lab Schemas',
      detail: 'Every official Part B table (LAB2–LAB5) structured cleanly for final verified bench data.',
    },
  ],
};

// ============================================================================
// 3. MILESTONES M1–M4 (STRICTLY PART B)
// ============================================================================

export const MILESTONES: MilestoneData[] = [
  {
    id: 'm1',
    code: 'M1',
    labRef: 'LAB2 · Part B',
    title: "The Radio's Tuner & Detector",
    shortTitle: 'Tuner & Detector',
    subtitle: 'Hand-wound 75-turn resonant LC tank & 1N60P envelope detector',
    summary:
      'A 75-turn copper coil on 50 mm PVC resonates with a 20–280 pF variable capacitor across the 531–1602 kHz medium-wave band, while a 1N60P peak rectifier extracts the envelope at TP3.',
    specChips: [
      { label: 'Tank Coil', value: '75 turns · 50 mm PVC', accent: 'copper' },
      { label: 'Tuning Cap', value: '20–280 pF (VC1)', accent: 'cyan' },
      { label: 'MW Band', value: '531–1602 kHz', accent: 'amber' },
      { label: 'Detector τ', value: '15 kΩ ∥ 3.3 nF (49.5 µs)', accent: 'emerald' },
    ],
    objectives: [
      'Predict coil inductance L with Wheeler’s formula, resonant tuning limits (20 pF to 280 pF), 819 kHz tuning capacitance, and detector RC time constant.',
      'Wind 75 tight turns of 0.3 mm enamelled copper wire on a 50 mm PVC former (~25 mm winding length) and wire the AM section of VC1.',
      'Measure band edges, half-travel resonance f₀, −3 dB frequencies (f_low, f_high), and tank quality factor Q via an inductively coupled 5-turn test loop.',
      'Characterize the standalone 1N60P peak detector transfer curve (TP1 peak vs TP3 DC) across six generator levels, quantifying the diode dead zone.',
    ],
    gradingCriteria: [
      'Checkpoint 3 (LAB2): Demonstrate tank resonance at TP1 and detector DC output at TP3 to the M1 grader.',
      'Present completed LAB2 Tables 4, 5, and 6 inside the DIY static radio guide.',
      'Document build geometry, instrumentation workaround beyond the 20 kHz sound-card limit, and challenges met.',
    ],
    testPoints: [
      {
        id: 'TP1',
        node: 'Top of L1 ∥ VC1 tank',
        stage: 'm1',
        instrument: 'Oscilloscope (×10 probe only)',
        role: 'Resonant RF carrier peak voltage; ×1 probe (~100 pF) would detune tank.',
      },
      {
        id: 'TP3',
        node: 'Detector output (1N60P cathode / 15 kΩ ∥ 3.3 nF)',
        stage: 'm1',
        instrument: 'Multimeter DC / ESP32 GPIO34 ADC',
        role: 'DC level for steady test carrier; demodulated audio envelope for AM broadcasts.',
      },
    ],
    components: [
      {
        designator: 'L1',
        part: 'Hand-wound MW tank coil',
        value: '75 turns (0.3 mm Cu, Ø50 mm × 25 mm)',
        role: 'Primary tank inductor forming resonant LC band selector',
      },
      {
        designator: 'VC1',
        part: 'Variable tuning capacitor (AM section)',
        value: '20–280 pF',
        role: 'Sweeps resonant frequency f₀ across 531–1602 kHz medium-wave band',
      },
      {
        designator: 'Loop',
        part: '5-turn bench test loop (LAB2 only)',
        value: '5 turns coaxial coupling',
        role: 'Couples function generator / ESP32 test RF into L1 without loading TP1',
      },
      {
        designator: 'D_M1',
        part: '1N60P detector diode (M1 standalone)',
        value: 'Low-Vf point-contact diode',
        role: 'Rectifies positive RF peaks from TP1 to TP3 (replaced by biased D2 in M2)',
      },
      {
        designator: 'R6 / C5',
        part: 'Detector envelope RC network',
        value: '15 kΩ ∥ 3.3 nF',
        role: 'Smooths RF carrier cycles (RC ≈ 49.5 µs) while preserving audio envelope',
      },
    ],
    equations: [
      {
        id: 'm1-wheeler',
        title: "Wheeler's Single-Layer Coil Inductance",
        latex: String.raw`L \approx \frac{d^{2} n^{2}}{457\,d + 1016\,l}\;\;[\mu\text{H}]`,
        variables: 'n = 75 turns, d = 50 mm coil diameter, l ≈ 25 mm winding length',
      },
      {
        id: 'm1-resonance',
        title: 'LC Tank Resonant Frequency',
        latex: String.raw`f_{0} = \frac{1}{2\pi\sqrt{L C}}`,
        variables: 'L = tank inductance, C = tuning capacitance (20–280 pF + stray)',
      },
      {
        id: 'm1-qfactor',
        title: 'Tank Selectivity (Quality Factor)',
        latex: String.raw`Q = \frac{f_{0}}{f_{\text{high}} - f_{\text{low}}}`,
        variables: 'f_low, f_high = −3 dB frequencies where TP1 drops to 0.707× peak',
      },
      {
        id: 'm1-rc',
        title: 'Envelope Detector Time Constant',
        latex: String.raw`\tau_{\text{det}} = R C = 15\text{ k}\Omega \times 3.3\text{ nF} = 49.5\;\mu\text{s}`,
        variables: 'Slow enough to bridge 1 µs MW RF cycles, fast enough to track ≤ 5 kHz audio',
      },
    ],
    challengesAndFixes: [
      {
        id: 'm1-esp32-sweep',
        title: 'Testing 531–1602 kHz Without a Bench Sweep Generator',
        category: 'Instrumentation',
        symptom:
          'Laptop sound cards cap at ~20 kHz — roughly 28× below the bottom of the medium-wave band.',
        rootCause:
          'Audio DACs/ADCs cannot synthesize or sample 500 kHz–2.1 MHz RF carriers directly.',
        fix: 'Built a custom ESP32 RF sweep & live voltage monitor web app (hosted at 192.168.4.1) sweeping the test loop while sampling TP3 DC on GPIO34.',
        impact:
          'Enabled automated resonance peak detection, band-edge scans, and −3 dB Q-factor plots from any phone or laptop.',
      },
      {
        id: 'm1-probe-loading',
        title: 'Oscilloscope ×1 Probe Capacitance Detuning TP1',
        category: 'Instrumentation',
        symptom:
          'Connecting a ×1 scope probe directly to TP1 shifted f₀ sharply downward and reduced Q.',
        rootCause:
          'A ×1 probe adds ~100 pF directly across the 20–280 pF tuning capacitor.',
        fix: 'Switched both probe and oscilloscope channel to ×10 (~15 pF, compensated at 1 kHz) and cross-checked resonance passively at TP3.',
        impact:
          'Preserved true tank resonant frequency and accurate −3 dB bandwidth measurements.',
      },
      {
        id: 'm1-diode-deadzone',
        title: 'Unbiased Detector Dead Zone on Weak Signals',
        category: 'Bias & Supply',
        symptom:
          'Sub-100 mV RF swings at TP1 produced negligible DC rise at TP3.',
        rootCause:
          'Even a low-threshold 1N60P diode requires a few tenths of a volt before rectifying efficiently, while broadcast stations arrive in µV–mV.',
        fix: 'Characterized the threshold curve in LAB2 Table 6 to establish the exact pre-detection RF gain needed in M2.',
        impact:
          'Directly motivated M2’s two-stage 2N3904 RF amplifier and forward-biased 1N4148 detector.',
      },
    ],
  },

  {
    id: 'm2',
    code: 'M2',
    labRef: 'LAB3 · Part B',
    title: "Board 1′ RF Amplifier & Biased Detector",
    shortTitle: 'RF Amplifier',
    subtitle: 'Two collector-feedback 2N3904 CE stages & biased 1N4148 detector',
    summary:
      'A 6-turn inductive link feeds an RF gain control (RV1) and two self-biased 2N3904 common-emitter stages (Q1, Q2), lifting microvolt carriers hundreds of times before a forward-biased 1N4148 detector splits audio (OUT) from DC signal strength (LEVEL).',
    specChips: [
      { label: 'Link Coil', value: '6 turns over L1 GND end', accent: 'copper' },
      { label: 'RF Stages', value: '2× 2N3904 (RC 2 kΩ, RF 100 kΩ)', accent: 'amber' },
      { label: 'RF Gain Pot', value: 'RV1 = 1 kΩ', accent: 'cyan' },
      { label: 'Protection', value: 'D1 1N5819 + 220 Ω RC', accent: 'emerald' },
    ],
    objectives: [
      'Predict DC operating point (I_C, V_C1, V_C2) by hand (β = 100, V_BE = 0.7 V, V_R = 3.9 V) and simulate DC + AC gain (300 kHz – 3 MHz) in Qucs-S.',
      'Assemble Board 1′ strictly in a straight line on the breadboard with ≥ 10 empty rows between Q1 base and Q2 collector to prevent 1 MHz oscillation.',
      'Verify an oscillation-free TP2 across the full sweep of RV1 and measure RF gain at 531 kHz, 1 MHz, and 1.6 MHz through the 10 kΩ / 10 Ω (1000:1) test divider.',
      'Measure the biased 1N4148 detector response at 1 MHz and verify long-range coupled sensitivity with M1’s tank at ≥ 15 cm separation.',
    ],
    gradingCriteria: [
      'Checkpoint 3 (LAB3): Show linear breadboard build, clean oscillation-free TP2 across full RV1 rotation, completed Tables 4–7, and M1+M2 responding to the test loop.',
      'Document layout discipline, Qucs-S comparison, and real-world transistor β behavior in the DIY radio guide.',
    ],
    testPoints: [
      {
        id: 'IN',
        node: '6-turn link live end / RV1 top',
        stage: 'm2',
        instrument: '10 kΩ / 10 Ω test divider (1 mV/V)',
        role: 'Microvolt RF injection node during bench gain & detector calibration.',
      },
      {
        id: 'TP2',
        node: 'Q2 Collector (R4 / R5 / D2 anode)',
        stage: 'm2',
        instrument: 'Oscilloscope (×10 probe, ~15 pF)',
        role: 'Amplified RF carrier output; must remain flat DC with generator off (zero oscillation).',
      },
      {
        id: 'TP3 / LEVEL',
        node: 'D2 cathode (1N4148 → R6 15 kΩ ∥ C5 3.3 nF)',
        stage: 'm2',
        instrument: 'Multimeter DC',
        role: 'Biased detector DC level; rests near ~1 V and climbs proportionally to carrier strength (feeds M4).',
      },
      {
        id: 'OUT',
        node: 'After C6 (1 µF coupling capacitor)',
        stage: 'm2',
        instrument: 'Audio stage input (M3)',
        role: 'DC-blocked demodulated audio envelope.',
      },
    ],
    components: [
      {
        designator: 'L2',
        part: 'Coupling link coil',
        value: '6 turns over L1 GND end',
        role: 'Steps down tank impedance to match Q1 input without heavy tank loading',
      },
      {
        designator: 'D1',
        part: 'Reverse-polarity Schottky diode',
        value: '1N5819',
        role: 'Blocks reversed supply current with minimal (~0.15 V) forward drop',
      },
      {
        designator: 'R1, C1, C2',
        part: 'Supply rail RC filter',
        value: '220 Ω + 100 nF ∥ 10 µF',
        role: 'Decouples RF and audio ripple from Q1/Q2 supply rail V_R',
      },
      {
        designator: 'RV1',
        part: 'RF gain potentiometer',
        value: '1 kΩ',
        role: 'Attenuates strong local stations to prevent Q2 clipping',
      },
      {
        designator: 'C3, C4',
        part: 'RF coupling capacitors',
        value: '10 nF × 2',
        role: 'Pass MW RF between RV1 → Q1 and Q1 → Q2 while isolating DC bias',
      },
      {
        designator: 'Q1, Q2',
        part: 'NPN RF amplifier transistors',
        value: '2N3904 × 2',
        role: 'Cascaded common-emitter stages providing wideband MW RF gain',
      },
      {
        designator: 'R2, R4',
        part: 'Collector load resistors',
        value: '2 kΩ × 2',
        role: 'Set collector current and voltage gain for Q1 and Q2',
      },
      {
        designator: 'R3, R5',
        part: 'Collector-to-base bias resistors',
        value: '100 kΩ × 2',
        role: 'Single-resistor negative-feedback DC self-bias per stage',
      },
      {
        designator: 'D2, R6, C5',
        part: 'Biased envelope detector',
        value: '1N4148 + 15 kΩ ∥ 3.3 nF',
        role: 'Held just conducting by Q2 DC collector so weak RF moves along diode knee',
      },
      {
        designator: 'C6',
        part: 'Audio output coupling capacitor',
        value: '1 µF',
        role: 'Blocks detector DC (LEVEL) and passes AC audio to OUT header',
      },
    ],
    equations: [
      {
        id: 'm2-self-bias',
        title: 'Collector-Feedback Self-Bias Current & Voltage',
        latex: String.raw`I_E = \frac{V_R - V_{BE}}{R_C + R_F / (\beta + 1)}, \qquad V_C = V_{BE} + R_F I_B`,
        variables: 'V_R = decoupled rail, R_C = 2 kΩ, R_F = 100 kΩ, V_BE ≈ 0.7 V',
      },
      {
        id: 'm2-stage-gain',
        title: 'Single-Stage CE Gain Ceiling',
        latex: String.raw`g_m = \frac{I_C}{V_T}, \qquad A_{v,\text{ceiling}} = -g_m R_C`,
        variables: 'V_T = 25 mV; actual cascaded gain is lower due to interstage loading & R_F feedback',
      },
      {
        id: 'm2-test-divider',
        title: '1000:1 Bench RF Attenuation Divider',
        latex: String.raw`v_{\text{IN}} = v_{\text{gen}} \cdot \frac{10\,\Omega}{10\text{ k}\Omega + 10\,\Omega} \approx 0.999\text{ mV/V}`,
        variables: 'Converts 0.2–1.0 V generator output into controlled 200–1000 µV RF signals',
      },
    ],
    challengesAndFixes: [
      {
        id: 'm2-breadboard-oscillation',
        title: 'Preventing Parasitic 1 MHz Oscillation on Breadboard',
        category: 'RF Layout',
        symptom:
          'Compact breadboard wiring turned the two-stage RF amplifier into a multi-volt MHz oscillator even with zero input signal.',
        rootCause:
          'Adjacent breadboard rows couple ~2 pF; < 1 pF stray feedback from Q2 collector back to Q1 base closes a positive-feedback loop at RF.',
        fix: 'Laid out RV1 → Q1 → Q2 → Detector strictly in a straight line with ≥ 10 empty breadboard rows between Q1 base and Q2 collector, flat clipped leads, and ≥ 15 cm distance from M1’s tank.',
        impact:
          'Achieved a completely flat, noise-only TP2 baseline across the entire sweep of RV1.',
      },
      {
        id: 'm2-high-beta-level',
        title: 'High Real-World 2N3904 β (~350) Pulling Rest LEVEL Down on 4.5 V',
        category: 'Bias & Supply',
        symptom:
          'Measured collector voltages V_C1, V_C2 and rest LEVEL sat lower than the β = 100 textbook prediction on 4.5 V.',
        rootCause:
          'Because V_C = V_BE + R_F I_B and I_B = I_C / β, real 2N3904 parts with β ≈ 350 (3.5× higher than 100) collapse R_F I_B, pulling Q2 collector and rest LEVEL downward on 4.5 V.',
        fix: 'Documented the β-dependent shift in M2 and resolved it system-wide in the final unified 9 V PCB architecture, lifting M2 rest LEVEL back into ~0.92–0.97 V (well inside M4’s modified 0.90–1.78 V zeroing window).',
        impact:
          'Eliminated detector starvation and guaranteed reliable meter zeroing across real-world transistor β batches (~150–350).',
      },
    ],
  },

  {
    id: 'm3',
    code: 'M3',
    labRef: 'LAB4 · Part B',
    title: 'Soldered Board 1′ & LM386 Audio Stage',
    shortTitle: 'Audio Amp',
    subtitle: 'Unified soldered dot board, LM386 (Av = 200), RF choke & 8 Ω speaker',
    summary:
      'Transfers Board 1′ from breadboard to soldered dot board and closes the receiver chain with an LM386 audio power amplifier (Gain = 200 / 46 dB), input RF low-pass filter, 100 µH output RF choke + Zobel network, and an 8 Ω speaker.',
    specChips: [
      { label: 'Audio IC', value: 'LM386 (Gain = 200 / 46 dB)', accent: 'emerald' },
      { label: 'Volume Pot', value: 'RV2 = 10 kΩ linear', accent: 'cyan' },
      { label: 'RF Output Choke', value: 'L3 100 µH ∥ 47 Ω + 47 nF', accent: 'amber' },
      { label: 'Rail Reservoir', value: 'C15 = 220 µF + D3 diode', accent: 'copper' },
    ],
    objectives: [
      'Transfer Board 1′ onto a soldered board preserving linear ≥ 10-hole RF separation and verify DC operating point matches M2 (LAB4 Table 4).',
      'Build the LM386 audio stage with 10 µF across pins 1–8 (Gain = 200), input RF low-pass filter (10 kΩ + 2.2 nF + 0.1 µF), output RF choke (100 µH) + Zobel (47 Ω + 47 nF), and 220 µF speaker coupling.',
      'Measure standalone audio stage gain at 1 kHz through the 10 kΩ / 10 Ω test divider into an 8 Ω speaker (LAB4 Table 5).',
      'Connect OUT and GND between stages, verify clean bare-carrier bench operation with zero tuning whistle, and log live AM stations heard by a window (LAB4 Table 6).',
    ],
    gradingCriteria: [
      'Checkpoint 2 (LAB4): Present soldered hardware, clean oscillation-free TP2, completed LAB4 Tables 4–6, and audible AM reception through the 8 Ω speaker to Dr. Asem Alaa.',
      'Document soldering layout, RF isolation fixes, and any component changes (D3, C15, unified dot board) in the DIY radio guide.',
    ],
    testPoints: [
      {
        id: 'OUT / IN',
        node: 'Interstage audio jumper between M2 C6 and M3 RV2',
        stage: 'm3',
        instrument: '10 kΩ / 10 Ω divider (standalone gain test)',
        role: 'Separates M2 detector from M3 audio stage for isolated 1 kHz gain testing.',
      },
      {
        id: 'LM386 Pin 5',
        node: 'U1 output before L3/R8 choke & C10 220 µF',
        stage: 'm3',
        instrument: 'Multimeter DC (≈ V+/2) / Scope',
        role: 'Class-AB mid-rail DC bias (~V+/2) carrying amplified audio signal.',
      },
      {
        id: 'SPK (LS1)',
        node: 'After C10 220 µF across 8 Ω speaker',
        stage: 'm3',
        instrument: 'Oscilloscope (×1 probe)',
        role: 'DC-free audio drive (0 V DC) into 8 Ω speaker load.',
      },
    ],
    components: [
      {
        designator: 'RV2',
        part: 'Audio volume potentiometer',
        value: '10 kΩ linear',
        role: 'Controls audio level delivered from OUT to LM386 input',
      },
      {
        designator: 'R7, C7, C8',
        part: 'Audio input RF filter & pin 3 bypass',
        value: '10 kΩ + 2.2 nF + 0.1 µF',
        role: 'Low-pass filters residual RF (fc ≈ 7.2 kHz) and stabilizes LM386 inputs',
      },
      {
        designator: 'D3',
        part: 'Audio rail protection & isolation diode',
        value: 'Series protection diode',
        role: 'Protects LM386 against reverse polarity & isolates M3 rail transients',
        modified: true,
        modificationTag: 'ADDED',
      },
      {
        designator: 'C15, C11',
        part: 'Pin 6 supply decoupling pair',
        value: '220 µF ∥ 0.1 µF',
        role: 'C15 absorbs 8 Ω speaker peak currents to stop motorboating; C11 shunts HF',
        modified: true,
        modificationTag: 'ADDED C15',
      },
      {
        designator: 'U1',
        part: 'LM386 audio power amplifier IC',
        value: 'LM386N-1 (8-pin DIP)',
        role: 'Class-AB speaker driver (V+ max 12 V, Rin = 50 kΩ)',
      },
      {
        designator: 'C12',
        part: 'Gain-boost capacitor (pins 1–8)',
        value: '10 µF electrolytic',
        role: 'Bypasses internal emitter resistor to set voltage gain to 200 (46 dB)',
      },
      {
        designator: 'C13',
        part: 'Pin 7 bypass capacitor',
        value: '10 µF electrolytic',
        role: 'Suppresses power-supply ripple at LM386 internal bias reference',
      },
      {
        designator: 'L3, R8, C9',
        part: 'Output RF choke & Zobel network',
        value: '100 µH ∥ 47 Ω + 47 nF',
        role: 'Blocks RF radiation back from speaker leads and damps high-frequency load',
      },
      {
        designator: 'C10, LS1',
        part: 'Speaker coupling cap & loudspeaker',
        value: '220 µF → 8 Ω speaker',
        role: 'Blocks V+/2 output DC and couples audio power to moving-coil speaker',
      },
    ],
    equations: [
      {
        id: 'm3-effective-gain',
        title: 'LM386 Effective Audio Gain (with 10 kΩ Input Filter)',
        latex: String.raw`A_{v,\text{eff}} = 200 \times \frac{R_{\text{in}}}{R_{\text{in}} + R_7} = 200 \times \frac{50\text{ k}\Omega}{60\text{ k}\Omega} \approx 166.7\;\;(44.4\text{ dB})`,
        variables: 'LM386 internal gain = 200 (46 dB), R_in = 50 kΩ, R7 = 10 kΩ',
      },
      {
        id: 'm3-input-lpf',
        title: 'Audio Input RF Rejection Cutoff',
        latex: String.raw`f_c = \frac{1}{2\pi R_7 C_7} = \frac{1}{2\pi (10\text{ k}\Omega)(2.2\text{ nF})} \approx 7.23\text{ kHz}`,
        variables: 'Passes AM voice band (< 5 kHz) while strongly attenuating ≥ 531 kHz RF leakage',
      },
      {
        id: 'm3-speaker-lorentz',
        title: 'Moving-Coil Speaker Force Law',
        latex: String.raw`F = B I \ell`,
        variables: 'Voice-coil current I across magnet gap field B drives cone displacement',
      },
    ],
    challengesAndFixes: [
      {
        id: 'm3-rf-choke-feedback',
        title: 'Speaker Leads Radiating RF Back Into the Tank Coil',
        category: 'Filtering',
        symptom:
          'When volume and RF gain were raised, speaker leads acted as an antenna feeding amplified signal back into L1, causing pitch-changing whistles.',
        rootCause:
          'Unfiltered RF riding on LM386 pin 5 couples inductively from speaker wires back to the high-impedance tank.',
        fix: 'Installed the 100 µH RF choke (L3) in parallel with 47 Ω (R8) + 47 nF Zobel (C9) at pin 5, paired with R7/C7 input low-pass filtering and C15 = 220 µF pin 6 local decoupling.',
        impact:
          'Silenced parasitic whistling and stabilized audio output even at full volume.',
      },
      {
        id: 'm3-unified-dotboard',
        title: 'Consolidating M2 + M3 on One Soldered Dot Board',
        category: 'RF Layout',
        symptom:
          'Long loose breadboard jumpers between Board 1′ and the audio amplifier introduced hum, intermittent contact, and RF pickup.',
        rootCause:
          'Breadboard spring clips add contact resistance and stray loop area.',
        fix: 'Soldered both M2 (Board 1′) and M3 (LM386 audio stage) onto one unified green dot board while maintaining straight-line RF layout and adding reverse-polarity diode D3 ahead of LM386.',
        impact:
          'Produced a rigid, portable, noise-free receiver assembly ready for live broadcast reception.',
      },
      {
        id: 'm3-esp32-indoor-tx',
        title: 'Testing AM Reception Indoors Inside Concrete College Labs',
        category: 'Instrumentation',
        symptom:
          'Over-the-air MW AM broadcast stations were heavily attenuated inside the reinforced-concrete college building.',
        rootCause:
          'Steel rebar and building shielding attenuate 531–1602 kHz magnetic fields indoors.',
        fix: 'Repurposed our ESP32 as a local low-power indoor RF/AM signal transmitter near the tank coil to validate end-to-end tuning, detection, and speaker playback on the lab bench.',
        impact:
          'Enabled repeatable indoor end-to-end verification before window/outdoor broadcast demonstrations.',
      },
    ],
  },

  {
    id: 'm4',
    code: 'M4',
    labRef: 'LAB5 · Part B',
    title: '4-LED Signal Meter & Unified 9 V PCB',
    shortTitle: 'Signal Meter & PCB',
    subtitle: 'LM358 zero-subtracting gain, LM339 4-step ladder & custom single-sided PCB',
    summary:
      'Smooths M2’s LEVEL DC with a 0.1 s filter, subtracts a Blue-LED-stabilized zero reference (V_Z) with a gain of 11 in an LM358, and drives four color-coded LEDs (D6 Red → D9 Green) through an LM339 quad comparator — all unified with M1–M3 on a single 9 V etched copper PCB.',
    specChips: [
      { label: 'Smoothing τ', value: '100 kΩ · 1 µF = 0.1 s', accent: 'cyan' },
      { label: 'Meter Gain', value: 'v_M = 11·LEVEL − 10·V_Z', accent: 'amber' },
      { label: 'Custom Zero Fix', value: 'Blue D5 (2.6 V) · R11 = 10 kΩ', accent: 'cyan' },
      { label: 'Unified Rail', value: 'Single 9 V · J1/J2 Jumpers', accent: 'copper' },
      { label: 'Meter Bar', value: 'D6 Red → D7 Orn → D8 Yel → D9 Grn', accent: 'emerald' },
    ],
    objectives: [
      'Calculate reference LED current, V_Z adjustment range, target V_Z for v_M = 0.2 V at rest LEVEL = 1.06 V, ladder thresholds T1–T4, and ΔLEVEL trigger steps.',
      'Build the LM358 buffer/gain stage and LM339 4-LED open-collector comparator ladder with 0.1 s LEVEL smoothing.',
      'Calibrate standalone thresholds with the 39 kΩ / 10 kΩ pot / 10 kΩ stand-in divider (LAB5 Tables 4–5) for both LAB5 6 V spec and our Final Unified 9 V PCB.',
      'Integrate M1–M4 onto a single-sided etched copper PCB in a physical enclosure and verify LED climb across live MW stations (LAB5 Table 6).',
    ],
    gradingCriteria: [
      'Checkpoint 2 (LAB5): Show soldered meter/unified PCB, completed LAB5 Tables 4–6, and sequential LED climb as stations are tuned to Dr. Asem Alaa.',
      'Explain and mathematically justify every design modification (Blue LED D5 + R11 = 10 kΩ, C15 = 220 µF, D3/D4 protection, unified 9 V architecture, single-sided PCB) using course-approved components only.',
    ],
    testPoints: [
      {
        id: 'LEVEL',
        node: '2-pin isolation header between M2 TP3 and M4 R13',
        stage: 'm4',
        instrument: 'Multimeter DC / External stand-in divider',
        role: 'Unplug jumper to inject stand-in voltage for standalone meter calibration.',
      },
      {
        id: 'V_Z',
        node: 'U2:A pin 1 (LM358 unity-gain buffer output)',
        stage: 'm4',
        instrument: 'Multimeter DC',
        role: 'Battery-independent zero reference derived from Blue LED D5 via R10/RV3/R11.',
      },
      {
        id: 'v_M',
        node: 'U2:B pin 7 (LM358 gain-of-11 output)',
        stage: 'm4',
        instrument: 'Multimeter DC',
        role: 'Amplified signal-rise voltage (trimmed to 0.2 V at rest) feeding all four LM339 − inputs.',
      },
      {
        id: 'T1–T4',
        node: 'Resistor ladder taps (R15 68k · R19 39k · R16 22k · R17 10k · R18 10k)',
        stage: 'm4',
        instrument: 'Multimeter DC',
        role: 'Proportional comparator thresholds (~2× spacing: 0.56, 1.11, 2.34, 4.51 V at ~8.3 V post-D4).',
      },
    ],
    components: [
      {
        designator: 'D4',
        part: 'Meter rail protection & isolation diode',
        value: 'Series protection diode',
        role: 'Protects LM358 & LM339 against reverse polarity and isolates M4 supply rail',
        modified: true,
        modificationTag: 'ADDED',
      },
      {
        designator: 'J1, J2',
        part: '3-pin power rail isolation jumpers',
        value: '2.54 mm header jumpers',
        role: 'Tie unified 9 V rail across M2/M3/M4 or remove for per-stage bench testing',
        modified: true,
        modificationTag: 'ADDED',
      },
      {
        designator: 'R13, C14',
        part: 'LEVEL RC smoother',
        value: '100 kΩ + 1 µF (τ = 0.1 s)',
        role: 'Filters speech envelope so LEDs track steady carrier strength without flicker',
      },
      {
        designator: 'R9, D5',
        part: 'Blue reference LED & bias resistor',
        value: '1 kΩ + Blue LED (≈ 2.6 V)',
        role: 'Provides battery-independent voltage reference and power indicator',
        modified: true,
        modificationTag: 'MODIFIED (Red → Blue)',
      },
      {
        designator: 'R10, RV3, R11',
        part: 'Zero-calibration divider network',
        value: '6.8 kΩ · 10 kΩ pot · 10 kΩ',
        role: 'Sets V_Z ∈ [0.97, 1.94] V (+71% wider zeroable LEVEL range vs original R11 = 15 kΩ)',
        modified: true,
        modificationTag: 'R11: 15 kΩ → 10 kΩ',
      },
      {
        designator: 'U2 (U2:A, U2:B)',
        part: 'LM358 dual op-amp',
        value: 'LM358 (8-pin DIP, V+ ≤ 32 V)',
        role: 'U2:A buffers V_Z; U2:B computes v_M = 11·LEVEL − 10·V_Z with R12=10 kΩ, R14=100 kΩ',
      },
      {
        designator: 'R15, R19, R16, R17, R18',
        part: '5-resistor comparator threshold ladder',
        value: '68 kΩ · 39 kΩ · 22 kΩ · 10 kΩ · 10 kΩ',
        role: 'Sets T4, T3, T2, T1 thresholds (~2× steps, total 149 kΩ)',
      },
      {
        designator: 'U3 (U3:A–D)',
        part: 'LM339 quad open-collector comparator',
        value: 'LM339 (14-pin DIP, V+ ≤ 32 V)',
        role: 'Pulls LED cathodes low as v_M climbs past T1–T4',
      },
      {
        designator: 'D6–D9, R20–R23',
        part: 'Color-coded 4-LED signal meter & current limiters',
        value: 'D6 Red · D7 Orange · D8 Yellow · D9 Green + 4× 1 kΩ',
        role: 'Visual tuning bar (~6 mA/LED on ~8.3 V post-D4 rail)',
        modified: true,
        modificationTag: 'COLOR-CODED BAR',
      },
    ],
    equations: [
      {
        id: 'm4-meter-transfer',
        title: 'LM358 Zero-Subtracted Signal Meter Gain',
        latex: String.raw`v_M = \left(1 + \frac{R_{14}}{R_{12}}\right)\text{LEVEL} - \frac{R_{14}}{R_{12}}\,V_Z = 11\,\text{LEVEL} - 10\,V_Z`,
        variables: 'R14 = 100 kΩ, R12 = 10 kΩ; target rest v_M = 0.2 V at LEVEL = 1.06 V ⇒ V_{Z,req} = 1.15 V',
      },
      {
        id: 'm4-vz-range',
        title: 'Zero Reference Window (Blue D5 + R11 = 10 kΩ)',
        latex: String.raw`V_{Z,\min} = V_{D5}\frac{R_{11}}{R_{\text{tot}}} = 2.6\,\frac{10}{26.8} = 0.97\text{ V}, \qquad V_{Z,\max} = 2.6\,\frac{20}{26.8} = 1.94\text{ V}`,
        variables: 'R_tot = R10 + RV3 + R11 = 6.8 + 10 + 10 = 26.8 kΩ → zeroable LEVEL ∈ [0.90, 1.78] V',
      },
      {
        id: 'm4-smoother',
        title: 'LEVEL Envelope Smoothing Constant',
        latex: String.raw`\tau_{\text{meter}} = R_{13} C_{14} = 100\text{ k}\Omega \times 1\;\mu\text{F} = 0.1\text{ s}`,
        variables: 'Strips speech modulation (> 100 Hz) so meter LEDs climb smoothly without flicker',
      },
      {
        id: 'm4-ladder',
        title: 'Proportional Comparator Ladder Thresholds',
        latex: String.raw`T_k = V_{+} \cdot \frac{R_{\text{below},k}}{149\text{ k}\Omega}, \qquad \Delta\text{LEVEL}_k = \frac{T_k - 0.2\text{ V}}{11}`,
        variables: 'R_below = 10, 20, 42, 81 kΩ → T1–T4 ≈ 0.56, 1.11, 2.34, 4.51 V at V+ ≈ 8.3 V post-D4',
      },
    ],
    challengesAndFixes: [
      {
        id: 'm4-blue-led-saturation',
        title: 'Blue Reference LED (2.6 V) Saturating LM358 to 0 V',
        category: 'Bias & Supply',
        symptom:
          'Swapping the red reference LED (1.8 V) for a blue LED (2.6 V) with original R11 = 15 kΩ pinned v_M at 0 V and left all meter LEDs stuck OFF.',
        rootCause:
          'V_Z,min rose to 1.23 V > V_Z,req = 1.15 V (minimum zeroable LEVEL = 1.13 V > 1.06 V), driving 11·LEVEL − 10·V_Z negative so single-supply LM358 hit its 0 V rail.',
        fix: 'Reduced R11 from 15 kΩ to 10 kΩ (R_tot = 26.8 kΩ), lowering V_Z,min to 0.97 V and expanding zeroable LEVEL to [0.90, 1.78] V (+71% wider window).',
        impact:
          'Restored full zeroing authority across 9 V operation and varying 2N3904 β batches (~150–350).',
      },
      {
        id: 'm4-motorboating',
        title: 'Single-Battery 9 V Motorboating Under Speaker Peaks',
        category: 'Bias & Supply',
        symptom:
          'Running RF, audio, and meter stages from one 9 V battery caused low-frequency pulsing ("motorboating") whenever audio volume rose.',
        rootCause:
          'High transient current into the 8 Ω speaker dropped the 9 V battery’s internal resistance, feeding supply sag back into the sensitive RF amplifier.',
        fix: 'Added C15 = 220 µF directly across LM386 pin 6 (parallel with C11 = 0.1 µF) plus one-way rail-isolation diodes D1, D3, and D4.',
        impact:
          'Isolated peak speaker currents locally inside C15, eliminating supply-rail feedback completely.',
      },
      {
        id: 'm4-single-pcb-integration',
        title: 'Replacing Three Tethered Boards With One Single-Sided Etched PCB',
        category: 'PCB & Enclosure',
        symptom:
          'Three separate boards linked by flying jumpers suffered stray RF coupling, mechanical fragility, and dual battery packs.',
        rootCause:
          'Unshielded inter-board wiring loops act as antennas and prevent clean enclosure mounting.',
        fix: 'Designed and etched one unified single-sided copper PCB mounting VC1, RV1–RV3, all ICs, color-coded meter LEDs (D6–D9), and J1/J2/OUT/IN/LEVEL isolation headers inside a black enclosure.',
        impact:
          'Eliminated breadboard stray capacitance & oscillation while preserving modular per-stage bench testing.',
      },
    ],
  },
];

// ============================================================================
// 4. FINAL ENGINEERING MODIFICATIONS & ANALYTICAL DATASETS
// ============================================================================

export const BLUE_LED_COMPARISON: BlueLedComparisonCase[] = [
  {
    id: 'lab-original',
    label: 'Lab Original (LAB5 Spec)',
    ledType: 'Red LED',
    ledDrop_V: 1.8,
    r10_kOhm: 6.8,
    rv3_kOhm: 10,
    r11_kOhm: 15,
    rTot_kOhm: 31.8,
    vzMin_V: 0.85,
    vzMax_V: 1.42,
    vzSpan_V: 0.57,
    levelMin_V: 0.79,
    levelMax_V: 1.30,
    levelWidth_V: 0.51,
    sensitivity_mVPerDeg: 21.0,
    status: 'baseline',
    verdict: 'Nominal 6 V baseline; centers cleanly around LEVEL = 1.06 V (V_Z,req = 1.15 V).',
  },
  {
    id: 'unmodified-blue',
    label: 'Unmodified Blue LED (Fails)',
    ledType: 'Blue LED',
    ledDrop_V: 2.6,
    r10_kOhm: 6.8,
    rv3_kOhm: 10,
    r11_kOhm: 15,
    rTot_kOhm: 31.8,
    vzMin_V: 1.23,
    vzMax_V: 2.04,
    vzSpan_V: 0.82,
    levelMin_V: 1.13,
    levelMax_V: 1.88,
    levelWidth_V: 0.75,
    sensitivity_mVPerDeg: 30.3,
    status: 'failure',
    verdict:
      'V_Z,min = 1.23 V > 1.15 V (min zeroable LEVEL = 1.13 V) → LM358 saturates to 0 V, all LEDs stuck OFF.',
  },
  {
    id: 'final-fix',
    label: 'Our Final Fix (R11 = 10 kΩ)',
    ledType: 'Blue LED',
    ledDrop_V: 2.6,
    r10_kOhm: 6.8,
    rv3_kOhm: 10,
    r11_kOhm: 10,
    rTot_kOhm: 26.8,
    vzMin_V: 0.97,
    vzMax_V: 1.94,
    vzSpan_V: 0.97,
    levelMin_V: 0.90,
    levelMax_V: 1.78,
    levelWidth_V: 0.88,
    sensitivity_mVPerDeg: 35.9,
    status: 'final',
    verdict:
      '+71% wider zeroable LEVEL range (0.90–1.78 V), handling 9 V operation across 2N3904 β ≈ 150–350.',
  },
];

export const LADDER_THRESHOLD_COMPARISON: LadderTapComparison[] = [
  {
    tap: 'T1',
    comparator: 'LM339 (U3:D · pin 11/10 → 13)',
    schematicLed: 'LED 1 (D9)',
    ratioFraction: '10 / 149',
    lab5_6V_V: 0.40,
    final_9V_postD4_V: 0.56,
    deltaLevel_6V_mV: 18.4,
    deltaLevel_9V_mV: 32.5,
  },
  {
    tap: 'T2',
    comparator: 'LM339 (U3:C · pin 9/8 → 14)',
    schematicLed: 'LED 2 (D8)',
    ratioFraction: '20 / 149',
    lab5_6V_V: 0.81,
    final_9V_postD4_V: 1.11,
    deltaLevel_6V_mV: 55.0,
    deltaLevel_9V_mV: 83.1,
  },
  {
    tap: 'T3',
    comparator: 'LM339 (U3:A · pin 7/6 → 1)',
    schematicLed: 'LED 3 (D7)',
    ratioFraction: '42 / 149',
    lab5_6V_V: 1.69,
    final_9V_postD4_V: 2.34,
    deltaLevel_6V_mV: 135.6,
    deltaLevel_9V_mV: 194.5,
  },
  {
    tap: 'T4',
    comparator: 'LM339 (U3:B · pin 5/4 → 2)',
    schematicLed: 'LED 4 (D6)',
    ratioFraction: '81 / 149',
    lab5_6V_V: 3.26,
    final_9V_postD4_V: 4.51,
    deltaLevel_6V_mV: 278.3,
    deltaLevel_9V_mV: 392.0,
  },
];

export const ENGINEERING_MODIFICATIONS: EngineeringModification[] = [
  {
    id: 'blue-led-r11',
    number: 'MOD 01',
    title: 'Blue Reference LED (D5 ≈ 2.6 V) + R11 Reduced (15 kΩ → 10 kΩ)',
    shortTitle: 'Blue D5 & R11 = 10 kΩ',
    stageScope: 'M4 Signal Meter Zero Reference',
    designators: ['D5', 'R10', 'RV3', 'R11', 'U2:A', 'U2:B'],
    highlightMetric: '+71% wider zeroable LEVEL range (0.90–1.78 V)',
    problem:
      'Replacing the LAB5 red reference LED (~1.8 V) with a blue LED (~2.6 V) while keeping R11 = 15 kΩ raised V_Z,min to 1.23 V — above the 1.15 V needed to zero LEVEL = 1.06 V (min zeroable LEVEL = 1.13 V). Under v_M = 11·LEVEL − 10·V_Z, the single-supply LM358 saturated to 0 V and stuck all four meter LEDs OFF.',
    solution:
      'Lowered bottom divider resistor R11 from 15 kΩ to 10 kΩ (R_tot = 6.8 + 10 + 10 = 26.8 kΩ), pulling V_Z down to [0.97, 1.94] V (span 0.97 V) and shifting the zeroable LEVEL range to [0.90, 1.78] V (width 0.88 V vs 0.51 V original).',
    engineeringImpact: [
      'Recovers clean rest calibration (v_M = 0.2 V) with generous lower and upper margin.',
      'Expands zeroable LEVEL window by +71%, easily accommodating 9 V unified operation across real-world 2N3904 β batches (~150–350).',
      'Preserves battery-independent zero stability as the 9 V cell discharges.',
    ],
    equations: [
      {
        id: 'mod1-eq-vm',
        title: 'Zero Calibration Requirement',
        latex: String.raw`v_M = 11\,\text{LEVEL} - 10\,V_Z = 0.2\text{ V} \;\Big|_{\text{LEVEL}=1.06\text{ V}} \implies V_{Z,\text{req}} = 1.15\text{ V}`,
        variables: 'Unmodified Blue gives V_Z,min = 1.23 V > 1.15 V; Final R11 = 10 kΩ gives V_Z,min = 0.97 V',
      },
      {
        id: 'mod1-eq-sens',
        title: 'Potentiometer Trim Sensitivity Trade-Off',
        latex: String.raw`\frac{\Delta v_M}{\Delta\theta} = \frac{10\,\Delta V_Z}{270^\circ} = 35.9\text{ mV/deg} \quad (\text{vs } 21.0\text{ mV/deg original})`,
        variables: '270° single-turn RV3 (10 kΩ)',
      },
    ],
    tradeoffNote:
      'Candid trade-off: trim sensitivity rises from 21.0 mV/deg to 35.9 mV/deg, requiring a lighter touch on RV3 near threshold. Raising R10 to 22 kΩ (keeping R11 = 15 kΩ) would have matched the original span and sensitivity, but at the cost of upper LEVEL headroom needed for 9 V operation across varying 2N3904 β batches.',
  },
  {
    id: 'c15-decoupling',
    number: 'MOD 02',
    title: 'Added C15 = 220 µF Local Decoupling Reservoir on LM386 Pin 6',
    shortTitle: 'C15 220 µF Reservoir',
    stageScope: 'M3 Audio Power Supply',
    designators: ['C15', 'C11', 'U1', 'LS1'],
    highlightMetric: '220 µF ∥ 0.1 µF directly at U1 Pin 6',
    problem:
      'Driving an 8 Ω speaker draws sharp audio current bursts from a single 9 V battery; internal battery resistance turns those bursts into rail voltage sag that couples back into M2’s high-gain RF stages ("motorboating").',
    solution:
      'Placed an added 220 µF electrolytic capacitor (C15) in parallel with the 0.1 µF ceramic bypass (C11) right beside LM386 pin 6 (VCC).',
    engineeringImpact: [
      'Acts as a local low-impedance charge reservoir absorbing peak 8 Ω speaker currents before they hit the battery.',
      'Pairs bulk audio-frequency energy storage (C15) with high-frequency RF shunting (C11).',
      'Eliminates single-battery motorboating and supply-sag distortion at high volume.',
    ],
  },
  {
    id: 'protection-diodes',
    number: 'MOD 03',
    title: 'Added Protection & Rail-Isolation Diodes (D3, D4 alongside D1)',
    shortTitle: 'D1 / D3 / D4 Isolation',
    stageScope: 'System Power Distribution (M2, M3, M4)',
    designators: ['D1', 'D3', 'D4', 'BATT', 'VCC', 'BATT1'],
    highlightMetric: 'Per-stage reverse protection + 1-way rail isolation',
    problem:
      'Only Board 1′ included a reverse-polarity diode (D1) in the baseline labs, leaving LM386, LM358, and LM339 unprotected while allowing decoupled stage rails to bleed transients back into one another on a shared battery.',
    solution:
      'Added series diodes D3 ahead of M3 VCC (LM386) and D4 ahead of M4 BATT1 (LM358 / LM339), complementing D1 on M2 BATT.',
    engineeringImpact: [
      'Provides full reverse-polarity protection for every active IC (LM386, LM358, LM339) and both RF BJTs.',
      'Provides one-way capacitor rail isolation so C15 / C2 charge stays local to its stage during peak speaker transients.',
      'Significantly cuts inter-stage power-rail feedback across the unified single-battery PCB.',
    ],
  },
  {
    id: 'unified-9v-jumpers',
    number: 'MOD 04',
    title: 'Unified Single-Battery 9 V Architecture + Modular Isolation Jumpers',
    shortTitle: 'Unified 9 V + Jumpers',
    stageScope: 'Full-System Power & Testability',
    designators: ['J1', 'J2', 'OUT', 'IN', 'LEVEL', 'R15', 'R19', 'R16', 'R17', 'R18'],
    highlightMetric: '1× 9 V cell · T1–T4 ≈ 0.56 / 1.11 / 2.34 / 4.51 V',
    problem:
      'Separate 3×AA (4.5 V) and 4×AA (6 V) packs added bulk and wiring clutter, while high real-world 2N3904 β (~350) depressed M2 rest LEVEL on 4.5 V.',
    solution:
      'Unified M2, M3, and M4 onto a single 9 V battery bus with removable isolation jumpers (J1, J2 for power rails; OUT/IN and LEVEL for interstage signals).',
    engineeringImpact: [
      'Compensates high real-world 2N3904 β (~350), lifting M2 rest LEVEL cleanly into ~0.92–0.97 V.',
      'Keeps every IC comfortably inside safe voltage ratings (LM386 ≤ 12 V at ~8.3 V post-D3; LM358 & LM339 ≤ 32 V at ~8.3 V post-D4).',
      'Scales comparator ladder taps proportionally to T1–T4 ≈ 0.56, 1.11, 2.34, 4.51 V (~8.3 V post-D4), increasing LM358 output headroom while holding meter LED currents safe at ~6 mA through 1 kΩ.',
      'Removable J1, J2, OUT/IN, and LEVEL jumpers allow instant per-stage bench isolation and stand-in calibration.',
    ],
  },
  {
    id: 'etched-pcb-color-meter',
    number: 'MOD 05',
    title: 'Single-Sided Etched Copper PCB + Color-Coded Meter Bar (D6–D9)',
    shortTitle: 'Etched PCB & Color Bar',
    stageScope: 'Physical Layout & User Interface',
    designators: ['VC1', 'RV1', 'RV2', 'RV3', 'D6', 'D7', 'D8', 'D9', 'R20', 'R21', 'R22', 'R23'],
    highlightMetric: 'D6 Red → D7 Orange → D8 Yellow → D9 Green',
    problem:
      'Breadboard row capacitance and long jumper wires across three separate boards invited RF oscillation and made mechanical tuning unstable.',
    solution:
      'Routed all four milestones onto a single-sided etched copper PCB in Proteus ARES with mechanically mounted VC1, edge-aligned controls (RV1–RV3), and a 4-color LED tuning bar (D6 Red → D7 Orange → D8 Yellow → D9 Green).',
    engineeringImpact: [
      'Eliminated breadboard row-to-row stray capacitance and parasitic RF oscillation.',
      'Mounted VC1 directly on the PCB for rigid, backlash-free mechanical tuning inside the black enclosure.',
      'Color-coded meter progression (D6 Red → D7 Orange → D8 Yellow → D9 Green) gives immediate visual carrier-lock feedback at a glance.',
    ],
  },
];

// ============================================================================
// 5. LOOKUP HELPERS
// ============================================================================

export function getMilestoneById(id: MilestoneId): MilestoneData {
  const found = MILESTONES.find((m) => m.id === id);
  if (!found) {
    throw new Error(`Unknown milestone id: ${id}`);
  }
  return found;
}

export const ALL_FINAL_SCHEMATIC_COMPONENTS: Array<
  ComponentSpec & { stage: MilestoneId }
> = MILESTONES.flatMap((m) =>
  m.components.map((component) => ({
    ...component,
    stage: m.id,
  })),
);
