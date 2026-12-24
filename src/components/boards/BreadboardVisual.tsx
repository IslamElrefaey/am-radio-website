import React, { useMemo, useState } from 'react';

export interface BreadboardVisualProps {
  stage: 'm1' | 'm2';
  className?: string;
}

interface BoardComponentInfo {
  id: string;
  designator: string;
  name: string;
  value: string;
  location: string;
  role: string;
  note?: string;
  kind: 'passive' | 'active' | 'coil' | 'testpoint' | 'callout';
}

const M1_COMPONENTS: BoardComponentInfo[] = [
  {
    id: 'm1-loop',
    designator: 'LOOP',
    name: '5-Turn Bench Test Loop',
    value: '5 turns · Coaxial inductive feed',
    location: 'Left of L1 (inductively coupled)',
    role: 'Injects 531–1602 kHz test RF from ESP32 / function generator into L1 without direct electrical loading.',
    note: 'Kept decoupled from TP1 so coil selectivity (Q) stays undisturbed during sweep measurements.',
    kind: 'coil',
  },
  {
    id: 'm1-l1',
    designator: 'L1',
    name: 'Hand-Wound MW Tank Coil',
    value: '75 turns · 0.3 mm Cu · Ø50 mm PVC (≈ 291.5 µH)',
    location: 'External former → Cols 12 & 12 GND',
    role: 'Primary tank inductor resonating with VC1 to select one medium-wave carrier.',
    note: 'Single-layer 25 mm winding length on 50 mm PVC pipe matches Wheeler’s formula L ≈ 291.5 µH.',
    kind: 'coil',
  },
  {
    id: 'm1-vc1',
    designator: 'VC1',
    name: 'Variable Tuning Capacitor',
    value: '20–280 pF (AM section)',
    location: 'Cols 14–18 (parallel with L1)',
    role: 'Sweeps resonant frequency f₀ across the 531–1602 kHz broadcast band.',
    note: 'Connect rotor frame to GND rail to reduce hand-capacitance detuning during manual adjustment.',
    kind: 'passive',
  },
  {
    id: 'm1-tp1',
    designator: 'TP1',
    name: 'Tank Resonance Test Point',
    value: '×10 Scope Probe Only (~15 pF)',
    location: 'Col 19 (Top of L1 ∥ VC1)',
    role: 'Monitors peak resonant RF carrier amplitude and −3 dB bandwidth (f_low, f_high) for Q calculation.',
    note: 'Never use a ×1 probe here (~100 pF shifts f₀ drastically downward and crushes Q).',
    kind: 'testpoint',
  },
  {
    id: 'm1-d1',
    designator: 'D_M1',
    name: '1N60P Envelope Detector Diode',
    value: 'Low-Vf point-contact diode',
    location: 'Cols 20 → 28 (Row E)',
    role: 'Rectifies positive RF carrier peaks from TP1 to charge the detector RC network at TP3.',
    note: 'Standalone M1 unbiased diode exhibits a sub-100 mV dead zone, motivating M2’s RF amp + biased 1N4148.',
    kind: 'active',
  },
  {
    id: 'm1-r6',
    designator: 'R6',
    name: 'Detector Bleeder Resistor',
    value: '15 kΩ (Brown · Green · Orange · Gold)',
    location: 'Col 30 (Row E → GND rail)',
    role: 'Discharges C5 between audio modulation peaks so TP3 tracks the AM envelope.',
    note: 'Forms τ = R·C = 15 kΩ × 3.3 nF = 49.5 µs (bridges 1 µs RF cycles, tracks ≤ 5 kHz audio).',
    kind: 'passive',
  },
  {
    id: 'm1-c5',
    designator: 'C5',
    name: 'Detector RF Bypass Capacitor',
    value: '3.3 nF ceramic disc (code 332)',
    location: 'Col 34 (Row E → GND rail)',
    role: 'Holds carrier peaks smooth while shunting residual 531–1602 kHz RF to ground.',
    kind: 'passive',
  },
  {
    id: 'm1-tp3',
    designator: 'TP3',
    name: 'Detector Output Node',
    value: 'Multimeter DC / ESP32 GPIO34 ADC',
    location: 'Col 37 (Detector cathode bus)',
    role: 'Provides DC voltage proportional to carrier strength for bench sweep & transfer-curve characterization.',
    note: 'Sampled automatically by Team 23’s ESP32 web sweep monitor to locate f₀ without a 2 MHz sound card.',
    kind: 'testpoint',
  },
];

const M2_COMPONENTS: BoardComponentInfo[] = [
  {
    id: 'm2-link',
    designator: 'L2',
    name: '6-Turn Coupling Link',
    value: '6 turns over L1 GND end',
    location: 'Input cols 2–3 (≥ 15 cm from tank)',
    role: 'Steps down tank impedance to drive Q1 without loading L1 selectivity.',
    note: 'Keep tank ≥ 15 cm away from Board 1′ so amplified RF at Q2 cannot couple back into L1.',
    kind: 'coil',
  },
  {
    id: 'm2-rail',
    designator: 'D1 / R1 / C1 / C2',
    name: 'Supply Protection & Rail RC Filter',
    value: '1N5819 + 220 Ω + 10 µF ∥ 100 nF',
    location: 'Top rail cols 3–14',
    role: 'Protects BJTs against reverse polarity (~0.15 V drop) and isolates decoupled rail V_R from battery impedance.',
    note: 'C2 (10 µF) absorbs low-frequency ripple while C1 (100 nF) shunts RF directly near the V_R bus.',
    kind: 'passive',
  },
  {
    id: 'm2-rv1',
    designator: 'RV1',
    name: 'RF Gain Potentiometer',
    value: '1 kΩ linear rotary',
    location: 'Cols 5–7 (Rows G–J)',
    role: 'Attenuates strong local broadcasts before Q1 to prevent Q2 collector clipping.',
    kind: 'passive',
  },
  {
    id: 'm2-c3',
    designator: 'C3',
    name: 'Stage-1 Coupling Capacitor',
    value: '10 nF ceramic disc (code 103)',
    location: 'Cols 8–12 (Row F)',
    role: 'Passes 531–1602 kHz RF from RV1 wiper to Q1 base while blocking DC bias.',
    kind: 'passive',
  },
  {
    id: 'm2-q1',
    designator: 'Q1 + R2 / R3',
    name: 'RF Stage 1 (Common-Emitter)',
    value: '2N3904 · R2 = 2 kΩ · R3 = 100 kΩ',
    location: 'Cols 12–14 (E=12, B=13, C=14)',
    role: 'First wideband collector-feedback RF amplifier stage with negative DC self-bias.',
    note: 'R3 (100 kΩ) runs collector-to-base for bias stability; leads cut short and seated flat.',
    kind: 'active',
  },
  {
    id: 'm2-spacing',
    designator: 'GAP ≥ 10',
    name: 'Anti-Oscillation Linear Isolation Gap',
    value: '16 cols (≥ 10 empty rows enforced)',
    location: 'Between Q1 Base (Col 13) & Q2 Collector (Col 29)',
    role: 'Prevents stray breadboard row-to-row capacitance (~2 pF/row) from closing a 1 MHz positive feedback loop.',
    note: 'Strict straight-line layout with flat jumpers guarantees a clean, oscillation-free TP2 across full RV1 travel.',
    kind: 'callout',
  },
  {
    id: 'm2-c4',
    designator: 'C4',
    name: 'Interstage Coupling Capacitor',
    value: '10 nF ceramic disc (code 103)',
    location: 'Cols 17–21 (flat jumper to Col 28)',
    role: 'Couples amplified RF from Q1 collector to Q2 base while isolating stage DC operating points.',
    kind: 'passive',
  },
  {
    id: 'm2-q2',
    designator: 'Q2 + R4 / R5',
    name: 'RF Stage 2 (Common-Emitter)',
    value: '2N3904 · R4 = 2 kΩ · R5 = 100 kΩ',
    location: 'Cols 27–29 (E=27, B=28, C=29)',
    role: 'Second RF gain stage lifting microvolt carriers to hundreds of millivolts at TP2.',
    note: 'Q2 collector DC also gently forward-biases D2 right onto its conduction knee.',
    kind: 'active',
  },
  {
    id: 'm2-tp2',
    designator: 'TP2',
    name: 'Amplified RF Output Test Point',
    value: '×10 Scope Probe (~15 pF)',
    location: 'Col 29 (Q2 Collector)',
    role: 'Primary oscillation & RF gain verification node (531 kHz, 1 MHz, 1.6 MHz).',
    note: 'Must show flat DC with generator off across the entire RV1 rotation.',
    kind: 'testpoint',
  },
  {
    id: 'm2-d2',
    designator: 'D2 / R6 / C5',
    name: 'Forward-Biased Envelope Detector',
    value: '1N4148 + 15 kΩ ∥ 3.3 nF',
    location: 'Cols 30–37',
    role: 'Biased by Q2 collector DC so even tiny RF swings modulate current cleanly without a dead zone.',
    kind: 'active',
  },
  {
    id: 'm2-level',
    designator: 'LEVEL / TP3',
    name: 'DC Signal Strength Tap',
    value: 'Rest ≈ 1 V · Climbs with carrier',
    location: 'Col 37 (D2 cathode)',
    role: 'Outputs smoothed DC carrier level for M2 detector curve & M4 4-LED signal meter input.',
    kind: 'testpoint',
  },
  {
    id: 'm2-out',
    designator: 'C6 → OUT',
    name: 'Audio Output Coupling Stage',
    value: '1 µF electrolytic → OUT header',
    location: 'Cols 38–42',
    role: 'Blocks detector DC (LEVEL) and delivers clean AC demodulated audio envelope to M3.',
    kind: 'testpoint',
  },
];

// Breadboard coordinate system (45 columns)
const BB_LEFT = 152;
const COL_STEP = 17;
const colX = (col: number) => BB_LEFT + (col - 1) * COL_STEP;

// Row Y coordinates
const RAIL_TOP_POS_Y = 74;
const RAIL_TOP_NEG_Y = 92;
const ROW_TOP_Y = [126, 144, 162, 180, 198]; // A, B, C, D, E
const ROW_BOT_Y = [242, 260, 278, 296, 314]; // F, G, H, I, J
const RAIL_BOT_POS_Y = 348;
const RAIL_BOT_NEG_Y = 366;

const rowY = (row: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I' | 'J') => {
  const idx = 'ABCDE'.indexOf(row);
  if (idx >= 0) return ROW_TOP_Y[idx];
  return ROW_BOT_Y['FGHIJ'.indexOf(row)];
};

function ResistorAxial({
  x1,
  y1,
  x2,
  y2,
  bands,
  label,
  labelOffset = { x: 0, y: -12 },
  highlighted,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  bands: [string, string, string, string];
  label: string;
  labelOffset?: { x: number; y: number };
  highlighted?: boolean;
}) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const bodyLen = Math.min(34, Math.max(24, len * 0.56));
  const bodyH = 11;

  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#A1A1AA" strokeWidth={2.4} strokeLinecap="round" />
      <circle cx={x1} cy={y1} r={2.8} fill="#D4D4D8" stroke="#18181B" strokeWidth={1} />
      <circle cx={x2} cy={y2} r={2.8} fill="#D4D4D8" stroke="#18181B" strokeWidth={1} />
      <g transform={`translate(${mx}, ${my}) rotate(${angle})`}>
        {highlighted && (
          <rect
            x={-bodyLen / 2 - 4}
            y={-bodyH / 2 - 4}
            width={bodyLen + 8}
            height={bodyH + 8}
            rx={6}
            fill="none"
            stroke="var(--accent-led, #FAFAFA)"
            strokeWidth={1.8}
          />
        )}
        <rect
          x={-bodyLen / 2}
          y={-bodyH / 2}
          width={bodyLen}
          height={bodyH}
          rx={4.5}
          fill="#DEC29B"
          stroke="#6B5335"
          strokeWidth={1}
        />
        <rect x={-bodyLen * 0.34} y={-bodyH / 2 + 0.5} width={3.2} height={bodyH - 1} fill={bands[0]} />
        <rect x={-bodyLen * 0.14} y={-bodyH / 2 + 0.5} width={3.2} height={bodyH - 1} fill={bands[1]} />
        <rect x={bodyLen * 0.06} y={-bodyH / 2 + 0.5} width={3.2} height={bodyH - 1} fill={bands[2]} />
        <rect x={bodyLen * 0.28} y={-bodyH / 2 + 0.5} width={2.8} height={bodyH - 1} fill={bands[3]} />
        <rect
          x={-bodyLen / 2 + 3}
          y={-bodyH / 2 + 1.5}
          width={bodyLen - 6}
          height={2}
          rx={1}
          fill="rgba(255,255,255,0.28)"
        />
      </g>
      <text
        x={mx + labelOffset.x}
        y={my + labelOffset.y}
        textAnchor="middle"
        className="font-mono text-[9.5px] font-semibold select-none"
        fill="#18181B"
      >
        {label}
      </text>
    </g>
  );
}

function CeramicDiscCap({
  x1,
  y1,
  x2,
  y2,
  code,
  label,
  highlighted,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  code: string;
  label: string;
  highlighted?: boolean;
}) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  return (
    <g>
      <line x1={x1} y1={y1} x2={mx} y2={my} stroke="#A1A1AA" strokeWidth={2} />
      <line x1={x2} y1={y2} x2={mx} y2={my} stroke="#A1A1AA" strokeWidth={2} />
      <circle cx={x1} cy={y1} r={2.5} fill="#D4D4D8" stroke="#18181B" strokeWidth={0.9} />
      <circle cx={x2} cy={y2} r={2.5} fill="#D4D4D8" stroke="#18181B" strokeWidth={0.9} />
      {highlighted && (
        <circle cx={mx} cy={my} r={13} fill="none" stroke="var(--accent-led, #FAFAFA)" strokeWidth={1.8} />
      )}
      <circle cx={mx} cy={my} r={9.5} fill="#C97036" stroke="#7C3F19" strokeWidth={1.2} />
      <circle cx={mx - 2.5} cy={my - 2.5} r={2.4} fill="rgba(255,255,255,0.2)" />
      <text
        x={mx}
        y={my + 3}
        textAnchor="middle"
        className="font-mono text-[7px] font-bold select-none"
        fill="#271306"
      >
        {code}
      </text>
      <text
        x={mx}
        y={my + 19}
        textAnchor="middle"
        className="font-mono text-[9px] font-semibold select-none"
        fill="#18181B"
      >
        {label}
      </text>
    </g>
  );
}

function ElectrolyticCap({
  cx,
  cy,
  xPos,
  yPos,
  xNeg,
  yNeg,
  label,
  sleeve = '#1D4ED8',
  radius = 12,
  highlighted,
}: {
  cx: number;
  cy: number;
  xPos: number;
  yPos: number;
  xNeg: number;
  yNeg: number;
  label: string;
  sleeve?: string;
  radius?: number;
  highlighted?: boolean;
}) {
  return (
    <g>
      <line x1={xPos} y1={yPos} x2={cx} y2={cy} stroke="#A1A1AA" strokeWidth={2} />
      <line x1={xNeg} y1={yNeg} x2={cx} y2={cy} stroke="#A1A1AA" strokeWidth={2} />
      <circle cx={xPos} cy={yPos} r={2.6} fill="#D4D4D8" stroke="#18181B" strokeWidth={0.9} />
      <circle cx={xNeg} cy={yNeg} r={2.6} fill="#D4D4D8" stroke="#18181B" strokeWidth={0.9} />
      {highlighted && (
        <circle cx={cx} cy={cy} r={radius + 4} fill="none" stroke="var(--accent-led, #FAFAFA)" strokeWidth={1.8} />
      )}
      <circle cx={cx} cy={cy} r={radius} fill={sleeve} stroke="#18181B" strokeWidth={1.2} />
      <circle cx={cx} cy={cy} r={radius * 0.68} fill="#D4D4D8" stroke="#52525B" strokeWidth={0.9} />
      {/* Vent score cross */}
      <line x1={cx - radius * 0.45} y1={cy} x2={cx + radius * 0.45} y2={cy} stroke="#71717A" strokeWidth={1} />
      <line x1={cx} y1={cy - radius * 0.45} x2={cx} y2={cy + radius * 0.45} stroke="#71717A" strokeWidth={1} />
      {/* Polarity stripe */}
      <path
        d={`M ${cx + radius * 0.55} ${cy - radius * 0.72} A ${radius} ${radius} 0 0 1 ${cx + radius * 0.55} ${cy + radius * 0.72}`}
        fill="none"
        stroke="#E4E4E7"
        strokeWidth={3.2}
      />
      <text
        x={cx}
        y={cy - radius - 5}
        textAnchor="middle"
        className="font-mono text-[9px] font-bold select-none"
        fill="#18181B"
      >
        {label}
      </text>
    </g>
  );
}

function AxialDiode({
  x1,
  y1,
  x2,
  y2,
  variant,
  label,
  highlighted,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  variant: 'glass' | 'black';
  label: string;
  highlighted?: boolean;
}) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const bodyLen = 24;
  const bodyH = 10;

  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#A1A1AA" strokeWidth={2.2} />
      <circle cx={x1} cy={y1} r={2.6} fill="#D4D4D8" stroke="#18181B" strokeWidth={0.9} />
      <circle cx={x2} cy={y2} r={2.6} fill="#D4D4D8" stroke="#18181B" strokeWidth={0.9} />
      <g transform={`translate(${mx}, ${my}) rotate(${angle})`}>
        {highlighted && (
          <rect
            x={-bodyLen / 2 - 4}
            y={-bodyH / 2 - 4}
            width={bodyLen + 8}
            height={bodyH + 8}
            rx={5}
            fill="none"
            stroke="var(--accent-led, #FAFAFA)"
            strokeWidth={1.8}
          />
        )}
        <rect
          x={-bodyLen / 2}
          y={-bodyH / 2}
          width={bodyLen}
          height={bodyH}
          rx={3}
          fill={variant === 'glass' ? '#EA580C' : '#27272A'}
          stroke={variant === 'glass' ? '#7C2D12' : '#09090B'}
          strokeWidth={1}
        />
        {/* Cathode band at x2 end (+x in local coords) */}
        <rect
          x={bodyLen / 2 - 5.5}
          y={-bodyH / 2 + 0.6}
          width={3}
          height={bodyH - 1.2}
          fill={variant === 'glass' ? '#18181B' : '#D4D4D8'}
        />
        <rect
          x={-bodyLen / 2 + 2}
          y={-bodyH / 2 + 1.5}
          width={bodyLen - 6}
          height={2}
          rx={1}
          fill="rgba(255,255,255,0.25)"
        />
      </g>
      <text
        x={mx}
        y={my - 11}
        textAnchor="middle"
        className="font-mono text-[9.5px] font-bold select-none"
        fill="#18181B"
      >
        {label}
      </text>
    </g>
  );
}

function TransistorTO92({
  eCol,
  bCol,
  cCol,
  yRow,
  label,
  highlighted,
}: {
  eCol: number;
  bCol: number;
  cCol: number;
  yRow: number;
  label: string;
  highlighted?: boolean;
}) {
  const bx = colX(bCol);
  const ex = colX(eCol);
  const cx = colX(cCol);
  const bodyY = yRow - 16;

  return (
    <g>
      {/* Leads */}
      <line x1={ex} y1={yRow} x2={bx - 7} y2={bodyY + 4} stroke="#A1A1AA" strokeWidth={2.2} />
      <line x1={bx} y1={yRow} x2={bx} y2={bodyY + 4} stroke="#A1A1AA" strokeWidth={2.2} />
      <line x1={cx} y1={yRow} x2={bx + 7} y2={bodyY + 4} stroke="#A1A1AA" strokeWidth={2.2} />
      <circle cx={ex} cy={yRow} r={2.6} fill="#D4D4D8" stroke="#18181B" strokeWidth={0.9} />
      <circle cx={bx} cy={yRow} r={2.6} fill="#D4D4D8" stroke="#18181B" strokeWidth={0.9} />
      <circle cx={cx} cy={yRow} r={2.6} fill="#D4D4D8" stroke="#18181B" strokeWidth={0.9} />
      {highlighted && (
        <circle cx={bx} cy={bodyY - 4} r={19} fill="none" stroke="var(--accent-led, #FAFAFA)" strokeWidth={1.8} />
      )}
      {/* TO-92 D-shaped body */}
      <path
        d={`M ${bx - 13} ${bodyY + 4} L ${bx + 13} ${bodyY + 4} L ${bx + 13} ${bodyY - 4} A 13 11 0 0 0 ${bx - 13} ${bodyY - 4} Z`}
        fill="#18181B"
        stroke="#52525B"
        strokeWidth={1.1}
      />
      <text
        x={bx}
        y={bodyY - 2}
        textAnchor="middle"
        className="font-mono text-[7.5px] font-bold select-none"
        fill="#FAFAFA"
      >
        {label}
      </text>
      <text
        x={ex}
        y={yRow + 12}
        textAnchor="middle"
        className="font-mono text-[7.5px] font-bold select-none"
        fill="#52525B"
      >
        E
      </text>
      <text
        x={bx}
        y={yRow + 12}
        textAnchor="middle"
        className="font-mono text-[7.5px] font-bold select-none"
        fill="#52525B"
      >
        B
      </text>
      <text
        x={cx}
        y={yRow + 12}
        textAnchor="middle"
        className="font-mono text-[7.5px] font-bold select-none"
        fill="#52525B"
      >
        C
      </text>
    </g>
  );
}

function ProbeTag({
  x,
  y,
  label,
  sub,
  color = 'var(--accent-led, #FAFAFA)',
  direction = 'up',
  targetY,
  highlighted,
}: {
  x: number;
  y: number;
  label: string;
  sub?: string;
  color?: string;
  direction?: 'up' | 'down';
  targetY?: number;
  highlighted?: boolean;
}) {
  const pillH = sub ? 25 : 18;
  const pillY =
    targetY !== undefined
      ? targetY
      : direction === 'up'
        ? 14
        : 396;
  const anchorY = direction === 'up' ? pillY + pillH : pillY;
  return (
    <g>
      <line x1={x} y1={y} x2={x} y2={anchorY} stroke={color} strokeWidth={1.8} strokeDasharray="3 2" />
      <circle cx={x} cy={y} r={5} fill="#09090B" stroke={color} strokeWidth={2.2} />
      <circle cx={x} cy={y} r={2} fill={color} />
      <rect
        x={x - 38}
        y={pillY}
        width={76}
        height={pillH}
        rx={5}
        fill="#09090B"
        stroke={highlighted ? '#FAFAFA' : color}
        strokeWidth={highlighted ? 1.8 : 1.2}
      />
      <text
        x={x}
        y={pillY + 11.5}
        textAnchor="middle"
        className="font-mono text-[9.5px] font-bold select-none"
        fill="#FAFAFA"
      >
        {label}
      </text>
      {sub && (
        <text
          x={x}
          y={pillY + 21}
          textAnchor="middle"
          className="font-mono text-[7.5px] select-none"
          fill="#A1A1AA"
        >
          {sub}
        </text>
      )}
    </g>
  );
}

export function BreadboardVisual({ stage, className = '' }: BreadboardVisualProps) {
  const components = stage === 'm1' ? M1_COMPONENTS : M2_COMPONENTS;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const activeId = useMemo(() => {
    const candidate = hoveredId ?? selectedId;
    if (candidate && components.some((c) => c.id === candidate)) return candidate;
    return null;
  }, [hoveredId, selectedId, components]);

  const activeInfo = activeId ? components.find((c) => c.id === activeId) ?? null : null;

  // Memoize breadboard hole matrix for crisp fast rendering
  const holes = useMemo(() => {
    const mainHoles: Array<{ x: number; y: number }> = [];
    for (let c = 1; c <= 45; c++) {
      const x = colX(c);
      for (const y of ROW_TOP_Y) mainHoles.push({ x, y });
      for (const y of ROW_BOT_Y) mainHoles.push({ x, y });
    }
    const railHoles: Array<{ x: number; y: number }> = [];
    // Rail groups of 5 holes separated by 1 skipped column, matching authentic solderless breadboards
    for (let grp = 0; grp < 7; grp++) {
      const baseCol = 3 + grp * 6;
      for (let i = 0; i < 5; i++) {
        const c = baseCol + i;
        if (c > 44) break;
        const x = colX(c);
        railHoles.push({ x, y: RAIL_TOP_POS_Y });
        railHoles.push({ x, y: RAIL_TOP_NEG_Y });
        railHoles.push({ x, y: RAIL_BOT_POS_Y });
        railHoles.push({ x, y: RAIL_BOT_NEG_Y });
      }
    }
    return { mainHoles, railHoles };
  }, []);

  const interactiveHandlers = (id: string) => ({
    'data-part-id': id,
    role: 'button' as const,
    tabIndex: 0,
    style: { cursor: 'pointer', outline: 'none' },
    'aria-label': components.find((c) => c.id === id)?.name ?? id,
  });

  const handleSvgMouseOver = (e: React.MouseEvent<SVGSVGElement>) => {
    const partId =
      (e.target as Element | null)?.closest<SVGGElement>('[data-part-id]')
        ?.dataset.partId ?? null;
    setHoveredId((prev) => (prev === partId ? prev : partId));
  };

  const handleSvgMouseLeave = () => {
    setHoveredId((prev) => (prev === null ? prev : null));
  };

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const partId = (e.target as Element | null)?.closest<SVGGElement>(
      '[data-part-id]',
    )?.dataset.partId;
    if (partId) {
      setSelectedId((prev) => (prev === partId ? null : partId));
    }
  };

  const handleSvgKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const partId = (e.target as Element | null)?.closest<SVGGElement>(
      '[data-part-id]',
    )?.dataset.partId;
    if (partId) {
      e.preventDefault();
      setSelectedId((prev) => (prev === partId ? null : partId));
    }
  };

  const isHighlighted = (id: string) => activeId === id;

  return (
    <div className={`flex h-full w-full flex-col overflow-hidden bg-[#09090B] ${className}`}>
      {/* SVG Canvas */}
      <div className="relative flex h-full w-full flex-1 items-center justify-center overflow-hidden bg-[#09090B] p-3 sm:p-5">
        <svg
          viewBox="0 0 960 432"
          preserveAspectRatio="xMidYMid meet"
          onMouseOver={handleSvgMouseOver}
          onMouseLeave={handleSvgMouseLeave}
          onClick={handleSvgClick}
          onKeyDown={handleSvgKeyDown}
          className="block h-full w-full max-h-full max-w-full"
          role="img"
          aria-label={
            stage === 'm1'
              ? 'Interactive 2D solderless breadboard diagram for Milestone 1 LC tank and detector'
              : 'Interactive 2D solderless breadboard diagram for Milestone 2 straight-line RF amplifier with at least 10 empty rows'
          }
        >
          <defs>
            <linearGradient id={`bb-body-${stage}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#EFEDE6" />
              <stop offset="50%" stopColor="#E6E3DA" />
              <stop offset="100%" stopColor="#DDD9CE" />
            </linearGradient>
            <linearGradient id={`bb-ravine-${stage}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#C9C5B9" />
              <stop offset="50%" stopColor="#D9D6CC" />
              <stop offset="100%" stopColor="#C9C5B9" />
            </linearGradient>
            <linearGradient id={`pvc-grad-${stage}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#52525B" />
              <stop offset="35%" stopColor="#A1A1AA" />
              <stop offset="70%" stopColor="#71717A" />
              <stop offset="100%" stopColor="#3F3F46" />
            </linearGradient>
            <linearGradient id={`copper-coil-${stage}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#92400E" />
              <stop offset="38%" stopColor="#F59E0B" />
              <stop offset="68%" stopColor="#D97706" />
              <stop offset="100%" stopColor="#78350F" />
            </linearGradient>
            <linearGradient id={`pot-metal-${stage}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#E4E4E7" />
              <stop offset="50%" stopColor="#A1A1AA" />
              <stop offset="100%" stopColor="#52525B" />
            </linearGradient>
          </defs>

          {/* Subtle monochrome drafting grid background */}
          <rect x={0} y={0} width={960} height={432} fill="#09090B" />
          <g stroke="rgba(255,255,255,0.035)" strokeWidth={1}>
            {Array.from({ length: 24 }).map((_, i) => (
              <line key={`vg-${i}`} x1={i * 40} y1={0} x2={i * 40} y2={432} />
            ))}
            {Array.from({ length: 11 }).map((_, i) => (
              <line key={`hg-${i}`} x1={0} y1={i * 40} x2={960} y2={i * 40} />
            ))}
          </g>

          {/* Breadboard Base Plate */}
          <g>
            {/* Outer chassis bevel */}
            <rect
              x={124}
              y={52}
              width={812}
              height={338}
              rx={10}
              fill={`url(#bb-body-${stage})`}
              stroke="#52525B"
              strokeWidth={1.4}
            />
            {/* Top & bottom power rail colored lines */}
            <line x1={148} y1={64} x2={916} y2={64} stroke="#DC2626" strokeWidth={2.2} opacity={0.9} />
            <line x1={148} y1={102} x2={916} y2={102} stroke="#2563EB" strokeWidth={2.2} opacity={0.9} />
            <line x1={148} y1={338} x2={916} y2={338} stroke="#DC2626" strokeWidth={2.2} opacity={0.9} />
            <line x1={148} y1={376} x2={916} y2={376} stroke="#2563EB" strokeWidth={2.2} opacity={0.9} />

            {/* Rail +/- signs */}
            <text x={136} y={77} textAnchor="middle" className="font-mono text-[11px] font-bold" fill="#DC2626">+</text>
            <text x={136} y={95} textAnchor="middle" className="font-mono text-[12px] font-bold" fill="#2563EB">−</text>
            <text x={136} y={351} textAnchor="middle" className="font-mono text-[11px] font-bold" fill="#DC2626">+</text>
            <text x={136} y={369} textAnchor="middle" className="font-mono text-[12px] font-bold" fill="#2563EB">−</text>

            {/* Center DIP ravine */}
            <rect x={126} y={210} width={808} height={20} fill={`url(#bb-ravine-${stage})`} />
            <line x1={126} y1={210} x2={934} y2={210} stroke="#B8B3A6" strokeWidth={1} />
            <line x1={126} y1={230} x2={934} y2={230} stroke="#B8B3A6" strokeWidth={1} />

            {/* Row labels A-E / F-J */}
            {(['A', 'B', 'C', 'D', 'E'] as const).map((r, i) => (
              <g key={r}>
                <text x={136} y={ROW_TOP_Y[i] + 3} textAnchor="middle" className="font-mono text-[8.5px] font-bold" fill="#71717A">{r}</text>
                <text x={924} y={ROW_TOP_Y[i] + 3} textAnchor="middle" className="font-mono text-[8.5px] font-bold" fill="#71717A">{r}</text>
              </g>
            ))}
            {(['F', 'G', 'H', 'I', 'J'] as const).map((r, i) => (
              <g key={r}>
                <text x={136} y={ROW_BOT_Y[i] + 3} textAnchor="middle" className="font-mono text-[8.5px] font-bold" fill="#71717A">{r}</text>
                <text x={924} y={ROW_BOT_Y[i] + 3} textAnchor="middle" className="font-mono text-[8.5px] font-bold" fill="#71717A">{r}</text>
              </g>
            ))}

            {/* Column numbers 1..45 */}
            {[1, 5, 10, 15, 20, 25, 30, 35, 40, 45].map((c) => (
              <g key={`cn-${c}`}>
                <text x={colX(c)} y={115} textAnchor="middle" className="font-mono text-[8px] font-semibold" fill="#71717A">
                  {c}
                </text>
                <text x={colX(c)} y={331} textAnchor="middle" className="font-mono text-[8px] font-semibold" fill="#71717A">
                  {c}
                </text>
              </g>
            ))}

            {/* Main tie-strip holes */}
            {holes.mainHoles.map((h, idx) => (
              <rect
                key={`mh-${idx}`}
                x={h.x - 2.3}
                y={h.y - 2.3}
                width={4.6}
                height={4.6}
                rx={0.9}
                fill="#27272A"
              />
            ))}
            {/* Power rail holes */}
            {holes.railHoles.map((h, idx) => (
              <rect
                key={`rh-${idx}`}
                x={h.x - 2.2}
                y={h.y - 2.2}
                width={4.4}
                height={4.4}
                rx={0.8}
                fill="#27272A"
              />
            ))}
          </g>

          {/* ============================================================== */}
          {/* STAGE M1: 5T TEST LOOP -> 75T PVC L1 -> VC1 -> 1N60P -> RC     */}
          {/* ============================================================== */}
          {stage === 'm1' && (
            <g>
              {/* 5-Turn Test Loop (far left, inductively coupled) */}
              <g {...interactiveHandlers('m1-loop')}>
                {isHighlighted('m1-loop') && (
                  <rect
                    x={10}
                    y={104}
                    width={52}
                    height={146}
                    rx={8}
                    fill="var(--accent-glow, rgba(56,189,248,0.16))"
                    stroke="var(--accent-led, #FAFAFA)"
                    strokeWidth={1.5}
                  />
                )}
                <rect x={16} y={116} width={38} height={24} rx={4} fill="#121215" stroke="rgba(255,255,255,0.14)" />
                <text x={35} y={127} textAnchor="middle" className="font-mono text-[7.5px] font-bold" fill="#FAFAFA">
                  ESP32
                </text>
                <text x={35} y={136} textAnchor="middle" className="font-mono text-[6.5px]" fill="#A1A1AA">
                  RF SWEEP
                </text>
                {/* 5 coaxial loop turns */}
                {[0, 1, 2, 3, 4].map((t) => (
                  <ellipse
                    key={`tl-${t}`}
                    cx={35 + t * 1.4}
                    cy={192}
                    rx={12}
                    ry={34}
                    fill="none"
                    stroke="#D97706"
                    strokeWidth={1.8}
                  />
                ))}
                <line x1={27} y1={140} x2={27} y2={159} stroke="#D97706" strokeWidth={1.6} />
                <line x1={43} y1={140} x2={43} y2={159} stroke="#A1A1AA" strokeWidth={1.6} />
                <text x={35} y={244} textAnchor="middle" className="font-mono text-[8.5px] font-bold" fill="#FAFAFA">
                  5T LOOP
                </text>
              </g>

              {/* Inductive magnetic flux arrows */}
              <g stroke="var(--accent-led, #FAFAFA)" strokeWidth={1.3} fill="none" strokeDasharray="3 2" opacity={0.85}>
                <path d="M 55 178 Q 64 170 72 178" />
                <path d="M 55 192 Q 64 184 72 192" />
                <path d="M 55 206 Q 64 198 72 206" />
              </g>

              {/* 75-Turn PVC Tank Coil L1 */}
              <g {...interactiveHandlers('m1-l1')}>
                {isHighlighted('m1-l1') && (
                  <rect
                    x={68}
                    y={104}
                    width={52}
                    height={216}
                    rx={8}
                    fill="var(--accent-glow, rgba(56,189,248,0.16))"
                    stroke="var(--accent-led, #FAFAFA)"
                    strokeWidth={1.5}
                  />
                )}
                {/* PVC Pipe Former */}
                <rect x={76} y={118} width={36} height={170} rx={5} fill={`url(#pvc-grad-${stage})`} stroke="#3F3F46" strokeWidth={1.2} />
                {/* 75-turn dense copper winding band */}
                <rect x={74} y={142} width={40} height={116} rx={3} fill={`url(#copper-coil-${stage})`} stroke="#78350F" strokeWidth={1.2} />
                {Array.from({ length: 18 }).map((_, i) => (
                  <line
                    key={`cw-${i}`}
                    x1={75}
                    y1={146 + i * 6.3}
                    x2={113}
                    y2={148 + i * 6.3}
                    stroke="#78350F"
                    strokeWidth={0.9}
                    opacity={0.75}
                  />
                ))}
                {/* Leads from L1 into breadboard col 10 (hot -> TP1 bus) & col 10 (GND rail) */}
                <path
                  d={`M 114 148 L ${colX(10)} 148 L ${colX(10)} ${rowY('B')}`}
                  fill="none"
                  stroke="#D97706"
                  strokeWidth={2.4}
                  strokeLinejoin="round"
                />
                <circle cx={colX(10)} cy={rowY('B')} r={3} fill="#F59E0B" stroke="#18181B" strokeWidth={1} />
                <path
                  d={`M 114 252 L 136 252 L 136 ${RAIL_BOT_NEG_Y} L ${colX(10)} ${RAIL_BOT_NEG_Y}`}
                  fill="none"
                  stroke="#3B82F6"
                  strokeWidth={2.4}
                  strokeLinejoin="round"
                />
                <circle cx={colX(10)} cy={RAIL_BOT_NEG_Y} r={3} fill="#60A5FA" stroke="#18181B" strokeWidth={1} />
                <text x={94} y={306} textAnchor="middle" className="font-mono text-[9.5px] font-bold" fill="#FAFAFA">
                  L1 · 75T
                </text>
                <text x={94} y={317} textAnchor="middle" className="font-mono text-[7.5px]" fill="#A1A1AA">
                  Ø50 mm PVC
                </text>
              </g>

              {/* Horizontal Tank Bus Jumper: Col 10 (L1 hot) -> Col 14 (VC1) -> Col 19 (TP1) -> Col 20 (1N60P anode) */}
              <path
                d={`M ${colX(10)} ${rowY('C')} L ${colX(14)} ${rowY('C')}`}
                stroke="#F59E0B"
                strokeWidth={2.6}
                strokeLinecap="round"
              />
              <path
                d={`M ${colX(14)} ${rowY('D')} L ${colX(20)} ${rowY('D')}`}
                stroke="#F59E0B"
                strokeWidth={2.6}
                strokeLinecap="round"
              />
              {/* VC1 GND Jumper */}
              <path
                d={`M ${colX(17)} ${rowY('I')} L ${colX(17)} ${RAIL_BOT_NEG_Y}`}
                stroke="#2563EB"
                strokeWidth={2.4}
                strokeLinecap="round"
              />

              {/* VC1 Variable Capacitor (20–280 pF) */}
              <g {...interactiveHandlers('m1-vc1')}>
                {isHighlighted('m1-vc1') && (
                  <rect
                    x={colX(13) - 10}
                    y={rowY('E') - 14}
                    width={96}
                    height={92}
                    rx={8}
                    fill="rgba(56,189,248,0.16)"
                    stroke="var(--accent-led, #FAFAFA)"
                    strokeWidth={1.8}
                  />
                )}
                {/* Leads */}
                <line x1={colX(14)} y1={rowY('E')} x2={colX(14)} y2={212} stroke="#A1A1AA" strokeWidth={2.4} />
                <line x1={colX(17)} y1={rowY('G')} x2={colX(17)} y2={236} stroke="#A1A1AA" strokeWidth={2.4} />
                {/* Translucent acrylic body */}
                <rect
                  x={colX(14) - 8}
                  y={196}
                  width={70}
                  height={66}
                  rx={6}
                  fill="rgba(228, 228, 231, 0.72)"
                  stroke="#52525B"
                  strokeWidth={1.4}
                />
                {/* Internal metallic vane rotor/stator */}
                <circle cx={colX(15.6)} cy={229} r={22} fill="rgba(161,161,170,0.35)" stroke="#71717A" strokeWidth={1} />
                <path
                  d={`M ${colX(15.6)} 229 L ${colX(15.6)} 209 A 20 20 0 0 1 ${colX(15.6) + 20} 229 Z`}
                  fill="#A1A1AA"
                  stroke="#3F3F46"
                  strokeWidth={0.9}
                />
                {/* Brass screw */}
                <circle cx={colX(15.6)} cy={229} r={6.5} fill="#D4AF37" stroke="#78350F" strokeWidth={1.1} />
                <line x1={colX(15.6) - 4} y1={229} x2={colX(15.6) + 4} y2={229} stroke="#78350F" strokeWidth={1.2} />
                <text x={colX(15.6)} y={276} textAnchor="middle" className="font-mono text-[9.5px] font-bold" fill="#18181B">
                  VC1 · 20–280 pF
                </text>
              </g>

              {/* TP1 Probe Callout */}
              <g {...interactiveHandlers('m1-tp1')}>
                <ProbeTag
                  x={colX(19)}
                  y={rowY('A')}
                  label="TP1"
                  sub="×10 PROBE"
                  color="#EF4444"
                  direction="up"
                  highlighted={isHighlighted('m1-tp1')}
                />
              </g>

              {/* 1N60P Detector Diode (Col 20 -> Col 28, Row E) */}
              <g {...interactiveHandlers('m1-d1')}>
                <AxialDiode
                  x1={colX(20)}
                  y1={rowY('E')}
                  x2={colX(28)}
                  y2={rowY('E')}
                  variant="glass"
                  label="1N60P"
                  highlighted={isHighlighted('m1-d1')}
                />
              </g>

              {/* Detector Cathode Bus Jumper: Col 28 -> Col 30 -> Col 34 -> Col 37 */}
              <path
                d={`M ${colX(28)} ${rowY('D')} L ${colX(37)} ${rowY('D')}`}
                stroke="#22C55E"
                strokeWidth={2.5}
                strokeLinecap="round"
              />

              {/* R6: 15 kΩ (Brown-Green-Orange-Gold) Col 30 Row E -> Row J -> GND */}
              <g {...interactiveHandlers('m1-r6')}>
                <ResistorAxial
                  x1={colX(30)}
                  y1={rowY('E')}
                  x2={colX(30)}
                  y2={rowY('I')}
                  bands={['#92400E', '#16A34A', '#F97316', '#D4AF37']}
                  label="R6 15k"
                  labelOffset={{ x: -24, y: 4 }}
                  highlighted={isHighlighted('m1-r6')}
                />
                <line x1={colX(30)} y1={rowY('J')} x2={colX(30)} y2={RAIL_BOT_NEG_Y} stroke="#2563EB" strokeWidth={2.2} />
              </g>

              {/* C5: 3.3 nF Ceramic Disc Col 34 Row E -> Row I -> GND */}
              <g {...interactiveHandlers('m1-c5')}>
                <CeramicDiscCap
                  x1={colX(34)}
                  y1={rowY('E')}
                  x2={colX(34)}
                  y2={rowY('I')}
                  code="332"
                  label="C5 3.3nF"
                  highlighted={isHighlighted('m1-c5')}
                />
                <line x1={colX(34)} y1={rowY('J')} x2={colX(34)} y2={RAIL_BOT_NEG_Y} stroke="#2563EB" strokeWidth={2.2} />
              </g>

              {/* TP3 Probe Callout */}
              <g {...interactiveHandlers('m1-tp3')}>
                <ProbeTag
                  x={colX(37)}
                  y={rowY('A')}
                  label="TP3"
                  sub="DMM / ADC"
                  color="#22C55E"
                  direction="up"
                  highlighted={isHighlighted('m1-tp3')}
                />
              </g>

              {/* RC Time Constant Annotation on right open area */}
              <g>
                <rect
                  x={colX(39)}
                  y={rowY('F') - 4}
                  width={106}
                  height={56}
                  rx={7}
                  fill="#09090B"
                  stroke="rgba(255,255,255,0.14)"
                />
                <text x={colX(39) + 53} y={rowY('F') + 13} textAnchor="middle" className="font-mono text-[8.5px] font-bold" fill="#A1A1AA">
                  ENVELOPE RC
                </text>
                <text x={colX(39) + 53} y={rowY('F') + 28} textAnchor="middle" className="font-mono text-[10px] font-bold" fill="#FAFAFA">
                  15 kΩ ∥ 3.3 nF
                </text>
                <text x={colX(39) + 53} y={rowY('F') + 43} textAnchor="middle" className="font-mono text-[9px]" fill="var(--accent-led, #FAFAFA)">
                  τ = 49.5 µs
                </text>
              </g>
            </g>
          )}

          {/* ============================================================== */}
          {/* STAGE M2: LINEAR BOARD 1′ WITH >= 10 EMPTY ROWS CALLOUT        */}
          {/* ============================================================== */}
          {stage === 'm2' && (
            <g>
              {/* Anti-Oscillation Isolation Zone Highlight (Cols 14..28 between Q1 B=13 and Q2 C=29) */}
              <g {...interactiveHandlers('m2-spacing')}>
                <rect
                  x={colX(13) + 6}
                  y={108}
                  width={colX(29) - colX(13) - 12}
                  height={224}
                  rx={6}
                  fill={isHighlighted('m2-spacing') ? 'rgba(245, 158, 11, 0.16)' : 'rgba(245, 158, 11, 0.08)'}
                  stroke="#F59E0B"
                  strokeWidth={isHighlighted('m2-spacing') ? 1.8 : 1.1}
                  strokeDasharray="5 3"
                />
                {/* Top Precision Dimension Bracket spanning Q1 Base (Col 13) to Q2 Collector (Col 29) */}
                <line x1={colX(13)} y1={24} x2={colX(13)} y2={116} stroke="#F59E0B" strokeWidth={1.3} strokeDasharray="3 2" />
                <line x1={colX(29)} y1={24} x2={colX(29)} y2={116} stroke="#F59E0B" strokeWidth={1.3} strokeDasharray="3 2" />
                <line x1={colX(13) + 4} y1={32} x2={colX(29) - 4} y2={32} stroke="#F59E0B" strokeWidth={2} />
                {/* Left arrowhead */}
                <polygon points={`${colX(13) + 1},32 ${colX(13) + 9},28 ${colX(13) + 9},36`} fill="#F59E0B" />
                {/* Right arrowhead */}
                <polygon points={`${colX(29) - 1},32 ${colX(29) - 9},28 ${colX(29) - 9},36`} fill="#F59E0B" />
                {/* Dimension Label */}
                <rect
                  x={(colX(13) + colX(29)) / 2 - 118}
                  y={14}
                  width={236}
                  height={34}
                  rx={6}
                  fill="#09090B"
                  stroke="#F59E0B"
                  strokeWidth={1.4}
                />
                <text
                  x={(colX(13) + colX(29)) / 2}
                  y={28.5}
                  textAnchor="middle"
                  className="font-mono text-[10px] font-bold select-none"
                  fill="#FCD34D"
                >
                  ≥ 10 EMPTY ROWS (Q1 BASE ↔ Q2 COLL)
                </text>
                <text
                  x={(colX(13) + colX(29)) / 2}
                  y={41.5}
                  textAnchor="middle"
                  className="font-mono text-[8px] select-none"
                  fill="#D4D4D8"
                >
                  PREVENTS 1 MHz PARASITIC OSCILLATION
                </text>
              </g>

              {/* Left Input: 6-Turn Link Coil */}
              <g {...interactiveHandlers('m2-link')}>
                {isHighlighted('m2-link') && (
                  <rect
                    x={6}
                    y={192}
                    width={112}
                    height={100}
                    rx={8}
                    fill="var(--accent-glow, rgba(56,189,248,0.16))"
                    stroke="var(--accent-led, #FAFAFA)"
                    strokeWidth={1.5}
                  />
                )}
                <rect x={10} y={200} width={104} height={84} rx={7} fill="#121215" stroke="rgba(255,255,255,0.12)" />
                <text x={62} y={217} textAnchor="middle" className="font-mono text-[8.5px] font-bold" fill="#FAFAFA">
                  6T LINK (L2)
                </text>
                {/* 6 small coil loops */}
                <path
                  d="M 32 238 C 32 226, 42 226, 42 238 C 42 226, 52 226, 52 238 C 52 226, 62 226, 62 238 C 62 226, 72 226, 72 238 C 72 226, 82 226, 82 238 C 82 226, 92 226, 92 238"
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth={2.2}
                />
                <text x={62} y={257} textAnchor="middle" className="font-mono text-[6.8px]" fill="#A1A1AA">
                  OVER L1 GND END
                </text>
                <text x={62} y={271} textAnchor="middle" className="font-mono text-[6.8px] font-semibold" fill="#FBBF24">
                  ≥ 15 cm FROM TANK
                </text>
                {/* Twisted pair leads into Col 5 (RV1 top) & GND */}
                <path d={`M 92 238 L 128 238 L ${colX(5)} ${rowY('G')}`} fill="none" stroke="#F59E0B" strokeWidth={2.2} />
                <path d={`M 32 238 L 32 366 L ${colX(4)} ${RAIL_BOT_NEG_Y}`} fill="none" stroke="#3B82F6" strokeWidth={2} />
              </g>

              {/* Top Supply Rail Filter: BATT -> D1 1N5819 -> R1 220Ω -> C2 10µF ∥ C1 100nF */}
              <g {...interactiveHandlers('m2-rail')}>
                {/* Battery input callout on left */}
                <rect x={10} y={60} width={104} height={46} rx={6} fill="#121215" stroke="rgba(255,255,255,0.12)" />
                <text x={62} y={78} textAnchor="middle" className="font-mono text-[8.5px] font-bold" fill="#EF4444">
                  +BATT RAIL
                </text>
                <text x={62} y={93} textAnchor="middle" className="font-mono text-[6.8px]" fill="#A1A1AA">
                  4.5V (M2) / 9V PCB
                </text>
                <line x1={114} y1={74} x2={colX(2)} y2={RAIL_TOP_POS_Y} stroke="#EF4444" strokeWidth={2.2} />

                {/* D1 1N5819 Schottky */}
                <AxialDiode
                  x1={colX(2)}
                  y1={RAIL_TOP_POS_Y}
                  x2={colX(6)}
                  y2={RAIL_TOP_POS_Y}
                  variant="black"
                  label="D1 1N5819"
                  highlighted={isHighlighted('m2-rail')}
                />
                {/* R1 220 Ω (Red-Red-Brown-Gold) */}
                <ResistorAxial
                  x1={colX(6)}
                  y1={RAIL_TOP_POS_Y}
                  x2={colX(10)}
                  y2={RAIL_TOP_POS_Y}
                  bands={['#DC2626', '#DC2626', '#92400E', '#D4AF37']}
                  label="R1 220Ω"
                  labelOffset={{ x: 0, y: -11 }}
                  highlighted={isHighlighted('m2-rail')}
                />
                {/* C2 10 µF electrolytic */}
                <ElectrolyticCap
                  cx={colX(11.5)}
                  cy={RAIL_TOP_POS_Y + 9}
                  xPos={colX(11)}
                  yPos={RAIL_TOP_POS_Y}
                  xNeg={colX(11)}
                  yNeg={RAIL_TOP_NEG_Y}
                  label="C2 10µF"
                  radius={10}
                  highlighted={isHighlighted('m2-rail')}
                />
                {/* C1 100 nF ceramic */}
                <CeramicDiscCap
                  x1={colX(13.5)}
                  y1={RAIL_TOP_POS_Y}
                  x2={colX(13.5)}
                  y2={RAIL_TOP_NEG_Y}
                  code="104"
                  label="C1"
                  highlighted={isHighlighted('m2-rail')}
                />
                {/* V_R Decoupled Rail Bus Jumper across top */}
                <line x1={colX(14)} y1={RAIL_TOP_POS_Y} x2={colX(31)} y2={RAIL_TOP_POS_Y} stroke="#EF4444" strokeWidth={2.4} opacity={0.85} />
              </g>

              {/* RV1 1 kΩ Rotary RF Gain Potentiometer */}
              <g {...interactiveHandlers('m2-rv1')}>
                {isHighlighted('m2-rv1') && (
                  <circle cx={colX(6)} cy={rowY('H')} r={31} fill="rgba(255,255,255,0.08)" stroke="var(--accent-led, #FAFAFA)" strokeWidth={1.8} />
                )}
                {/* Pot leads to cols 5, 6, 7 */}
                <line x1={colX(5)} y1={rowY('H')} x2={colX(5)} y2={rowY('G')} stroke="#A1A1AA" strokeWidth={2.2} />
                <line x1={colX(6)} y1={rowY('H')} x2={colX(6)} y2={rowY('F')} stroke="#A1A1AA" strokeWidth={2.2} />
                <line x1={colX(7)} y1={rowY('H')} x2={colX(7)} y2={RAIL_BOT_NEG_Y} stroke="#2563EB" strokeWidth={2.2} />
                {/* Metallic Pot Body */}
                <circle cx={colX(6)} cy={rowY('H')} r={23} fill={`url(#pot-metal-${stage})`} stroke="#3F3F46" strokeWidth={1.5} />
                <circle cx={colX(6)} cy={rowY('H')} r={11} fill="#D4D4D8" stroke="#52525B" strokeWidth={1.2} />
                <line x1={colX(6)} y1={rowY('H')} x2={colX(6) + 7} y2={rowY('H') - 6} stroke="#18181B" strokeWidth={2.2} strokeLinecap="round" />
                <text x={colX(6)} y={rowY('J') + 14} textAnchor="middle" className="font-mono text-[9px] font-bold" fill="#18181B">
                  RV1 1kΩ
                </text>
              </g>

              {/* C3 10 nF coupling cap (RV1 wiper col 6 -> Q1 Base col 13) */}
              <g {...interactiveHandlers('m2-c3')}>
                <line x1={colX(6)} y1={rowY('F')} x2={colX(9)} y2={rowY('F')} stroke="#F97316" strokeWidth={2.4} />
                <CeramicDiscCap
                  x1={colX(9)}
                  y1={rowY('F')}
                  x2={colX(12)}
                  y2={rowY('F')}
                  code="103"
                  label="C3 10nF"
                  highlighted={isHighlighted('m2-c3')}
                />
                <line x1={colX(12)} y1={rowY('G')} x2={colX(13)} y2={rowY('G')} stroke="#F97316" strokeWidth={2.2} />
              </g>

              {/* Q1 Stage 1 (2N3904 at E=12, B=13, C=14) + R2 2kΩ + R3 100kΩ */}
              <g {...interactiveHandlers('m2-q1')}>
                {/* E=12 to bottom GND */}
                <line x1={colX(12)} y1={rowY('J')} x2={colX(12)} y2={RAIL_BOT_NEG_Y} stroke="#2563EB" strokeWidth={2.2} />
                <TransistorTO92
                  eCol={12}
                  bCol={13}
                  cCol={14}
                  yRow={rowY('F')}
                  label="Q1"
                  highlighted={isHighlighted('m2-q1')}
                />
                {/* R2 2 kΩ (Red-Black-Red-Gold) from V_R top rail to Q1 Collector col 14 */}
                <ResistorAxial
                  x1={colX(14)}
                  y1={RAIL_TOP_POS_Y}
                  x2={colX(14)}
                  y2={rowY('D')}
                  bands={['#DC2626', '#111827', '#DC2626', '#D4AF37']}
                  label="R2 2k"
                  labelOffset={{ x: -24, y: 2 }}
                  highlighted={isHighlighted('m2-q1')}
                />
                {/* Bridge Q1 C across ravine (Row E -> Row F col 14) */}
                <line x1={colX(14)} y1={rowY('E')} x2={colX(14)} y2={rowY('F')} stroke="#F97316" strokeWidth={2.2} />
                {/* R3 100 kΩ (Brown-Black-Yellow-Gold) Collector col 14 -> Base col 13 via upper rows */}
                <ResistorAxial
                  x1={colX(13)}
                  y1={rowY('E')}
                  x2={colX(13)}
                  y2={rowY('B')}
                  bands={['#92400E', '#111827', '#EAB308', '#D4AF37']}
                  label="R3 100k"
                  labelOffset={{ x: -30, y: 4 }}
                  highlighted={isHighlighted('m2-q1')}
                />
                <line x1={colX(13)} y1={rowY('A')} x2={colX(14)} y2={rowY('A')} stroke="#A1A1AA" strokeWidth={2} />
                <line x1={colX(13)} y1={rowY('E')} x2={colX(13)} y2={rowY('F')} stroke="#A1A1AA" strokeWidth={2} />
              </g>

              {/* C4 10 nF + flat horizontal ravine jumper spanning the >=10 empty rows isolation zone */}
              <g {...interactiveHandlers('m2-c4')}>
                <line x1={colX(14)} y1={rowY('H')} x2={colX(18)} y2={rowY('H')} stroke="#EAB308" strokeWidth={2.4} />
                <CeramicDiscCap
                  x1={colX(18)}
                  y1={rowY('H')}
                  x2={colX(22)}
                  y2={rowY('H')}
                  code="103"
                  label="C4 10nF"
                  highlighted={isHighlighted('m2-c4')}
                />
                {/* Flat low-profile interstage jumper across empty rows */}
                <line x1={colX(22)} y1={rowY('G')} x2={colX(28)} y2={rowY('G')} stroke="#EAB308" strokeWidth={2.6} strokeLinecap="round" />
                <circle cx={colX(22)} cy={rowY('G')} r={2.5} fill="#FEF08A" stroke="#18181B" strokeWidth={0.9} />
                <circle cx={colX(28)} cy={rowY('G')} r={2.5} fill="#FEF08A" stroke="#18181B" strokeWidth={0.9} />
              </g>

              {/* Q2 Stage 2 (2N3904 at E=27, B=28, C=29) + R4 2kΩ + R5 100kΩ */}
              <g {...interactiveHandlers('m2-q2')}>
                <line x1={colX(27)} y1={rowY('J')} x2={colX(27)} y2={RAIL_BOT_NEG_Y} stroke="#2563EB" strokeWidth={2.2} />
                <TransistorTO92
                  eCol={27}
                  bCol={28}
                  cCol={29}
                  yRow={rowY('F')}
                  label="Q2"
                  highlighted={isHighlighted('m2-q2')}
                />
                {/* R4 2 kΩ from V_R to Q2 Collector col 29 */}
                <ResistorAxial
                  x1={colX(29)}
                  y1={RAIL_TOP_POS_Y}
                  x2={colX(29)}
                  y2={rowY('D')}
                  bands={['#DC2626', '#111827', '#DC2626', '#D4AF37']}
                  label="R4 2k"
                  labelOffset={{ x: 24, y: 2 }}
                  highlighted={isHighlighted('m2-q2')}
                />
                <line x1={colX(29)} y1={rowY('E')} x2={colX(29)} y2={rowY('F')} stroke="#F97316" strokeWidth={2.2} />
                {/* R5 100 kΩ Collector col 29 -> Base col 28 */}
                <ResistorAxial
                  x1={colX(28)}
                  y1={rowY('E')}
                  x2={colX(28)}
                  y2={rowY('B')}
                  bands={['#92400E', '#111827', '#EAB308', '#D4AF37']}
                  label="R5 100k"
                  labelOffset={{ x: -30, y: 4 }}
                  highlighted={isHighlighted('m2-q2')}
                />
                <line x1={colX(28)} y1={rowY('A')} x2={colX(29)} y2={rowY('A')} stroke="#A1A1AA" strokeWidth={2} />
                <line x1={colX(28)} y1={rowY('E')} x2={colX(28)} y2={rowY('F')} stroke="#A1A1AA" strokeWidth={2} />
              </g>

              {/* TP2 Probe on Q2 Collector (Col 29 -> routed cleanly below breadboard) */}
              <g {...interactiveHandlers('m2-tp2')}>
                <ProbeTag
                  x={colX(29)}
                  y={rowY('H')}
                  label="TP2"
                  sub="Q2 COLL"
                  color="#F97316"
                  direction="down"
                  targetY={397}
                  highlighted={isHighlighted('m2-tp2')}
                />
              </g>

              {/* Biased Detector: D2 1N4148 + R6 15kΩ ∥ C5 3.3nF */}
              <g {...interactiveHandlers('m2-d2')}>
                <AxialDiode
                  x1={colX(29)}
                  y1={rowY('C')}
                  x2={colX(35)}
                  y2={rowY('C')}
                  variant="glass"
                  label="D2 1N4148"
                  highlighted={isHighlighted('m2-d2')}
                />
                <line x1={colX(35)} y1={rowY('D')} x2={colX(38)} y2={rowY('D')} stroke="#22C55E" strokeWidth={2.4} />
                {/* R6 15 kΩ */}
                <ResistorAxial
                  x1={colX(35)}
                  y1={rowY('E')}
                  x2={colX(35)}
                  y2={rowY('I')}
                  bands={['#92400E', '#16A34A', '#F97316', '#D4AF37']}
                  label="R6 15k"
                  labelOffset={{ x: -24, y: 4 }}
                  highlighted={isHighlighted('m2-d2')}
                />
                <line x1={colX(35)} y1={rowY('J')} x2={colX(35)} y2={RAIL_BOT_NEG_Y} stroke="#2563EB" strokeWidth={2.2} />
                {/* C5 3.3 nF */}
                <CeramicDiscCap
                  x1={colX(38)}
                  y1={rowY('E')}
                  x2={colX(38)}
                  y2={rowY('I')}
                  code="332"
                  label="C5"
                  highlighted={isHighlighted('m2-d2')}
                />
                <line x1={colX(38)} y1={rowY('J')} x2={colX(38)} y2={RAIL_BOT_NEG_Y} stroke="#2563EB" strokeWidth={2.2} />
              </g>

              {/* TP3 / LEVEL Probe */}
              <g {...interactiveHandlers('m2-level')}>
                <ProbeTag
                  x={colX(37)}
                  y={rowY('A')}
                  label="LEVEL"
                  sub="TP3 DC"
                  color="#F97316"
                  direction="up"
                  highlighted={isHighlighted('m2-level')}
                />
              </g>

              {/* C6 1 µF -> OUT */}
              <g {...interactiveHandlers('m2-out')}>
                <ElectrolyticCap
                  cx={colX(40.5)}
                  cy={rowY('E')}
                  xPos={colX(38)}
                  yPos={rowY('E')}
                  xNeg={colX(42)}
                  yNeg={rowY('E')}
                  label="C6 1µF"
                  sleeve="#18181B"
                  radius={11}
                  highlighted={isHighlighted('m2-out')}
                />
                <ProbeTag
                  x={colX(42)}
                  y={rowY('H')}
                  label="OUT"
                  sub="TO M3"
                  color="#22C55E"
                  direction="down"
                  highlighted={isHighlighted('m2-out')}
                />
              </g>
            </g>
          )}
        </svg>

        {/* Floating Zero-Layout-Shift HUD Tooltip Overlay */}
        <div
          aria-live="polite"
          className={`pointer-events-none absolute bottom-3 left-3 z-20 max-w-[360px] rounded-lg border border-white/[0.10] bg-[#09090B]/92 px-3 py-2 backdrop-blur-md transition-opacity duration-150 ${
            activeInfo ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {activeInfo && (
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] font-semibold text-[#FAFAFA]">
                  {activeInfo.designator}
                </span>
                <span className="text-xs font-medium text-[#FAFAFA]">
                  {activeInfo.name}
                </span>
              </div>
              <p className="font-mono text-[11px] tabular-nums text-[#A1A1AA]">
                {activeInfo.value}
              </p>
              <p className="text-xs leading-snug text-[#A1A1AA]">
                {activeInfo.role}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
