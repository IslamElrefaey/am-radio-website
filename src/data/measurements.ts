/**
 * ============================================================================
 * TEAM 23 · MEDIUM-WAVE AM RADIO — OFFICIAL PART B MEASUREMENT TABLES
 * ============================================================================
 *
 * Source documents:
 *   - LAB2 (Part B, M1): Tables 4, 5, and 6
 *   - LAB3 (Part B, M2): Tables 4, 5, 6, and 7
 *   - LAB4 (Part B, M3): Tables 4, 5, and 6
 *   - LAB5 (Part B, M4): Tables 4, 5, and 6 (extended with dual LAB5 Spec 6 V
 *     vs Final Unified PCB 9 V columns)
 *
 * STRICT EMPTY-SLOT POLICY:
 *   All experimental / measurement cells in this file are intentionally `null`
 *   so that no stale breadboard figures or invented placeholder numbers appear
 *   in the site before Team 23 records final verified bench results.
 *
 * HOW TO ENTER FINAL LAB MEASUREMENTS LATER:
 *   1. Locate the target milestone (`m1`, `m2`, `m3`, or `m4`) inside
 *      `MILESTONE_MEASUREMENTS` below.
 *   2. Find the official table by its `id` (e.g. `'m2-table-4'`, `'m4-table-5'`).
 *   3. Inside each row's `values` object, replace `null` with either:
 *        - a `number` (e.g. `814`, `1.06`, `44.4`), or
 *        - a short `string` for qualitative / range entries (e.g. `'50% travel'`,
 *          `'Cairo AM 819 kHz'`, `'3 of 4'`).
 *   4. Leave any unmeasured cell as `null` — the UI automatically renders `null`
 *      cells as clean "Pending" / "—" empty slots without crashing or faking data.
 *   5. Run `npx tsc --noEmit` inside `NEW/` to verify type safety after editing.
 * ============================================================================
 */

export type MilestoneId = 'm1' | 'm2' | 'm3' | 'm4';

/**
 * Single fillable measurement table cell.
 * `null` indicates an unfilled slot awaiting final verified lab entry.
 */
export type MeasurementCell = number | string | null;

export interface MeasurementColumn {
  /** Key matching the property inside each row's `values` map. */
  key: string;
  /** Concise column header label. */
  label: string;
  /** Engineering unit shown in the header or cell badge (omit if unitless). */
  unit?: string;
  /** Optional grouped super-header (used in M4 dual 6 V vs 9 V tables). */
  group?: string;
  /** Optional hint on expected data format for Team 23 when filling values. */
  formatHint?: string;
}

export type MeasurementRowKind =
  | 'hand'
  | 'simulation'
  | 'measured'
  | 'sweep-point'
  | 'parameter'
  | 'station';

export interface MeasurementRow {
  /** Stable identifier for React keys and programmatic lookup. */
  id: string;
  /** Static row label or test setting (e.g., 'Hand', '0.2 V', 'Threshold T1'). */
  label: string;
  /** Static row classification for styling badges (Hand / Qucs-S / Measured). */
  kind: MeasurementRowKind;
  /** Optional static unit when parameters vary per row (e.g., M4 vertical tables). */
  unit?: string;
  /** Static test condition, formula note, or fixed lab parameter. */
  condition?: string;
  /**
   * Fillable measurement cells keyed by `MeasurementColumn.key`.
   * Every experimental value cell MUST remain `null` until final bench entry.
   */
  values: Record<string, MeasurementCell>;
}

export interface MeasurementExtraField {
  /** Stable field identifier. */
  id: string;
  /** Official LAB prompt printed beneath the table. */
  label: string;
  /** Expected unit or descriptor. */
  unit?: string;
  /** Fillable value slot (`null` until recorded). */
  value: MeasurementCell;
}

export interface MeasurementTableSchema {
  /** Unique table identifier (e.g. 'm1-table-4'). */
  id: string;
  /** Official table reference from the LAB handout (e.g. 'LAB2 · Table 4'). */
  tableNumber: string;
  /** Official concise table title. */
  title: string;
  /** Source PDF citation and brief context. */
  sourceRef: string;
  /** Static bench setup / measurement condition note. */
  testCondition: string;
  /** Label for the leading static row-header column. */
  rowHeaderLabel: string;
  /** Whether this table uses grouped dual columns (e.g. M4 6 V vs 9 V). */
  dualConfigComparison?: boolean;
  /** Ordered fillable value columns. */
  columns: MeasurementColumn[];
  /** Ordered table rows (every value cell initialized to `null`). */
  rows: MeasurementRow[];
  /** Optional trailing single-value bench observations printed under the table. */
  extraFields?: MeasurementExtraField[];
}

export interface MilestoneMeasurements {
  milestoneId: MilestoneId;
  code: 'M1' | 'M2' | 'M3' | 'M4';
  labRef: string;
  stageName: string;
  tables: MeasurementTableSchema[];
}

export const MILESTONE_MEASUREMENTS: Record<MilestoneId, MilestoneMeasurements> = {
  m1: {
    milestoneId: 'm1',
    code: 'M1',
    labRef: 'LAB2 · Part B',
    stageName: "The Radio's Tuner & Detector",
    tables: [
      {
        id: 'm1-table-4',
        tableNumber: 'LAB2 · Table 4',
        title: "M1's Predictions: 75-Turn Coil, 20–280 pF Tuning Capacitor & Detector",
        sourceRef: 'LAB2.pdf, Part B (p. 5)',
        testCondition:
          "Wheeler's formula for n = 75 turns close-wound on 50 mm PVC (l ≈ 25 mm); detector 15 kΩ ∥ 3.3 nF.",
        rowHeaderLabel: 'Source',
        columns: [
          { key: 'L_uH', label: 'L', unit: 'µH' },
          { key: 'C_819kHz_pF', label: 'C for 819 kHz', unit: 'pF' },
          { key: 'f_280pF_kHz', label: 'f at 280 pF', unit: 'kHz' },
          { key: 'f_20pF_MHz', label: 'f at 20 pF', unit: 'MHz' },
          { key: 'RC_us', label: 'RC', unit: 'µs' },
        ],
        rows: [
          {
            id: 'm1-t4-prediction',
            label: 'Prediction',
            kind: 'hand',
            condition: 'Hand calculation before winding & measuring',
            values: {
              L_uH: null,
              C_819kHz_pF: null,
              f_280pF_kHz: null,
              f_20pF_MHz: null,
              RC_us: null,
            },
          },
        ],
      },
      {
        id: 'm1-table-5',
        tableNumber: 'LAB2 · Table 5',
        title: 'The Tank at TP1, Driven by the Test Loop',
        sourceRef: 'LAB2.pdf, Part B (p. 6)',
        testCondition:
          '5-turn test loop coupled coaxially a few cm from the 75-turn coil; ×10 scope probe on TP1 (or TP3 DC via ESP32 sweep). Q = f₀ / (f_high − f_low) at 0.7× peak.',
        rowHeaderLabel: 'Stage',
        columns: [
          { key: 'bandLow_kHz', label: "Band's Low End", unit: 'kHz' },
          { key: 'bandHigh_MHz', label: "Band's High End", unit: 'MHz' },
          { key: 'f0_halfTravel_kHz', label: 'f₀ at Half Travel', unit: 'kHz' },
          { key: 'fLow_kHz', label: 'f_low (−3 dB)', unit: 'kHz' },
          { key: 'fHigh_kHz', label: 'f_high (−3 dB)', unit: 'kHz' },
          { key: 'Q', label: 'Q', unit: '—' },
        ],
        rows: [
          {
            id: 'm1-t5-measured',
            label: 'Measured',
            kind: 'measured',
            condition: 'TP1 / TP3 resonance & −3 dB bandwidth sweep',
            values: {
              bandLow_kHz: null,
              bandHigh_MHz: null,
              f0_halfTravel_kHz: null,
              fLow_kHz: null,
              fHigh_kHz: null,
              Q: null,
            },
          },
        ],
      },
      {
        id: 'm1-table-6',
        tableNumber: 'LAB2 · Table 6',
        title: 'The Detector at f₀: TP1 Peak vs TP3 DC',
        sourceRef: 'LAB2.pdf, Part B (p. 6)',
        testCondition:
          'Tank tuned to f₀ at half travel; TP1 peak on ×10 scope, TP3 DC on multimeter across six source amplitude settings.',
        rowHeaderLabel: 'Source Setting',
        columns: [
          { key: 'tp1Peak_mV', label: "TP1's Peak", unit: 'mV' },
          { key: 'tp3DC_mV', label: 'TP3, DC', unit: 'mV' },
        ],
        rows: [
          {
            id: 'm1-t6-005v',
            label: '0.05 V',
            kind: 'sweep-point',
            condition: 'Lab generator setting 1 (at f₀)',
            values: { tp1Peak_mV: null, tp3DC_mV: null },
          },
          {
            id: 'm1-t6-010v',
            label: '0.10 V',
            kind: 'sweep-point',
            condition: 'Lab generator setting 2 (at f₀)',
            values: { tp1Peak_mV: null, tp3DC_mV: null },
          },
          {
            id: 'm1-t6-020v',
            label: '0.20 V',
            kind: 'sweep-point',
            condition: 'Lab generator setting 3 (at f₀)',
            values: { tp1Peak_mV: null, tp3DC_mV: null },
          },
          {
            id: 'm1-t6-030v',
            label: '0.30 V',
            kind: 'sweep-point',
            condition: 'Lab generator setting 4 (at f₀)',
            values: { tp1Peak_mV: null, tp3DC_mV: null },
          },
          {
            id: 'm1-t6-050v',
            label: '0.50 V',
            kind: 'sweep-point',
            condition: 'Lab generator setting 5 (at f₀)',
            values: { tp1Peak_mV: null, tp3DC_mV: null },
          },
          {
            id: 'm1-t6-100v',
            label: '1.00 V',
            kind: 'sweep-point',
            condition: 'Lab generator setting 6 (at f₀)',
            values: { tp1Peak_mV: null, tp3DC_mV: null },
          },
        ],
      },
    ],
  },

  m2: {
    milestoneId: 'm2',
    code: 'M2',
    labRef: 'LAB3 · Part B',
    stageName: "Board 1′ RF Amplifier & Biased Detector",
    tables: [
      {
        id: 'm2-table-4',
        tableNumber: 'LAB3 · Table 4',
        title: "M2's Operating Point (DC Bias)",
        sourceRef: 'LAB3 (1).pdf, Part B (p. 8)',
        testCondition:
          'No RF signal; 4.5 V supply (3×AA cells) with 20 mA current limit. Hand assumes β = 100, V_BE = 0.7 V, rail V_R = 3.9 V; Qucs-S uses 4.35 V source.',
        rowHeaderLabel: 'Method',
        columns: [
          { key: 'supplyCurrent_mA', label: 'Supply Current', unit: 'mA' },
          { key: 'rail_V', label: 'Rail V_R', unit: 'V' },
          { key: 'VC1_V', label: 'V_C1', unit: 'V' },
          { key: 'VC2_TP2_V', label: 'V_C2 (TP2)', unit: 'V' },
          { key: 'TP3_rest_V', label: 'TP3 at Rest', unit: 'V' },
        ],
        rows: [
          {
            id: 'm2-t4-hand',
            label: 'Hand',
            kind: 'hand',
            condition: 'β = 100, V_BE = 0.7 V, rail V_R = 3.9 V given in LAB3',
            values: {
              supplyCurrent_mA: null,
              rail_V: null,
              VC1_V: null,
              VC2_TP2_V: null,
              TP3_rest_V: null,
            },
          },
          {
            id: 'm2-t4-qucs',
            label: 'Qucs-S',
            kind: 'simulation',
            condition: 'DC simulation with 4.35 V source (cells minus 1N5819)',
            values: {
              supplyCurrent_mA: null,
              rail_V: null,
              VC1_V: null,
              VC2_TP2_V: null,
              TP3_rest_V: null,
            },
          },
          {
            id: 'm2-t4-measured',
            label: 'Measured',
            kind: 'measured',
            condition: 'Breadboard linear layout, 4.5 V supply, no RF input',
            values: {
              supplyCurrent_mA: null,
              rail_V: null,
              VC1_V: null,
              VC2_TP2_V: null,
              TP3_rest_V: null,
            },
          },
        ],
      },
      {
        id: 'm2-table-5',
        tableNumber: 'LAB3 · Table 5',
        title: "M2's RF Voltage Gain (IN to TP2)",
        sourceRef: 'LAB3 (1).pdf, Part B (p. 8)',
        testCondition:
          'Qucs-S AC simulation (300 kHz – 3 MHz) with 15 pF probe load at TP2; Measured with generator at 0.3 V via 10 kΩ / 10 Ω test divider, RV1 fully up, ×10 probe.',
        rowHeaderLabel: 'Method',
        columns: [
          { key: 'gain_531kHz', label: '531 kHz', unit: 'V/V' },
          { key: 'gain_1MHz', label: '1 MHz', unit: 'V/V' },
          { key: 'gain_1600kHz', label: '1.6 MHz', unit: 'V/V' },
        ],
        rows: [
          {
            id: 'm2-t5-qucs',
            label: 'Qucs-S',
            kind: 'simulation',
            condition: 'Small-signal AC sweep across MW band',
            values: {
              gain_531kHz: null,
              gain_1MHz: null,
              gain_1600kHz: null,
            },
          },
          {
            id: 'm2-t5-measured',
            label: 'Measured',
            kind: 'measured',
            condition: 'Generator = 0.3 V through 1000:1 test divider (≈ 300 µV at IN)',
            values: {
              gain_531kHz: null,
              gain_1MHz: null,
              gain_1600kHz: null,
            },
          },
        ],
      },
      {
        id: 'm2-table-6',
        tableNumber: 'LAB3 · Table 6',
        title: 'The Detector at 1 MHz: TP2 Amplitude & TP3 Rise Above Rest',
        sourceRef: 'LAB3 (1).pdf, Part B (p. 8)',
        testCondition:
          '1 MHz sine fed through 10 kΩ / 10 Ω divider into IN with RV1 at max; TP2 amplitude on ×10 scope, TP3 DC rise on multimeter.',
        rowHeaderLabel: 'Generator (V)',
        columns: [
          { key: 'in_uV', label: 'IN', unit: 'µV' },
          { key: 'tp2Amp_mV', label: "TP2's Amplitude", unit: 'mV' },
          { key: 'tp3Rise_mV', label: "TP3's Rise", unit: 'mV' },
        ],
        rows: [
          {
            id: 'm2-t6-02v',
            label: '0.2 V',
            kind: 'sweep-point',
            condition: 'f = 1 MHz via 10 kΩ / 10 Ω divider',
            values: { in_uV: null, tp2Amp_mV: null, tp3Rise_mV: null },
          },
          {
            id: 'm2-t6-03v',
            label: '0.3 V',
            kind: 'sweep-point',
            condition: 'f = 1 MHz via 10 kΩ / 10 Ω divider',
            values: { in_uV: null, tp2Amp_mV: null, tp3Rise_mV: null },
          },
          {
            id: 'm2-t6-04v',
            label: '0.4 V',
            kind: 'sweep-point',
            condition: 'f = 1 MHz via 10 kΩ / 10 Ω divider',
            values: { in_uV: null, tp2Amp_mV: null, tp3Rise_mV: null },
          },
          {
            id: 'm2-t6-05v',
            label: '0.5 V',
            kind: 'sweep-point',
            condition: 'f = 1 MHz via 10 kΩ / 10 Ω divider',
            values: { in_uV: null, tp2Amp_mV: null, tp3Rise_mV: null },
          },
          {
            id: 'm2-t6-08v',
            label: '0.8 V',
            kind: 'sweep-point',
            condition: 'f = 1 MHz via 10 kΩ / 10 Ω divider',
            values: { in_uV: null, tp2Amp_mV: null, tp3Rise_mV: null },
          },
          {
            id: 'm2-t6-10v',
            label: '1.0 V',
            kind: 'sweep-point',
            condition: 'f = 1 MHz via 10 kΩ / 10 Ω divider',
            values: { in_uV: null, tp2Amp_mV: null, tp3Rise_mV: null },
          },
        ],
      },
      {
        id: 'm2-table-7',
        tableNumber: 'LAB3 · Table 7',
        title: 'M1 and M2 Coupled on the Test Loop',
        sourceRef: 'LAB3 (1).pdf, Part B (p. 8)',
        testCondition:
          '6-turn link joined to IN; Board 1′ kept ≥ 15 cm from M1 tank; LAB2 test loop driven at 0.1 V and moved away until TP3 rises by 20 mV.',
        rowHeaderLabel: 'Test Run',
        columns: [
          { key: 'tunedTo_kHz', label: 'Tuned To', unit: 'kHz' },
          {
            key: 'loopDistance_cm',
            label: "Loop's Distance for 20 mV Rise",
            unit: 'cm',
          },
          {
            key: 'potSetting',
            label: "Potentiometer's Setting (RV1)",
            unit: '—',
            formatHint: 'e.g. Max / 75%',
          },
        ],
        rows: [
          {
            id: 'm2-t7-measured',
            label: 'Measured',
            kind: 'measured',
            condition: 'Generator = 0.1 V on 5-turn test loop; zero oscillation at TP2',
            values: {
              tunedTo_kHz: null,
              loopDistance_cm: null,
              potSetting: null,
            },
          },
        ],
      },
    ],
  },

  m3: {
    milestoneId: 'm3',
    code: 'M3',
    labRef: 'LAB4 · Part B',
    stageName: 'Soldered Board 1′ & LM386 Audio Power Stage',
    tables: [
      {
        id: 'm3-table-4',
        tableNumber: 'LAB4 · Table 4',
        title: "Board 1′ Soldered Beside M2 on the Breadboard",
        sourceRef: 'LAB4 (2).pdf, Part B (p. 9)',
        testCondition:
          'No RF input; Board 1′ fed at 4.5 V (20 mA limit) to confirm DC operating point survived transfer from breadboard to soldered dot board.',
        rowHeaderLabel: 'Build State',
        columns: [
          { key: 'supplyCurrent_mA', label: 'Supply Current', unit: 'mA' },
          { key: 'rail_V', label: 'Rail V_R', unit: 'V' },
          { key: 'VC1_V', label: 'V_C1', unit: 'V' },
          { key: 'VC2_TP2_V', label: 'V_C2 (TP2)', unit: 'V' },
          { key: 'LEVEL_rest_V', label: 'LEVEL at Rest', unit: 'V' },
        ],
        rows: [
          {
            id: 'm3-t4-breadboard',
            label: 'M2, on the breadboard',
            kind: 'measured',
            condition: 'Baseline DC measurements from M2',
            values: {
              supplyCurrent_mA: null,
              rail_V: null,
              VC1_V: null,
              VC2_TP2_V: null,
              LEVEL_rest_V: null,
            },
          },
          {
            id: 'm3-t4-soldered',
            label: 'M3, soldered',
            kind: 'measured',
            condition: 'Board 1′ soldered onto unified dot board',
            values: {
              supplyCurrent_mA: null,
              rail_V: null,
              VC1_V: null,
              VC2_TP2_V: null,
              LEVEL_rest_V: null,
            },
          },
        ],
      },
      {
        id: 'm3-table-5',
        tableNumber: 'LAB4 · Table 5',
        title: "The Audio Board's Gain at 1 kHz (Through the Test Divider)",
        sourceRef: 'LAB4 (2).pdf, Part B (p. 9)',
        testCondition:
          '1 kHz sine at 1.0 V from generator through 10 kΩ / 10 Ω divider into header OUT; RV2 volume max; ×1 scope probe across 8 Ω speaker.',
        rowHeaderLabel: 'Method',
        columns: [
          { key: 'atBoard_mV', label: 'At the Board', unit: 'mV' },
          { key: 'speaker_V', label: 'Speaker', unit: 'V' },
          { key: 'gain_VV', label: 'Gain', unit: 'V/V' },
          { key: 'gain_dB', label: 'Gain', unit: 'dB' },
        ],
        rows: [
          {
            id: 'm3-t5-hand',
            label: 'Hand',
            kind: 'hand',
            condition: 'Generator = 1 V; LM386 Av = 200 (46 dB), R_in = 50 kΩ behind 10 kΩ',
            values: {
              atBoard_mV: null,
              speaker_V: null,
              gain_VV: null,
              gain_dB: null,
            },
          },
          {
            id: 'm3-t5-measured',
            label: 'Measured',
            kind: 'measured',
            condition: 'Generator = 1 V @ 1 kHz on 4×AA (6 V) cells, RV2 fully up',
            values: {
              atBoard_mV: null,
              speaker_V: null,
              gain_VV: null,
              gain_dB: null,
            },
          },
        ],
      },
      {
        id: 'm3-table-6',
        tableNumber: 'LAB4 · Table 6',
        title: 'Stations Heard by a Window (and Indoor ESP32 Signal Check)',
        sourceRef: 'LAB4 (2).pdf, Part B (p. 9)',
        testCondition:
          'Coil upright by a window with volume & RF gain controls raised (plus indoor ESP32 local RF/AM test transmission log).',
        rowHeaderLabel: 'Entry',
        columns: [
          {
            key: 'tuningCapSetting',
            label: "Tuning Capacitor's Setting",
            unit: '—',
            formatHint: 'e.g. ~45% travel / 819 kHz',
          },
          {
            key: 'whatYouHeard',
            label: 'What You Heard',
            unit: '—',
            formatHint: 'Station name / audio clarity',
          },
          {
            key: 'volumeSetting',
            label: "Volume Control's Setting",
            unit: '—',
            formatHint: 'e.g. 60%',
          },
        ],
        rows: [
          {
            id: 'm3-t6-station-1',
            label: 'Station 1',
            kind: 'station',
            condition: 'Window live AM reception',
            values: {
              tuningCapSetting: null,
              whatYouHeard: null,
              volumeSetting: null,
            },
          },
          {
            id: 'm3-t6-station-2',
            label: 'Station 2',
            kind: 'station',
            condition: 'Window live AM reception',
            values: {
              tuningCapSetting: null,
              whatYouHeard: null,
              volumeSetting: null,
            },
          },
          {
            id: 'm3-t6-station-3',
            label: 'Station 3',
            kind: 'station',
            condition: 'Window live AM reception',
            values: {
              tuningCapSetting: null,
              whatYouHeard: null,
              volumeSetting: null,
            },
          },
          {
            id: 'm3-t6-esp32',
            label: 'Indoor ESP32 Test',
            kind: 'station',
            condition: 'Local ESP32 RF/AM generator inside college building',
            values: {
              tuningCapSetting: null,
              whatYouHeard: null,
              volumeSetting: null,
            },
          },
        ],
      },
    ],
  },

  m4: {
    milestoneId: 'm4',
    code: 'M4',
    labRef: 'LAB5 · Part B',
    stageName: '4-LED Signal Meter & Unified 9 V PCB',
    tables: [
      {
        id: 'm4-table-4',
        tableNumber: 'LAB5 · Table 4',
        title: 'The Meter at Rest — LAB5 Spec (6 V) vs Final Unified PCB (9 V)',
        sourceRef: 'LAB5.pdf, Part B (p. 8) & Radio.PDF Final PCB',
        testCondition:
          'Standalone meter powered at 6 V (LAB5 Spec: Red LED D5, R11 = 15 kΩ) vs Final Unified PCB on 9 V battery (~8.3 V post-D4: Blue LED D5, R11 = 10 kΩ).',
        rowHeaderLabel: 'Parameter',
        dualConfigComparison: true,
        columns: [
          {
            key: 'lab5_6v_hand',
            label: 'Hand',
            group: 'LAB5 Spec (6 V)',
            unit: 'V',
          },
          {
            key: 'lab5_6v_measured',
            label: 'Measured',
            group: 'LAB5 Spec (6 V)',
            unit: 'V',
          },
          {
            key: 'final_9v_hand',
            label: 'Hand',
            group: 'Final Unified PCB (9 V)',
            unit: 'V',
          },
          {
            key: 'final_9v_measured',
            label: 'Measured',
            group: 'Final Unified PCB (9 V)',
            unit: 'V',
          },
        ],
        rows: [
          {
            id: 'm4-t4-ref-led',
            label: 'Reference LED (D5)',
            kind: 'parameter',
            unit: 'V',
            condition: 'LAB5: Red (~1.8 V) | Final PCB: Blue (~2.6 V)',
            values: {
              lab5_6v_hand: null,
              lab5_6v_measured: null,
              final_9v_hand: null,
              final_9v_measured: null,
            },
          },
          {
            id: 'm4-t4-vz-low',
            label: 'V_Z, lowest',
            kind: 'parameter',
            unit: 'V',
            condition: 'RV3 at bottom: LAB5 R11 = 15 kΩ | Final R11 = 10 kΩ',
            values: {
              lab5_6v_hand: null,
              lab5_6v_measured: null,
              final_9v_hand: null,
              final_9v_measured: null,
            },
          },
          {
            id: 'm4-t4-vz-high',
            label: 'V_Z, highest',
            kind: 'parameter',
            unit: 'V',
            condition: 'RV3 at top: LAB5 R11 = 15 kΩ | Final R11 = 10 kΩ',
            values: {
              lab5_6v_hand: null,
              lab5_6v_measured: null,
              final_9v_hand: null,
              final_9v_measured: null,
            },
          },
          {
            id: 'm4-t4-t1',
            label: 'T1 (Tap 1)',
            kind: 'parameter',
            unit: 'V',
            condition: 'Ladder ratio 10 kΩ / 149 kΩ × V+',
            values: {
              lab5_6v_hand: null,
              lab5_6v_measured: null,
              final_9v_hand: null,
              final_9v_measured: null,
            },
          },
          {
            id: 'm4-t4-t2',
            label: 'T2 (Tap 2)',
            kind: 'parameter',
            unit: 'V',
            condition: 'Ladder ratio 20 kΩ / 149 kΩ × V+',
            values: {
              lab5_6v_hand: null,
              lab5_6v_measured: null,
              final_9v_hand: null,
              final_9v_measured: null,
            },
          },
          {
            id: 'm4-t4-t3',
            label: 'T3 (Tap 3)',
            kind: 'parameter',
            unit: 'V',
            condition: 'Ladder ratio 42 kΩ / 149 kΩ × V+',
            values: {
              lab5_6v_hand: null,
              lab5_6v_measured: null,
              final_9v_hand: null,
              final_9v_measured: null,
            },
          },
          {
            id: 'm4-t4-t4',
            label: 'T4 (Tap 4)',
            kind: 'parameter',
            unit: 'V',
            condition: 'Ladder ratio 81 kΩ / 149 kΩ × V+',
            values: {
              lab5_6v_hand: null,
              lab5_6v_measured: null,
              final_9v_hand: null,
              final_9v_measured: null,
            },
          },
        ],
      },
      {
        id: 'm4-table-5',
        tableNumber: 'LAB5 · Table 5',
        title: 'Rise of LEVEL That Lights Each LED (Stand-In Test)',
        sourceRef: 'LAB5.pdf, Part B (p. 8) & Radio.PDF Final PCB',
        testCondition:
          'LEVEL stand-in divider (39 kΩ / 10 kΩ pot / 10 kΩ) set to rest LEVEL and RV3 trimmed to v_M = 0.2 V; stand-in raised slowly (≥ 1 s settling for τ = 0.1 s).',
        rowHeaderLabel: 'Meter Stage',
        dualConfigComparison: true,
        columns: [
          {
            key: 'lab5_6v_hand',
            label: 'Hand',
            group: 'LAB5 Spec (6 V)',
            unit: 'mV',
          },
          {
            key: 'lab5_6v_measured',
            label: 'Measured',
            group: 'LAB5 Spec (6 V)',
            unit: 'mV',
          },
          {
            key: 'final_9v_hand',
            label: 'Hand',
            group: 'Final Unified PCB (9 V)',
            unit: 'mV',
          },
          {
            key: 'final_9v_measured',
            label: 'Measured',
            group: 'Final Unified PCB (9 V)',
            unit: 'mV',
          },
        ],
        rows: [
          {
            id: 'm4-t5-led1',
            label: 'LED 1 (T1)',
            kind: 'parameter',
            unit: 'mV',
            condition: 'ΔLEVEL = (T1 − 0.2 V) / 11',
            values: {
              lab5_6v_hand: null,
              lab5_6v_measured: null,
              final_9v_hand: null,
              final_9v_measured: null,
            },
          },
          {
            id: 'm4-t5-led2',
            label: 'LED 2 (T2)',
            kind: 'parameter',
            unit: 'mV',
            condition: 'ΔLEVEL = (T2 − 0.2 V) / 11',
            values: {
              lab5_6v_hand: null,
              lab5_6v_measured: null,
              final_9v_hand: null,
              final_9v_measured: null,
            },
          },
          {
            id: 'm4-t5-led3',
            label: 'LED 3 (T3)',
            kind: 'parameter',
            unit: 'mV',
            condition: 'ΔLEVEL = (T3 − 0.2 V) / 11',
            values: {
              lab5_6v_hand: null,
              lab5_6v_measured: null,
              final_9v_hand: null,
              final_9v_measured: null,
            },
          },
          {
            id: 'm4-t5-led4',
            label: 'LED 4 (T4)',
            kind: 'parameter',
            unit: 'mV',
            condition: 'ΔLEVEL = (T4 − 0.2 V) / 11',
            values: {
              lab5_6v_hand: null,
              lab5_6v_measured: null,
              final_9v_hand: null,
              final_9v_measured: null,
            },
          },
        ],
      },
      {
        id: 'm4-table-6',
        tableNumber: 'LAB5 · Table 6',
        title: 'Stations on the Signal Meter — LAB5 Spec (6 V) vs Final Unified PCB (9 V)',
        sourceRef: 'LAB5.pdf, Part B (p. 8) & Radio.PDF Final PCB',
        testCondition:
          'All stages joined; RV3 zeroed between two stations until LED 1 just turns OFF; sweep across MW band logging LED climb and multimeter LEVEL voltage.',
        rowHeaderLabel: 'Station',
        dualConfigComparison: true,
        columns: [
          {
            key: 'tuningCapSetting',
            label: "Tuning Cap Setting",
            unit: '—',
            formatHint: 'Dial angle / kHz',
          },
          {
            key: 'ledsLit_6v',
            label: 'LEDs Lit',
            group: 'LAB5 Spec (6 V)',
            unit: '0–4',
          },
          {
            key: 'level_6v',
            label: 'LEVEL',
            group: 'LAB5 Spec (6 V)',
            unit: 'V',
          },
          {
            key: 'ledsLit_9v',
            label: 'LEDs Lit',
            group: 'Final Unified PCB (9 V)',
            unit: '0–4',
          },
          {
            key: 'level_9v',
            label: 'LEVEL',
            group: 'Final Unified PCB (9 V)',
            unit: 'V',
          },
          {
            key: 'whatYouHeard',
            label: 'What You Heard',
            unit: '—',
          },
        ],
        rows: [
          {
            id: 'm4-t6-station-1',
            label: 'Station 1',
            kind: 'station',
            condition: 'Tuned for peak LED count',
            values: {
              tuningCapSetting: null,
              ledsLit_6v: null,
              level_6v: null,
              ledsLit_9v: null,
              level_9v: null,
              whatYouHeard: null,
            },
          },
          {
            id: 'm4-t6-station-2',
            label: 'Station 2',
            kind: 'station',
            condition: 'Tuned for peak LED count',
            values: {
              tuningCapSetting: null,
              ledsLit_6v: null,
              level_6v: null,
              ledsLit_9v: null,
              level_9v: null,
              whatYouHeard: null,
            },
          },
          {
            id: 'm4-t6-station-3',
            label: 'Station 3',
            kind: 'station',
            condition: 'Tuned for peak LED count',
            values: {
              tuningCapSetting: null,
              ledsLit_6v: null,
              level_6v: null,
              ledsLit_9v: null,
              level_9v: null,
              whatYouHeard: null,
            },
          },
          {
            id: 'm4-t6-station-4',
            label: 'Station 4',
            kind: 'station',
            condition: 'Tuned for peak LED count',
            values: {
              tuningCapSetting: null,
              ledsLit_6v: null,
              level_6v: null,
              ledsLit_9v: null,
              level_9v: null,
              whatYouHeard: null,
            },
          },
        ],
        extraFields: [
          {
            id: 'm4-t6-coil-direction',
            label: "The coil's direction that lights the most LEDs (strongest station)",
            unit: 'orientation / heading',
            value: null,
          },
        ],
      },
    ],
  },
};

export const ALL_MEASUREMENT_TABLES: MeasurementTableSchema[] = [
  ...MILESTONE_MEASUREMENTS.m1.tables,
  ...MILESTONE_MEASUREMENTS.m2.tables,
  ...MILESTONE_MEASUREMENTS.m3.tables,
  ...MILESTONE_MEASUREMENTS.m4.tables,
];

export function getMeasurementsForMilestone(
  milestoneId: MilestoneId,
): MilestoneMeasurements {
  return MILESTONE_MEASUREMENTS[milestoneId];
}

/**
 * Counts populated vs total experimental slots for UI completion badges.
 */
export function getTableCompletionStats(table: MeasurementTableSchema): {
  filled: number;
  total: number;
} {
  let filled = 0;
  let total = 0;

  for (const row of table.rows) {
    for (const col of table.columns) {
      total += 1;
      if (row.values[col.key] !== null && row.values[col.key] !== undefined) {
        filled += 1;
      }
    }
  }

  if (table.extraFields) {
    for (const field of table.extraFields) {
      total += 1;
      if (field.value !== null && field.value !== undefined) {
        filled += 1;
      }
    }
  }

  return { filled, total };
}
