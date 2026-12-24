import React, { useMemo, useState } from 'react';

export interface DotBoardVisualProps {
  showTraces?: boolean;
  className?: string;
}

interface DotBoardPart {
  id: string;
  designator: string;
  name: string;
  value: string;
  zone: 'm2' | 'm3';
  gridRef: string;
  role: string;
  modified?: boolean;
  modBadge?: string;
  note?: string;
}

const DOTBOARD_PARTS: DotBoardPart[] = [
  {
    id: 'db-rf-rail',
    designator: 'D1 / R1 / C1 / C2',
    name: 'M2 RF Rail Filter & Reverse Diode',
    value: '1N5819 + 220 Ω + 10 µF ∥ 100 nF',
    zone: 'm2',
    gridRef: 'Cols 2–7 · Rows O–R',
    role: 'Protects Q1/Q2 from reversed battery connection and decouples RF supply V_R on the left side of the unified board.',
  },
  {
    id: 'db-rv1',
    designator: 'RV1',
    name: 'RF Gain Potentiometer',
    value: '1 kΩ linear (edge-mounted left)',
    zone: 'm2',
    gridRef: 'Left Edge · Rows E–J',
    role: 'Controls RF input attenuation from L2 coupling link before Q1.',
  },
  {
    id: 'db-q1q2',
    designator: 'Q1, Q2 + R2–R5',
    name: 'Soldered Board 1′ Dual RF Stages',
    value: '2× 2N3904 · 2× 2 kΩ · 2× 100 kΩ · 2× 10 nF',
    zone: 'm2',
    gridRef: 'Cols 7–15 · Rows G–N',
    role: 'Replaces breadboard spring clips with low-inductance point-to-point solder tracks while keeping straight-line Q1 → Q2 separation.',
    note: 'Moving from breadboard to soldered dot board eliminated stray clip capacitance and hum.',
  },
  {
    id: 'db-det',
    designator: 'D2 / R6 / C5 / C6',
    name: 'Biased Envelope Detector & OUT/LEVEL Headers',
    value: '1N4148 + 15 kΩ ∥ 3.3 nF + 1 µF',
    zone: 'm2',
    gridRef: 'Cols 14–18 · Rows D–I',
    role: 'Demodulates amplified RF into DC LEVEL (header tap) and AC audio OUT routed straight to RV2.',
  },
  {
    id: 'db-d3',
    designator: 'D3',
    name: 'Added Audio Rail Reverse-Polarity Diode',
    value: 'Series protection diode (M3 supply entry)',
    zone: 'm3',
    gridRef: 'Cols 20–23 · Row P',
    role: 'Protects LM386N-1 against accidental reverse battery polarity and isolates M3 rail transients from M2.',
    modified: true,
    modBadge: 'ADDED MOD',
    note: 'Not present in baseline LAB4; added by Team 23 on the unified dot board and carried forward to the final 9 V PCB.',
  },
  {
    id: 'db-c15',
    designator: 'C15 / C11',
    name: 'LM386 Pin 6 Local Decoupling Pair',
    value: '220 µF electrolytic ∥ 0.1 µF ceramic',
    zone: 'm3',
    gridRef: 'Cols 20–22 · Rows L–O',
    role: 'Local bulk charge reservoir absorbing 8 Ω speaker current peaks so single-battery sag cannot cause motorboating.',
    modified: true,
    modBadge: 'ADDED C15',
  },
  {
    id: 'db-u1',
    designator: 'U1',
    name: 'LM386N-1 Audio Power Amplifier (DIP-8 Socket)',
    value: 'LM386N-1 · Av = 200 (46 dB) · Rin = 50 kΩ',
    zone: 'm3',
    gridRef: 'Cols 22–26 · Rows K–O',
    role: 'Class-AB audio power IC seated in an 8-pin socket for thermal safety during soldering and easy serviceability.',
    note: 'Pin 5 rests at ~V+/2 DC; effective audio gain with R7 = 10 kΩ input filter is Av,eff ≈ 166.7 (44.4 dB).',
  },
  {
    id: 'db-c12',
    designator: 'C12 / C13',
    name: 'Gain-Boost (Pins 1–8) & Pin 7 Bypass Caps',
    value: '10 µF (Pins 1–8 → Gain 200) · 10 µF (Pin 7)',
    zone: 'm3',
    gridRef: 'Cols 21 & 27 · Rows J–M',
    role: 'C12 across pins 1–8 raises LM386 gain from 20 to 200; C13 at pin 7 suppresses supply ripple on the internal bias rail.',
  },
  {
    id: 'db-rv2',
    designator: 'RV2 + R7 / C7 / C8',
    name: 'Volume Pot & 7.2 kHz RF Input Low-Pass Filter',
    value: 'RV2 10 kΩ · R7 10 kΩ + C7 2.2 nF + C8 0.1 µF',
    zone: 'm3',
    gridRef: 'Cols 21–26 · Bottom Edge',
    role: 'Sets listening volume and strips residual ≥ 531 kHz RF leakage (fc ≈ 7.23 kHz) before LM386 pin 3.',
  },
  {
    id: 'db-choke',
    designator: 'L3 / R8 / C9',
    name: '100 µH Output RF Choke & Zobel Network',
    value: '100 µH drum choke ∥ 47 Ω + 47 nF',
    zone: 'm3',
    gridRef: 'Cols 27–31 · Rows K–N',
    role: 'Blocks RF currents from traveling down speaker leads and radiating back into L1, eliminating tuning whistles.',
    note: 'Critical stability network when running M2 and M3 together on one compact soldered board.',
  },
  {
    id: 'db-c10',
    designator: 'C10 → SPK',
    name: 'Output Coupling Capacitor & 8 Ω Speaker',
    value: '220 µF electrolytic → 2-pin SPK → 8 Ω LS1',
    zone: 'm3',
    gridRef: 'Cols 29–32 · Rows F–J',
    role: 'Blocks V+/2 DC offset from LM386 pin 5 and couples pure AC audio power into the 8 Ω moving-coil speaker.',
  },
];

// Perfboard grid geometry (33 columns × 19 rows)
const PB_X0 = 112;
const PB_Y0 = 52;
const PITCH = 21.5;
const COLS = 33;
const ROWS = 17;
const px = (col: number) => PB_X0 + (col - 1) * PITCH;
const py = (row: number) => PB_Y0 + (row - 1) * PITCH; // row 1 = top (R), row 17 = bottom (A)

export function DotBoardVisual({ showTraces = true, className = '' }: DotBoardVisualProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const activeId = hoveredId ?? selectedId;
  const activePart = activeId ? DOTBOARD_PARTS.find((p) => p.id === activeId) ?? null : null;

  // Precompute pad matrix
  const pads = useMemo(() => {
    const arr: Array<{ x: number; y: number }> = [];
    for (let r = 1; r <= ROWS; r++) {
      for (let c = 1; c <= COLS; c++) {
        // Leave mounting hole corners clear
        const isCorner = (r <= 1 || r >= ROWS) && (c <= 1 || c >= COLS);
        if (!isCorner) {
          arr.push({ x: px(c), y: py(r) });
        }
      }
    }
    return arr;
  }, []);

  const bindPart = (id: string) => ({
    'data-part-id': id,
    role: 'button' as const,
    tabIndex: 0,
    style: { cursor: 'pointer', outline: 'none' },
    'aria-label': DOTBOARD_PARTS.find((p) => p.id === id)?.name ?? id,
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

  const hi = (id: string) => activeId === id;

  return (
    <div className={`flex h-full w-full flex-col overflow-hidden bg-[#09090B] ${className}`}>
      {/* SVG Perfboard Viewport */}
      <div className="relative flex h-full w-full flex-1 items-center justify-center overflow-hidden bg-[#09090B] p-3 sm:p-5">
        <svg
          viewBox="0 0 960 456"
          preserveAspectRatio="xMidYMid meet"
          onMouseOver={handleSvgMouseOver}
          onMouseLeave={handleSvgMouseLeave}
          onClick={handleSvgClick}
          onKeyDown={handleSvgKeyDown}
          className="block h-full w-full max-h-full max-w-full"
          role="img"
          aria-label="Interactive 2D soldered perfboard diagram for Milestone 3 combining M2 RF front-end and M3 LM386 audio power amplifier"
        >
          <defs>
            <linearGradient id="fr4-green" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#14633F" />
              <stop offset="55%" stopColor="#0F5234" />
              <stop offset="100%" stopColor="#0B3F28" />
            </linearGradient>
            <linearGradient id="pot-shaft-m3" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E4E4E7" />
              <stop offset="50%" stopColor="#A1A1AA" />
              <stop offset="100%" stopColor="#52525B" />
            </linearGradient>
            <linearGradient id="pot-can-m3" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#D6C494" />
              <stop offset="50%" stopColor="#A69467" />
              <stop offset="100%" stopColor="#6E6040" />
            </linearGradient>
          </defs>

          <rect x={0} y={0} width={960} height={456} fill="#09090B" />

          {/* Green Fiberglass Perfboard Substrate */}
          <rect
            x={86}
            y={28}
            width={742}
            height={390}
            rx={8}
            fill="url(#fr4-green)"
            stroke="#228656"
            strokeWidth={1.6}
          />
          {/* Silkscreen inner border & dashed alignment grid */}
          <rect
            x={98}
            y={40}
            width={718}
            height={366}
            rx={3}
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth={0.9}
          />
          <line x1={px(18) + 10} y1={40} x2={px(18) + 10} y2={406} stroke="rgba(255,255,255,0.28)" strokeWidth={1.2} strokeDasharray="4 4" />

          {/* Zone headers in silkscreen */}
          <rect x={112} y={32} width={166} height={15} rx={3} fill="#0B3F28" />
          <text x={195} y={42.5} textAnchor="middle" className="font-mono text-[8.5px] font-bold tracking-wider" fill="#D1FAE5">
            M2 · RF FRONT-END (BOARD 1′)
          </text>
          <rect x={524} y={32} width={186} height={15} rx={3} fill="#0B3F28" />
          <text x={617} y={42.5} textAnchor="middle" className="font-mono text-[8.5px] font-bold tracking-wider" fill="#FEF08A">
            M3 · LM386N-1 AUDIO STAGE
          </text>

          {/* 4 Corner Mounting Holes */}
          {[
            { cx: 104, cy: 48 },
            { cx: 810, cy: 48 },
            { cx: 104, cy: 398 },
            { cx: 810, cy: 398 },
          ].map((mh, i) => (
            <g key={`mh-${i}`}>
              <circle cx={mh.cx} cy={mh.cy} r={8} fill="#B89052" stroke="#6B5129" strokeWidth={1} />
              <circle cx={mh.cx} cy={mh.cy} r={4.8} fill="#09090B" />
            </g>
          ))}

          {/* Perforated Copper/Tin Pad Matrix */}
          <g>
            {pads.map((p, idx) => (
              <g key={`pad-${idx}`}>
                <circle cx={p.x} cy={p.y} r={4.2} fill="#B7925B" opacity={0.55} />
                <circle cx={p.x} cy={p.y} r={2.1} fill="#081C13" />
              </g>
            ))}
          </g>

          {/* Coordinate markings on bottom silkscreen */}
          {[1, 5, 10, 15, 18, 20, 25, 30, 33].map((c) => (
            <text
              key={`c-${c}`}
              x={px(c)}
              y={413}
              textAnchor="middle"
              className="font-mono text-[7.5px] font-semibold"
              fill="rgba(255,255,255,0.6)"
            >
              {c}
            </text>
          ))}

          {/* Optional Under-Board Tinned Solder Tracks Overlay */}
          {showTraces && (
            <g strokeLinecap="round" strokeLinejoin="round" opacity={0.7}>
              {/* Top V+ bus (M2 + M3 separated via D1 & D3) */}
              <path
                d={`M ${px(3)} ${py(2)} L ${px(16)} ${py(2)}`}
                fill="none"
                stroke="#EF4444"
                strokeWidth={3.2}
                strokeDasharray="6 3"
              />
              <path
                d={`M ${px(20)} ${py(2)} L ${px(28)} ${py(2)} L ${px(28)} ${py(6)} L ${px(25)} ${py(6)}`}
                fill="none"
                stroke="#F59E0B"
                strokeWidth={3.2}
                strokeDasharray="6 3"
              />
              {/* Bottom continuous star GND solder bus */}
              <path
                d={`M ${px(3)} ${py(15)} L ${px(31)} ${py(15)}`}
                fill="none"
                stroke="#A1A1AA"
                strokeWidth={3.2}
                opacity={0.75}
              />
              {/* RF Signal Trace: RV1 -> Q1 -> Q2 -> D2 -> C6 -> RV2 */}
              <path
                d={`M ${px(4)} ${py(10)} L ${px(8)} ${py(10)} L ${px(11)} ${py(10)} L ${px(14)} ${py(10)} L ${px(16)} ${py(11)} L ${px(17)} ${py(14)} L ${px(23)} ${py(14)}`}
                fill="none"
                stroke="#D4D4D8"
                strokeWidth={2.6}
              />
              {/* Audio Signal Trace: RV2 -> R7 -> LM386 Pin 3 -> Pin 5 -> L3 -> C10 -> SPK */}
              <path
                d={`M ${px(24)} ${py(14)} L ${px(24)} ${py(9)} L ${px(25)} ${py(8)} M ${px(26)} ${py(7)} L ${px(29)} ${py(7)} L ${px(31)} ${py(9)} L ${px(31)} ${py(13)}`}
                fill="none"
                stroke="#FDE047"
                strokeWidth={2.8}
              />
            </g>
          )}

          {/* ============================================================== */}
          {/* LEFT ZONE: M2 RF FRONT-END (SOLDERED)                          */}
          {/* ============================================================== */}

          {/* D1 + R1 + C2 + C1 Top-Left Rail Filter */}
          <g {...bindPart('db-rf-rail')}>
            {hi('db-rf-rail') && (
              <rect
                x={px(2) - 12}
                y={py(1.5) - 10}
                width={142}
                height={84}
                rx={8}
                fill="rgba(234,179,8,0.14)"
                stroke="var(--accent-led, #EAB308)"
                strokeWidth={1.8}
              />
            )}
            {/* D1 1N5819 vertical */}
            <line x1={px(3)} y1={py(2)} x2={px(3)} y2={py(5)} stroke="#D4D4D8" strokeWidth={2.2} />
            <rect x={px(3) - 6} y={py(2.6)} width={12} height={28} rx={3} fill="#18181B" stroke="#71717A" strokeWidth={1} />
            <rect x={px(3) - 5.5} y={py(2.8)} width={11} height={4} fill="#D4D4D8" />
            <text x={px(3)} y={py(6) - 2} textAnchor="middle" className="font-mono text-[8px] font-bold" fill="#FAFAFA">D1</text>

            {/* R1 220 Ω */}
            <line x1={px(4.2)} y1={py(2)} x2={px(4.2)} y2={py(5)} stroke="#D4D4D8" strokeWidth={2} />
            <rect x={px(4.2) - 4.5} y={py(2.7)} width={9} height={24} rx={3.5} fill="#DEC29B" stroke="#78350F" strokeWidth={0.9} />
            <rect x={px(4.2) - 4} y={py(3)} width={8} height={2.5} fill="#DC2626" />
            <rect x={px(4.2) - 4} y={py(3.3)} width={8} height={2.5} fill="#DC2626" />
            <rect x={px(4.2) - 4} y={py(3.6)} width={8} height={2.5} fill="#92400E" />

            {/* C2 10 µF blue electrolytic */}
            <circle cx={px(5.8)} cy={py(3.1)} r={16} fill="#1D4ED8" stroke="#18181B" strokeWidth={1.4} />
            <circle cx={px(5.8)} cy={py(3.1)} r={10.5} fill="#D4D4D8" stroke="#52525B" strokeWidth={0.9} />
            <line x1={px(5.8) - 7} y1={py(3.1)} x2={px(5.8) + 7} y2={py(3.1)} stroke="#71717A" strokeWidth={1} />
            <line x1={px(5.8)} y1={py(3.1) - 7} x2={px(5.8)} y2={py(3.1) + 7} stroke="#71717A" strokeWidth={1} />
            <text x={px(5.8)} y={py(4.7)} textAnchor="middle" className="font-mono text-[8px] font-bold" fill="#FAFAFA">C2 10µF</text>

            {/* C1 100 nF ceramic */}
            <ellipse cx={px(7.6)} cy={py(3.3)} rx={5.5} ry={11} fill="#C97036" stroke="#7C2D12" strokeWidth={1.1} />
            <text x={px(7.6)} y={py(4.7)} textAnchor="middle" className="font-mono text-[8px] font-bold" fill="#FAFAFA">C1</text>
          </g>

          {/* RV1 1 kΩ Left Edge-Mounted Rotary Potentiometer */}
          <g {...bindPart('db-rv1')}>
            {hi('db-rv1') && (
              <rect
                x={12}
                y={py(8.5)}
                width={142}
                height={96}
                rx={10}
                fill="rgba(234,179,8,0.16)"
                stroke="var(--accent-led, #EAB308)"
                strokeWidth={1.8}
              />
            )}
            {/* Shaft protruding off left edge (matches m3-dotboard-unified.webp!) */}
            <rect x={20} y={py(10.1)} width={44} height={18} rx={3} fill="url(#pot-shaft-m3)" stroke="#3F3F46" strokeWidth={1.1} />
            {[0, 1, 2, 3, 4].map((k) => (
              <line key={`rv1k-${k}`} x1={22} y1={py(10.1) + 3 + k * 3} x2={48} y2={py(10.1) + 3 + k * 3} stroke="#52525B" strokeWidth={0.9} />
            ))}
            {/* Threaded bushing */}
            <rect x={64} y={py(9.75)} width={16} height={32} rx={2} fill="#A1A1AA" stroke="#3F3F46" strokeWidth={1.1} />
            {/* Metallic can */}
            <circle cx={112} cy={py(10.5)} r={32} fill="url(#pot-can-m3)" stroke="#3F3F46" strokeWidth={1.5} />
            <circle cx={112} cy={py(10.5)} r={18} fill="rgba(24,24,27,0.18)" />
            <text x={112} y={py(10.35)} textAnchor="middle" className="font-mono text-[9.5px] font-bold" fill="#18181B">RV1</text>
            <text x={112} y={py(10.9)} textAnchor="middle" className="font-mono text-[8px] font-bold" fill="#27272A">1 kΩ RF</text>
          </g>

          {/* Q1 & Q2 Soldered RF Stages (R2, R3, R4, R5, C3, C4) */}
          <g {...bindPart('db-q1q2')}>
            {hi('db-q1q2') && (
              <rect
                x={px(8) - 10}
                y={py(2.4)}
                width={186}
                height={208}
                rx={8}
                fill="rgba(234,179,8,0.14)"
                stroke="var(--accent-led, #EAB308)"
                strokeWidth={1.8}
              />
            )}
            {/* R2 2k & R4 2k vertical collector loads */}
            {[11, 15].map((c, idx) => (
              <g key={`rc-${c}`}>
                <line x1={px(c)} y1={py(2.8)} x2={px(c)} y2={py(6.2)} stroke="#D4D4D8" strokeWidth={2} />
                <rect x={px(c) - 5} y={py(3.5)} width={10} height={28} rx={3.5} fill="#DEC29B" stroke="#78350F" strokeWidth={1} />
                <rect x={px(c) - 4.5} y={py(3.85)} width={9} height={3} fill="#DC2626" />
                <rect x={px(c) - 4.5} y={py(4.15)} width={9} height={3} fill="#18181B" />
                <rect x={px(c) - 4.5} y={py(4.45)} width={9} height={3} fill="#DC2626" />
                <text x={px(c)} y={py(6.7)} textAnchor="middle" className="font-mono text-[8px] font-bold" fill="#FAFAFA">
                  {idx === 0 ? 'R2 2k' : 'R4 2k'}
                </text>
              </g>
            ))}

            {/* R3 100k & R5 100k */}
            {[9, 13.5].map((c, idx) => (
              <g key={`rf-${c}`}>
                <line x1={px(c)} y1={py(6)} x2={px(c)} y2={py(9)} stroke="#D4D4D8" strokeWidth={2} />
                <rect x={px(c) - 4.5} y={py(6.6)} width={9} height={25} rx={3.5} fill="#DEC29B" stroke="#78350F" strokeWidth={1} />
                <rect x={px(c) - 4} y={py(6.9)} width={8} height={2.5} fill="#92400E" />
                <rect x={px(c) - 4} y={py(7.2)} width={8} height={2.5} fill="#18181B" />
                <rect x={px(c) - 4} y={py(7.5)} width={8} height={2.5} fill="#EAB308" />
                <text x={px(c)} y={py(5.6)} textAnchor="middle" className="font-mono text-[7.5px] font-bold" fill="#FAFAFA">
                  {idx === 0 ? 'R3 100k' : 'R5 100k'}
                </text>
              </g>
            ))}

            {/* C3 & C4 10nF ceramic discs */}
            <ellipse cx={px(8.4)} cy={py(11.3)} rx={5.5} ry={10} fill="#C97036" stroke="#7C2D12" strokeWidth={1.1} />
            <ellipse cx={px(12)} cy={py(8.4)} rx={9} ry={5.5} fill="#C97036" stroke="#7C2D12" strokeWidth={1.1} />

            {/* Q1 & Q2 TO-92 packages */}
            {[
              { x: px(10), y: py(10.1), lbl: 'Q1' },
              { x: px(13.8), y: py(10.5), lbl: 'Q2' },
            ].map((q) => (
              <g key={q.lbl}>
                <path
                  d={`M ${q.x - 13} ${q.y + 5} L ${q.x + 13} ${q.y + 5} L ${q.x + 13} ${q.y - 3} A 13 10 0 0 0 ${q.x - 13} ${q.y - 3} Z`}
                  fill="#18181B"
                  stroke="#71717A"
                  strokeWidth={1.2}
                />
                <text x={q.x} y={q.y + 2} textAnchor="middle" className="font-mono text-[8px] font-bold" fill="#FAFAFA">
                  {q.lbl}
                </text>
              </g>
            ))}
            <text x={px(11.9)} y={py(11.9)} textAnchor="middle" className="font-mono text-[7.5px]" fill="#A7F3D0">
              2× 2N3904 LINEAR RF
            </text>
          </g>

          {/* D2 Biased Detector + R6 15k + C5 3.3nF + C6 1µF + Headers */}
          <g {...bindPart('db-det')}>
            {hi('db-det') && (
              <rect
                x={px(11.8)}
                y={py(12.2)}
                width={136}
                height={88}
                rx={8}
                fill="rgba(234,179,8,0.14)"
                stroke="var(--accent-led, #EAB308)"
                strokeWidth={1.8}
              />
            )}
            {/* D2 1N4148 glass diode */}
            <line x1={px(15.6)} y1={py(10.5)} x2={px(15.6)} y2={py(13.5)} stroke="#D4D4D8" strokeWidth={2} />
            <rect x={px(15.6) - 4.5} y={py(11.2)} width={9} height={22} rx={2.5} fill="#EA580C" stroke="#7C2D12" strokeWidth={1} />
            <rect x={px(15.6) - 4} y={py(12)} width={8} height={3} fill="#18181B" />
            <text x={px(16.9)} y={py(12.2)} className="font-mono text-[8px] font-bold" fill="#FAFAFA">D2</text>

            {/* R6 15k horizontal */}
            <rect x={px(12.2)} y={py(13.4) - 4.5} width={28} height={9} rx={3.5} fill="#DEC29B" stroke="#78350F" strokeWidth={0.9} />
            <rect x={px(12.6)} y={py(13.4) - 4} width={2.8} height={8} fill="#92400E" />
            <rect x={px(12.85)} y={py(13.4) - 4} width={2.8} height={8} fill="#16A34A" />
            <rect x={px(13.1)} y={py(13.4) - 4} width={2.8} height={8} fill="#F97316" />

            {/* C5 3.3nF */}
            <ellipse cx={px(13.5)} cy={py(12.4)} rx={8} ry={4.5} fill="#C97036" stroke="#7C2D12" strokeWidth={1} />

            {/* C6 1µF black electrolytic */}
            <circle cx={px(14.5)} cy={py(14.6)} r={11} fill="#18181B" stroke="#71717A" strokeWidth={1.2} />
            <circle cx={px(14.5)} cy={py(14.6)} r={7} fill="#D4D4D8" />
            <text x={px(14.5)} y={py(15.8)} textAnchor="middle" className="font-mono text-[7.5px] font-bold" fill="#FAFAFA">C6 1µF</text>

            {/* Blue LEVEL / OUT header */}
            <rect x={px(15.8)} y={py(14.6)} width={26} height={14} rx={2} fill="#2563EB" stroke="#93C5FD" strokeWidth={1} />
            <circle cx={px(16.2)} cy={py(14.9)} r={2.2} fill="#FDE047" />
            <circle cx={px(16.7)} cy={py(14.9)} r={2.2} fill="#FDE047" />
            <text x={px(16.4)} y={py(15.9)} textAnchor="middle" className="font-mono text-[7px] font-bold" fill="#BFDBFE">OUT/LVL</text>
          </g>

          {/* ============================================================== */}
          {/* RIGHT ZONE: M3 LM386N-1 AUDIO POWER AMPLIFIER                  */}
          {/* ============================================================== */}

          {/* Added D3 Reverse-Polarity Protection Diode */}
          <g {...bindPart('db-d3')}>
            {hi('db-d3') && (
              <rect
                x={px(19.5)}
                y={py(1.8)}
                width={106}
                height={52}
                rx={8}
                fill="rgba(245,158,11,0.18)"
                stroke="#F59E0B"
                strokeWidth={1.8}
              />
            )}
            <line x1={px(20)} y1={py(3.1)} x2={px(24)} y2={py(3.1)} stroke="#D4D4D8" strokeWidth={2.4} />
            <rect x={px(21)} y={py(3.1) - 6.5} width={36} height={13} rx={3.5} fill="#18181B" stroke="#A1A1AA" strokeWidth={1.1} />
            <rect x={px(22.3)} y={py(3.1) - 6} width={4.5} height={12} fill="#D4D4D8" />
            {/* Amber ADDED MOD tag */}
            <rect x={px(20.1)} y={py(1.6)} width={84} height={16} rx={4} fill="#09090B" stroke="#F59E0B" strokeWidth={1.2} />
            <text x={px(20.1) + 42} y={py(1.6) + 11} textAnchor="middle" className="font-mono text-[8px] font-bold" fill="#FCD34D">
              ADDED · D3 PROT
            </text>
          </g>

          {/* C15 (220 µF) + C11 (0.1 µF) Pin 6 Decoupling */}
          <g {...bindPart('db-c15')}>
            {hi('db-c15') && (
              <rect
                x={px(18.5)}
                y={py(3.5)}
                width={158}
                height={76}
                rx={8}
                fill="rgba(34,197,94,0.16)"
                stroke="#22C55E"
                strokeWidth={1.8}
              />
            )}
            {/* Red supply jumper header */}
            <rect x={px(19)} y={py(5.3)} width={12} height={24} rx={2} fill="#DC2626" stroke="#FCA5A5" strokeWidth={0.9} />
            {/* C11 0.1µF ceramic */}
            <ellipse cx={px(22.2)} cy={py(4.1)} rx={10} ry={5} fill="#C97036" stroke="#7C2D12" strokeWidth={1} />
            {/* C15 220 µF Pin 6 local decoupling reservoir */}
            <circle cx={px(25.2)} cy={py(3.2)} r={14} fill="#18181B" stroke="#22C55E" strokeWidth={1.4} />
            <circle cx={px(25.2)} cy={py(3.2)} r={9} fill="#D4D4D8" stroke="#52525B" strokeWidth={0.8} />
            <line x1={px(25.2) - 5.5} y1={py(3.2)} x2={px(25.2) + 5.5} y2={py(3.2)} stroke="#71717A" strokeWidth={1} />
            <line x1={px(25.2)} y1={py(3.2) - 5.5} x2={px(25.2)} y2={py(3.2) + 5.5} stroke="#71717A" strokeWidth={1} />
            <text x={px(25.2)} y={py(1.9)} textAnchor="middle" className="font-mono text-[7.5px] font-bold" fill="#86EFAC">C15 220µF</text>
            <text x={px(20.6)} y={py(4.8)} textAnchor="middle" className="font-mono text-[7.5px] font-bold" fill="#FAFAFA">C11</text>
          </g>

          {/* U1 LM386N-1 in DIP-8 Socket */}
          <g {...bindPart('db-u1')}>
            {hi('db-u1') && (
              <rect
                x={px(21.4)}
                y={py(4.6)}
                width={102}
                height={92}
                rx={8}
                fill="rgba(234,179,8,0.16)"
                stroke="var(--accent-led, #EAB308)"
                strokeWidth={1.8}
              />
            )}
            {/* DIP-8 Socket frame */}
            <rect x={px(22)} y={py(5.2)} width={76} height={68} rx={4} fill="#27272A" stroke="#71717A" strokeWidth={1.4} />
            {/* 8 metallic socket pins (4 top, 4 bottom) */}
            {[0, 1, 2, 3].map((p) => (
              <g key={`pin-${p}`}>
                <rect x={px(22) + 8 + p * 18} y={py(5.2) - 4} width={6} height={6} rx={1} fill="#D4D4D8" />
                <rect x={px(22) + 8 + p * 18} y={py(5.2) + 66} width={6} height={6} rx={1} fill="#D4D4D8" />
              </g>
            ))}
            {/* Matte black epoxy IC body */}
            <rect x={px(22) + 6} y={py(5.2) + 7} width={64} height={54} rx={3} fill="#121215" stroke="#3F3F46" strokeWidth={1} />
            {/* Pin-1 semicircular notch on left */}
            <path
              d={`M ${px(22) + 6} ${py(5.2) + 27} A 7 7 0 0 1 ${px(22) + 6} ${py(5.2) + 41}`}
              fill="#27272A"
              stroke="#52525B"
              strokeWidth={1}
            />
            <circle cx={px(22) + 15} cy={py(5.2) + 52} r={2.2} fill="#71717A" />
            {/* Laser-etched IC markings */}
            <text x={px(22) + 39} y={py(5.2) + 31} textAnchor="middle" className="font-mono text-[9.5px] font-bold" fill="#FAFAFA">
              LM386
            </text>
            <text x={px(22) + 39} y={py(5.2) + 43} textAnchor="middle" className="font-mono text-[8px]" fill="#A1A1AA">
              N-1 · Av=200
            </text>
            {/* Pin numbers */}
            <text x={px(22) + 11} y={py(5.2) + 79} textAnchor="middle" className="font-mono text-[7px]" fill="#D4D4D8">1</text>
            <text x={px(22) + 29} y={py(5.2) + 79} textAnchor="middle" className="font-mono text-[7px]" fill="#D4D4D8">2</text>
            <text x={px(22) + 47} y={py(5.2) + 79} textAnchor="middle" className="font-mono text-[7px]" fill="#D4D4D8">3</text>
            <text x={px(22) + 65} y={py(5.2) + 79} textAnchor="middle" className="font-mono text-[7px]" fill="#D4D4D8">4</text>
            <text x={px(22) + 11} y={py(5.2) - 7} textAnchor="middle" className="font-mono text-[7px]" fill="#D4D4D8">8</text>
            <text x={px(22) + 29} y={py(5.2) - 7} textAnchor="middle" className="font-mono text-[7px]" fill="#D4D4D8">7</text>
            <text x={px(22) + 47} y={py(5.2) - 7} textAnchor="middle" className="font-mono text-[7px]" fill="#D4D4D8">6</text>
            <text x={px(22) + 65} y={py(5.2) - 7} textAnchor="middle" className="font-mono text-[7px]" fill="#D4D4D8">5</text>
          </g>

          {/* C12 (10µF Pins 1–8 Gain=200) & C13 (10µF Pin 7 Bypass) */}
          <g {...bindPart('db-c12')}>
            {hi('db-c12') && (
              <>
                <circle cx={px(20.6)} cy={py(7.6)} r={20} fill="rgba(234,179,8,0.16)" stroke="var(--accent-led, #EAB308)" strokeWidth={1.8} />
                <circle cx={px(27.2)} cy={py(7.1)} r={20} fill="rgba(234,179,8,0.16)" stroke="var(--accent-led, #EAB308)" strokeWidth={1.8} />
              </>
            )}
            {/* C12 blue electrolytic */}
            <circle cx={px(20.6)} cy={py(7.6)} r={15} fill="#2563EB" stroke="#18181B" strokeWidth={1.3} />
            <circle cx={px(20.6)} cy={py(7.6)} r={10} fill="#D4D4D8" />
            <text x={px(20.6)} y={py(9.1)} textAnchor="middle" className="font-mono text-[8px] font-bold" fill="#FAFAFA">C12 10µF</text>
            <text x={px(20.6)} y={py(9.6)} textAnchor="middle" className="font-mono text-[7px]" fill="#FDE047">GAIN 200</text>

            {/* C13 blue electrolytic */}
            <circle cx={px(27.2)} cy={py(7.1)} r={15} fill="#2563EB" stroke="#18181B" strokeWidth={1.3} />
            <circle cx={px(27.2)} cy={py(7.1)} r={10} fill="#D4D4D8" />
            <text x={px(27.2)} y={py(8.6)} textAnchor="middle" className="font-mono text-[8px] font-bold" fill="#FAFAFA">C13 10µF</text>
          </g>

          {/* L3 (100 µH Drum RF Choke) + R8 (47 Ω) + C9 (47 nF Zobel) */}
          <g {...bindPart('db-choke')}>
            {hi('db-choke') && (
              <rect
                x={px(24.2)}
                y={py(5.2)}
                width={158}
                height={118}
                rx={8}
                fill="rgba(245,158,11,0.14)"
                stroke="#F59E0B"
                strokeWidth={1.8}
              />
            )}
            {/* L3 100 µH drum-core choke (matches m3-dotboard-unified.webp top-right drum!) */}
            <circle cx={px(30.3)} cy={py(6.5)} r={16} fill="#27272A" stroke="#A1A1AA" strokeWidth={1.4} />
            <circle cx={px(30.3)} cy={py(6.5)} r={11.5} fill="#3F3F46" stroke="#71717A" strokeWidth={0.9} />
            <text x={px(30.3)} y={py(6.65)} textAnchor="middle" className="font-mono text-[7.5px] font-bold" fill="#FAFAFA">101</text>
            <text x={px(30.3)} y={py(8.1)} textAnchor="middle" className="font-mono text-[8px] font-bold" fill="#FCD34D">L3 100µH</text>

            {/* C9 47 nF Zobel ceramic + R8 47 Ω */}
            <ellipse cx={px(25.7)} cy={py(9.5)} rx={11} ry={5.5} fill="#C97036" stroke="#7C2D12" strokeWidth={1.1} />
            <text x={px(25.7)} y={py(10.5)} textAnchor="middle" className="font-mono text-[7.5px] font-bold" fill="#FAFAFA">C9 47nF · R8 47Ω</text>
          </g>

          {/* RV2 10 kΩ Volume Potentiometer (Bottom-Right Edge) + R7 / C7 / C8 */}
          <g {...bindPart('db-rv2')}>
            {hi('db-rv2') && (
              <rect
                x={px(21)}
                y={py(10.4)}
                width={106}
                height={186}
                rx={10}
                fill="rgba(234,179,8,0.14)"
                stroke="var(--accent-led, #EAB308)"
                strokeWidth={1.8}
              />
            )}
            {/* R7 10k resistor above RV2 */}
            <line x1={px(23.5)} y1={py(10.8)} x2={px(23.5)} y2={py(13.2)} stroke="#D4D4D8" strokeWidth={2} />
            <rect x={px(23.5) - 4.5} y={py(11.3)} width={9} height={24} rx={3.5} fill="#DEC29B" stroke="#78350F" strokeWidth={0.9} />
            <rect x={px(23.5) - 4} y={py(11.6)} width={8} height={2.5} fill="#92400E" />
            <rect x={px(23.5) - 4} y={py(11.9)} width={8} height={2.5} fill="#18181B" />
            <rect x={px(23.5) - 4} y={py(12.2)} width={8} height={2.5} fill="#F97316" />
            <text x={px(22.1)} y={py(12.2)} textAnchor="middle" className="font-mono text-[7.5px] font-bold" fill="#FAFAFA">R7 10k</text>

            {/* C7 2.2 nF */}
            <ellipse cx={px(25.2)} cy={py(11.6)} rx={8.5} ry={4.5} fill="#C97036" stroke="#7C2D12" strokeWidth={1} />

            {/* RV2 Can & downward shaft (matches m3-dotboard-unified.webp!) */}
            <circle cx={px(23.6)} cy={py(14.7)} r={31} fill="url(#pot-can-m3)" stroke="#3F3F46" strokeWidth={1.5} />
            <rect x={px(23.6) - 16} y={py(16.2)} width={32} height={15} rx={2} fill="#A1A1AA" stroke="#3F3F46" strokeWidth={1.1} />
            <rect x={px(23.6) - 9} y={py(16.9)} width={18} height={44} rx={3} fill="url(#pot-shaft-m3)" stroke="#3F3F46" strokeWidth={1.1} />
            <text x={px(23.6)} y={py(14.55)} textAnchor="middle" className="font-mono text-[9.5px] font-bold" fill="#18181B">RV2</text>
            <text x={px(23.6)} y={py(15.1)} textAnchor="middle" className="font-mono text-[8px] font-bold" fill="#27272A">10 kΩ VOL</text>
          </g>

          {/* C10 (220 µF Large Black Output Cap) -> SPK Header -> 8 Ω Speaker */}
          <g {...bindPart('db-c10')}>
            {hi('db-c10') && (
              <rect
                x={px(28.4)}
                y={py(8.4)}
                width={242}
                height={158}
                rx={10}
                fill="rgba(234,179,8,0.14)"
                stroke="var(--accent-led, #EAB308)"
                strokeWidth={1.8}
              />
            )}
            {/* C10 220 µF large black cylinder */}
            <circle cx={px(30.8)} cy={py(10.6)} r={24} fill="#18181B" stroke="#71717A" strokeWidth={1.5} />
            <circle cx={px(30.8)} cy={py(10.6)} r={16.5} fill="#D4D4D8" stroke="#52525B" strokeWidth={1} />
            <line x1={px(30.8) - 11} y1={py(10.6)} x2={px(30.8) + 11} y2={py(10.6)} stroke="#71717A" strokeWidth={1.2} />
            <line x1={px(30.8)} y1={py(10.6) - 11} x2={px(30.8)} y2={py(10.6) + 11} stroke="#71717A" strokeWidth={1.2} />
            <text x={px(30.8)} y={py(12.25)} textAnchor="middle" className="font-mono text-[8.5px] font-bold" fill="#FAFAFA">
              C10 220µF
            </text>

            {/* Yellow SPK 2-pin header */}
            <rect x={px(29.8)} y={py(13.4)} width={34} height={15} rx={2.5} fill="#EAB308" stroke="#713F12" strokeWidth={1.1} />
            <circle cx={px(30.2)} cy={py(13.75)} r={2.3} fill="#422006" />
            <circle cx={px(31)} cy={py(13.75)} r={2.3} fill="#422006" />
            <text x={px(30.6)} y={py(14.7)} textAnchor="middle" className="font-mono text-[7.5px] font-bold" fill="#FEF08A">SPK</text>

            {/* Leads to external 8 Ω Speaker */}
            <path d={`M ${px(31.4)} ${py(13.6)} L 860 ${py(13.6)} L 860 ${py(11.3)}`} fill="none" stroke="#F59E0B" strokeWidth={2.2} />
            <path d={`M ${px(31.4)} ${py(14.1)} L 872 ${py(14.1)} L 872 ${py(11.3)}`} fill="none" stroke="#71717A" strokeWidth={2.2} />

            {/* External 8 Ω Moving-Coil Speaker */}
            <g transform="translate(888, 232)">
              <circle cx={0} cy={0} r={44} fill="#121215" stroke="rgba(255,255,255,0.16)" strokeWidth={1.5} />
              <circle cx={0} cy={0} r={34} fill="#18181B" stroke="#3F3F46" strokeWidth={1.1} />
              <circle cx={0} cy={0} r={14} fill="#09090B" stroke="#52525B" strokeWidth={1.2} />
              <text x={0} y={58} textAnchor="middle" className="font-mono text-[9.5px] font-bold" fill="#FAFAFA">
                LS1 · 8 Ω
              </text>
              <text x={0} y={70} textAnchor="middle" className="font-mono text-[7.5px]" fill="#A1A1AA">
                SPEAKER
              </text>
            </g>
          </g>
        </svg>

        {/* Floating Zero-Layout-Shift HUD Tooltip Overlay */}
        <div
          aria-live="polite"
          className={`pointer-events-none absolute bottom-3 left-3 z-20 max-w-[360px] rounded-lg border border-white/[0.10] bg-[#09090B]/92 px-3 py-2 backdrop-blur-md transition-opacity duration-150 ${
            activePart ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {activePart && (
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] font-semibold text-[#FAFAFA]">
                  {activePart.designator}
                </span>
                <span className="text-xs font-medium text-[#FAFAFA]">
                  {activePart.name}
                </span>
              </div>
              <p className="font-mono text-[11px] tabular-nums text-[#A1A1AA]">
                {activePart.value}
              </p>
              <p className="text-xs leading-snug text-[#A1A1AA]">
                {activePart.role}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
