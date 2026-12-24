import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

export interface InteractiveSchematicProps {
  milestone: 'm1' | 'm2' | 'm3' | 'm4';
  className?: string;
}

interface SchematicNodeInfo {
  id: string;
  label: string;
  designators: string;
  expectedBehavior: string;
  instrument: string;
  role: string;
  isMod?: boolean;
  modSummary?: string;
}

const SCHEMATIC_NODES: Record<'m1' | 'm2' | 'm3' | 'm4', SchematicNodeInfo[]> = {
  m1: [
    {
      id: 'm1-tank',
      label: 'LC Resonant Tank',
      designators: '5T Loop → L1 (75T) ∥ VC1 (20–280 pF)',
      expectedBehavior: 'Resonates across 531–1602 kHz (f₀ ≈ 819 kHz near 130 pF); sharp impedance peak at f₀.',
      instrument: 'Inductive 5-turn ESP32 / Function Gen loop',
      role: 'Band-selects one AM medium-wave carrier while rejecting adjacent stations via coil quality factor Q.',
    },
    {
      id: 'm1-tp1',
      label: 'TP1 · Tank Top Node',
      designators: 'L1 hot / VC1 stator / D_M1 anode',
      expectedBehavior: 'Peak RF sinusoidal carrier at f₀; −3 dB edges (0.707× peak) define Q = f₀ / (f_high − f_low).',
      instrument: 'Oscilloscope ×10 Probe ONLY (~15 pF)',
      role: 'Primary tank resonance probe point. A ×1 probe (~100 pF) would severely detune VC1.',
    },
    {
      id: 'm1-det',
      label: '1N60P Envelope Detector',
      designators: 'D_M1 (1N60P) → R6 (15 kΩ) ∥ C5 (3.3 nF)',
      expectedBehavior: 'τ = R·C = 49.5 µs; rectifies positive RF peaks with ~0.15–0.25 V diode knee dead zone.',
      instrument: 'Bench verification via TP1 vs TP3 sweep',
      role: 'Bridges ~1 µs MW RF cycles while fast enough to track ≤ 5 kHz speech/music audio envelopes.',
    },
    {
      id: 'm1-tp3',
      label: 'TP3 · Detector DC / Audio Output',
      designators: 'D_M1 cathode / R6 ∥ C5 top',
      expectedBehavior: 'Steady DC proportional to test-carrier amplitude; demodulated audio envelope for AM broadcasts.',
      instrument: 'Multimeter DC / ESP32 GPIO34 ADC',
      role: 'Measures detector transfer curve and enables automated ESP32 resonance sweep tracking.',
    },
  ],
  m2: [
    {
      id: 'm2-rail',
      label: 'Supply Protection & RC Filter',
      designators: 'BATT → D1 (1N5819) → R1 (220 Ω) → C2 (10 µF) ∥ C1 (100 nF)',
      expectedBehavior: 'Low ~0.15 V Schottky drop; forms decoupled quiet rail V_R (~3.9 V on 4.5 V / ~8.1 V on 9 V PCB).',
      instrument: 'Multimeter DC on V_R bus',
      role: 'Protects Q1/Q2 from reverse polarity and blocks audio/battery rail impedance coupling.',
    },
    {
      id: 'm2-in',
      label: 'IN · 6-Turn Link & RF Gain',
      designators: 'L2 (6T) → RV1 (1 kΩ) → C3 (10 nF)',
      expectedBehavior: 'Impedance-stepped µV–mV RF input; 10 kΩ / 10 Ω bench divider injects 1 mV/V during gain tests.',
      instrument: '1000:1 RF test divider (531 kHz, 1 MHz, 1.6 MHz)',
      role: 'Matches tank coil to Q1 input impedance without crushing Q and prevents strong-station clipping.',
    },
    {
      id: 'm2-q1q2',
      label: 'Cascaded 2N3904 RF Stages',
      designators: 'Q1, Q2 (2N3904) · R2, R4 (2 kΩ) · R3, R5 (100 kΩ) · C4 (10 nF)',
      expectedBehavior: 'Collector-feedback self-bias; lifts microvolt carriers hundreds of times across 531–1602 kHz.',
      instrument: 'Multimeter DC (V_C1, V_C2) & Qucs-S AC sweep',
      role: 'Requires ≥ 10 empty breadboard rows (or compact PCB traces) to eliminate parasitic 1 MHz oscillation.',
    },
    {
      id: 'm2-tp2',
      label: 'TP2 · Q2 Collector RF Output',
      designators: 'Q2 C / R4 / R5 / D2 anode',
      expectedBehavior: 'Flat, quiet DC with generator off (zero oscillation); amplified hundreds-of-mV RF under signal.',
      instrument: 'Oscilloscope ×10 Probe (~15 pF)',
      role: 'Primary stability checkpoint & wideband RF gain output before envelope detection.',
    },
    {
      id: 'm2-tp3',
      label: 'TP3 / LEVEL · Biased Detector DC',
      designators: 'D2 (1N4148) → R6 (15 kΩ) ∥ C5 (3.3 nF)',
      expectedBehavior: 'Forward-biased by Q2 DC (~0.92–1.06 V rest); climbs smoothly with carrier strength without dead zone.',
      instrument: 'Multimeter DC → Feeds M4 LEVEL header',
      role: 'Extracts both carrier DC level (for M4 4-LED signal meter) and audio modulation.',
    },
    {
      id: 'm2-out',
      label: 'OUT · AC-Coupled Audio Feed',
      designators: 'C6 (1 µF) → 2-pin OUT Header',
      expectedBehavior: '0 V DC average; passes clean mV-level demodulated audio envelope to M3 RV2.',
      instrument: '2-pin isolation jumper (unplug for standalone M3 test)',
      role: 'DC-blocks LEVEL so M3 volume pot receives zero DC offset (no scratchy pot noise).',
    },
  ],
  m3: [
    {
      id: 'm3-in',
      label: 'OUT / IN · Volume & 7.2 kHz RF LPF',
      designators: 'IN → RV2 (10 kΩ) → R7 (10 kΩ) + C7 (2.2 nF) + C8 (0.1 µF)',
      expectedBehavior: 'Low-pass cutoff fc = 1/(2π·10k·2.2nF) ≈ 7.23 kHz; passes AM speech while attenuating ≥ 531 kHz RF.',
      instrument: '10 kΩ / 10 Ω divider at 1 kHz for standalone gain test',
      role: 'Adjusts listening loudness and strips residual carrier RF before LM386 pin 3 (+).',
    },
    {
      id: 'm3-mod-rail',
      label: 'D3 Protection + C15 (220 µF) Supply Mod',
      designators: 'VCC → D3 (ADDED) → C15 (220 µF ADDED) ∥ C11 (0.1 µF) → U1 Pin 6',
      expectedBehavior: 'Post-D3 rail ~8.3 V on 9 V battery (safely ≤ 12 V max); C15 supplies local 8 Ω peak current bursts.',
      instrument: 'Multimeter DC at LM386 Pin 6',
      role: 'Protects LM386 from reverse polarity and eliminates single-battery motorboating/rail sag.',
      isMod: true,
      modSummary: 'Team 23 custom reliability upgrade: series diode D3 + local bulk reservoir C15 = 220 µF.',
    },
    {
      id: 'm3-u1',
      label: 'U1 · LM386N-1 Power Amplifier',
      designators: 'U1 LM386N-1 · C12 (10 µF Pins 1–8) · Pin 5 Out',
      expectedBehavior: 'Internal Av = 200 (46 dB); effective Av,eff ≈ 166.7 (44.4 dB) with R7 = 10 kΩ; Pin 5 biases at ~V+/2.',
      instrument: 'Multimeter DC (Pin 5 ≈ V+/2) & 1 kHz scope gain',
      role: 'Class-AB audio stage delivering crisp speaker volume from millivolt detector signals.',
    },
    {
      id: 'm3-pin7',
      label: 'Pin 7 · Internal Bias Bypass Node',
      designators: 'U1 Pin 7 → C13 (10 µF) to GND',
      expectedBehavior: 'Sits near V+/2 internal reference; C13 shunts supply ripple & hum to ground.',
      instrument: 'Multimeter DC / Scope AC ripple check',
      role: 'Stabilizes LM386 internal voltage reference against battery droop and digital/RF noise.',
    },
    {
      id: 'm3-choke',
      label: 'Output RF Choke, Zobel & 8 Ω Speaker',
      designators: 'L3 (100 µH) ∥ R8 (47 Ω) + C9 (47 nF) → C10 (220 µF) → SPK (LS1 8 Ω)',
      expectedBehavior: 'Blocks RF feedback from speaker wires into L1; C10 blocks V+/2 DC so speaker sees 0 V DC.',
      instrument: 'Oscilloscope ×1 probe across 8 Ω LS1 load',
      role: 'Stops tuning whistles at high volume and converts amplified AC audio into acoustic output.',
    },
  ],
  m4: [
    {
      id: 'm4-rail',
      label: 'Unified 9 V Bus · J1/J2 Jumpers & D1/D3/D4',
      designators: 'Single 9 V Battery → J1, J2 → D1 (M2), D3 (M3), D4 (M4) + C15 (220 µF)',
      expectedBehavior: 'Post-D4 meter bus ≈ 8.3 V (LM358/LM339 rated ≤ 32 V); lifts M2 rest LEVEL into ~0.92–0.97 V.',
      instrument: 'Removable J1/J2 jumpers isolate stages for bench calibration',
      role: 'Unifies all four stages on one 9 V battery with full reverse-polarity & transient rail isolation.',
      isMod: true,
      modSummary: 'Unified single-battery 9 V PCB with J1/J2 jumpers, D1/D3/D4 isolation & C15 = 220 µF.',
    },
    {
      id: 'm4-ref-mod',
      label: 'Blue D5 (2.6 V) + R11 (15 → 10 kΩ) Zero Fix',
      designators: 'R9 (1 kΩ) → D5 Blue (2.6 V) · R10 (6.8 kΩ) → RV3 (10 kΩ) → R11 (10 kΩ)',
      expectedBehavior: 'V_Z ∈ [0.97, 1.94] V; expands zeroable LEVEL to [0.90, 1.78] V (+71% vs LAB5 original!).',
      instrument: 'Multimeter DC across D5 (~2.6 V) & RV3 wiper',
      role: 'Eliminates LM358 0 V saturation caused by Blue LED Vf = 2.6 V with original R11 = 15 kΩ.',
      isMod: true,
      modSummary: 'R11 reduced 15 kΩ → 10 kΩ recovers V_Z,min = 0.97 V (< 1.15 V req) with +71% wider zero window.',
    },
    {
      id: 'm4-vz',
      label: 'VZ · Buffered Zero Reference',
      designators: 'U2:A LM358 Pin 1 (Unity-Gain Buffer)',
      expectedBehavior: 'Battery-independent reference trimmed to V_Z ≈ 1.15 V for v_M = 0.20 V at LEVEL = 1.06 V rest.',
      instrument: 'Multimeter DC at U2:A Pin 1',
      role: 'Drives R12 (10 kΩ) from low output impedance so U2:B gain does not load the RV3 divider.',
    },
    {
      id: 'm4-level',
      label: 'LEVEL · 0.1 s Envelope Smoother',
      designators: 'LEVEL Header → R13 (100 kΩ) + C14 (1 µF) → U2:B Pin 5 (+)',
      expectedBehavior: 'τ = R13·C14 = 0.1 s (fc ≈ 1.6 Hz); strips speech envelope while preserving carrier strength.',
      instrument: 'Unplug LEVEL jumper to connect 39k/10k/10k calibration stand-in',
      role: 'Prevents meter LEDs from flickering on voice syllables so the bar tracks steady carrier lock.',
    },
    {
      id: 'm4-vm',
      label: 'vM · Difference Amplifier Output (Pin 7)',
      designators: 'U2:B LM358 Pin 7 · R12 (10 kΩ) · R14 (100 kΩ)',
      expectedBehavior: 'v_M = 11·LEVEL − 10·V_Z; trimmed to 0.20 V at rest, climbs up to ~6.8 V rail under strong stations.',
      instrument: 'Multimeter DC at U2:B Pin 7',
      role: 'Subtracts resting detector DC and amplifies tiny 32–392 mV carrier rises by 11× to drive T1–T4.',
    },
    {
      id: 'm4-ladder',
      label: 'T1–T4 · 9 V Proportional Comparator Ladder',
      designators: 'R15 (68k) · R19 (39k) · R16 (22k) · R17 (10k) · R18 (10k) → U3 LM339',
      expectedBehavior: 'At ~8.3 V post-D4: T1 = 0.56 V, T2 = 1.11 V, T3 = 2.34 V, T4 = 4.51 V (~2× geometric steps).',
      instrument: 'Multimeter DC on ladder taps (total 149 kΩ)',
      role: 'U3:A–D open-collector outputs sink ~6 mA through R20–R23 (1 kΩ) lighting D6 Red → D7 Orn → D8 Yel → D9 Grn.',
    },
  ],
};

// Reusable crisp IEEE/IEC schematic symbol primitives
function SymResistorH({ x, y, label, val, highlight, accent = '#D4D4D8' }: { x: number; y: number; label: string; val?: string; highlight?: boolean; accent?: string }) {
  return (
    <g>
      <path
        d={`M ${x - 24} ${y} L ${x - 16} ${y} L ${x - 13} ${y - 6} L ${x - 7} ${y + 6} L ${x - 1} ${y - 6} L ${x + 5} ${y + 6} L ${x + 11} ${y - 6} L ${x + 15} ${y} L ${x + 24} ${y}`}
        fill="none"
        stroke={highlight ? 'var(--accent-led, #FAFAFA)' : accent}
        strokeWidth={highlight ? 2.2 : 1.7}
        strokeLinejoin="round"
      />
      <text x={x} y={y - 11} textAnchor="middle" className="font-mono text-[9.5px] font-bold" fill="#FAFAFA">{label}</text>
      {val && <text x={x} y={y + 16} textAnchor="middle" className="font-mono text-[8.5px]" fill="#A1A1AA">{val}</text>}
    </g>
  );
}

function SymResistorV({ x, y, label, val, labelSide = 'right', highlight, accent = '#D4D4D8' }: { x: number; y: number; label: string; val?: string; labelSide?: 'left' | 'right'; highlight?: boolean; accent?: string }) {
  const tx = labelSide === 'right' ? x + 12 : x - 12;
  const anchor = labelSide === 'right' ? 'start' : 'end';
  return (
    <g>
      <path
        d={`M ${x} ${y - 24} L ${x} ${y - 16} L ${x + 6} ${y - 13} L ${x - 6} ${y - 7} L ${x + 6} ${y - 1} L ${x - 6} ${y + 5} L ${x + 6} ${y + 11} L ${x} ${y + 15} L ${x} ${y + 24}`}
        fill="none"
        stroke={highlight ? 'var(--accent-led, #FAFAFA)' : accent}
        strokeWidth={highlight ? 2.2 : 1.7}
        strokeLinejoin="round"
      />
      <text x={tx} y={y - 2} textAnchor={anchor} className="font-mono text-[9.5px] font-bold" fill="#FAFAFA">{label}</text>
      {val && <text x={tx} y={y + 10} textAnchor={anchor} className="font-mono text-[8.5px]" fill="#A1A1AA">{val}</text>}
    </g>
  );
}

function SymCapH({ x, y, label, val, polarized = false, highlight }: { x: number; y: number; label: string; val?: string; polarized?: boolean; highlight?: boolean }) {
  const stroke = highlight ? 'var(--accent-led, #FAFAFA)' : '#D4D4D8';
  return (
    <g>
      <line x1={x - 18} y1={y} x2={x - 4} y2={y} stroke={stroke} strokeWidth={1.7} />
      <line x1={x + 4} y1={y} x2={x + 18} y2={y} stroke={stroke} strokeWidth={1.7} />
      <line x1={x - 4} y1={y - 11} x2={x - 4} y2={y + 11} stroke={stroke} strokeWidth={2.2} />
      {polarized ? (
        <>
          <path d={`M ${x + 6} ${y - 11} Q ${x + 2} ${y} ${x + 6} ${y + 11}`} fill="none" stroke={stroke} strokeWidth={2.2} />
          <text x={x - 10} y={y - 6} textAnchor="middle" className="font-mono text-[9px] font-bold" fill="#A1A1AA">+</text>
        </>
      ) : (
        <line x1={x + 4} y1={y - 11} x2={x + 4} y2={y + 11} stroke={stroke} strokeWidth={2.2} />
      )}
      <text x={x} y={y - 15} textAnchor="middle" className="font-mono text-[9.5px] font-bold" fill="#FAFAFA">{label}</text>
      {val && <text x={x} y={y + 21} textAnchor="middle" className="font-mono text-[8.5px]" fill="#A1A1AA">{val}</text>}
    </g>
  );
}

function SymCapV({ x, y, label, val, polarized = false, labelSide = 'right', highlight }: { x: number; y: number; label: string; val?: string; polarized?: boolean; labelSide?: 'left' | 'right'; highlight?: boolean }) {
  const stroke = highlight ? 'var(--accent-led, #FAFAFA)' : '#D4D4D8';
  const tx = labelSide === 'right' ? x + 15 : x - 15;
  const anchor = labelSide === 'right' ? 'start' : 'end';
  return (
    <g>
      <line x1={x} y1={y - 18} x2={x} y2={y - 4} stroke={stroke} strokeWidth={1.7} />
      <line x1={x} y1={y + 4} x2={x} y2={y + 18} stroke={stroke} strokeWidth={1.7} />
      <line x1={x - 11} y1={y - 4} x2={x + 11} y2={y - 4} stroke={stroke} strokeWidth={2.2} />
      {polarized ? (
        <>
          <path d={`M ${x - 11} ${y + 6} Q ${x} ${y + 2} ${x + 11} ${y + 6}`} fill="none" stroke={stroke} strokeWidth={2.2} />
          <text x={x - 9} y={y - 7} textAnchor="middle" className="font-mono text-[9px] font-bold" fill="#A1A1AA">+</text>
        </>
      ) : (
        <line x1={x - 11} y1={y + 4} x2={x + 11} y2={y + 4} stroke={stroke} strokeWidth={2.2} />
      )}
      <text x={tx} y={y - 2} textAnchor={anchor} className="font-mono text-[9.5px] font-bold" fill="#FAFAFA">{label}</text>
      {val && <text x={tx} y={y + 10} textAnchor={anchor} className="font-mono text-[8.5px]" fill="#A1A1AA">{val}</text>}
    </g>
  );
}

function SymDiodeH({ x, y, label, val, schottky = false, direction = 'right', highlight, color = '#D4D4D8' }: { x: number; y: number; label: string; val?: string; schottky?: boolean; direction?: 'right' | 'left'; highlight?: boolean; color?: string }) {
  const stroke = highlight ? 'var(--accent-led, #FAFAFA)' : color;
  const flip = direction === 'left' ? -1 : 1;
  return (
    <g>
      <line x1={x - 20} y1={y} x2={x + 20} y2={y} stroke={stroke} strokeWidth={1.7} />
      <g transform={`translate(${x}, ${y}) scale(${flip}, 1)`}>
        <polygon points="-8,-8 -8,8 8,0" fill="#09090B" stroke={stroke} strokeWidth={1.8} />
        {schottky ? (
          <path d="M 5 -10 L 8 -10 L 8 10 L 11 10" fill="none" stroke={stroke} strokeWidth={1.8} />
        ) : (
          <line x1={8} y1={-9} x2={8} y2={9} stroke={stroke} strokeWidth={2} />
        )}
      </g>
      <text x={x} y={y - 13} textAnchor="middle" className="font-mono text-[9.5px] font-bold" fill="#FAFAFA">{label}</text>
      {val && <text x={x} y={y + 19} textAnchor="middle" className="font-mono text-[8px]" fill="#A1A1AA">{val}</text>}
    </g>
  );
}

function SymLED({ x, y, label, color, vertical = false }: { x: number; y: number; label: string; color: string; vertical?: boolean }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      {vertical ? (
        <>
          <line x1={0} y1={-16} x2={0} y2={16} stroke={color} strokeWidth={1.7} />
          <polygon points="-7,-7 7,-7 0,7" fill={color} fillOpacity={0.25} stroke={color} strokeWidth={1.7} />
          <line x1={-8} y1={7} x2={8} y2={7} stroke={color} strokeWidth={2} />
          {/* Emission arrows */}
          <path d="M 9 -2 L 15 -7 M 12 -7 L 15 -7 L 14 -4" fill="none" stroke={color} strokeWidth={1.3} />
          <path d="M 9 3 L 15 -2 M 12 -2 L 15 -2 L 14 1" fill="none" stroke={color} strokeWidth={1.3} />
          <text x={-13} y={3} textAnchor="end" className="font-mono text-[9.5px] font-bold" fill={color}>{label}</text>
        </>
      ) : (
        <>
          <line x1={-18} y1={0} x2={18} y2={0} stroke={color} strokeWidth={1.7} />
          {/* Points left (cathode toward LM339 open-collector sink) */}
          <polygon points="7,-7 7,7 -7,0" fill={color} fillOpacity={0.28} stroke={color} strokeWidth={1.7} />
          <line x1={-7} y1={-8} x2={-7} y2={8} stroke={color} strokeWidth={2} />
          <path d="M -2 -10 L -7 -16 M -4 -16 L -7 -16 L -7 -13" fill="none" stroke={color} strokeWidth={1.3} />
          <path d="M 4 -10 L -1 -16 M 2 -16 L -1 -16 L -1 -13" fill="none" stroke={color} strokeWidth={1.3} />
          <text x={0} y={17} textAnchor="middle" className="font-mono text-[8.5px] font-bold" fill={color}>{label}</text>
        </>
      )}
    </g>
  );
}

function SymGround({ x, y }: { x: number; y: number }) {
  return (
    <g stroke="#71717A" strokeWidth={1.7} strokeLinecap="round">
      <line x1={x} y1={y} x2={x} y2={y + 8} />
      <line x1={x - 10} y1={y + 8} x2={x + 10} y2={y + 8} />
      <line x1={x - 6} y1={y + 12.5} x2={x + 6} y2={y + 12.5} />
      <line x1={x - 2.5} y1={y + 17} x2={x + 2.5} y2={y + 17} />
    </g>
  );
}

function SymNPN({ x, y, label, val, highlight }: { x: number; y: number; label: string; val: string; highlight?: boolean }) {
  const stroke = highlight ? 'var(--accent-led, #FAFAFA)' : '#E4E4E7';
  return (
    <g transform={`translate(${x}, ${y})`}>
      <circle cx={2} cy={0} r={19} fill="#09090B" stroke={stroke} strokeWidth={1.4} opacity={0.95} />
      {/* Base bar */}
      <line x1={-22} y1={0} x2={-6} y2={0} stroke={stroke} strokeWidth={1.8} />
      <line x1={-6} y1={-11} x2={-6} y2={11} stroke={stroke} strokeWidth={2.5} />
      {/* Collector lead */}
      <line x1={-6} y1={-5} x2={10} y2={-16} stroke={stroke} strokeWidth={1.8} />
      <line x1={10} y1={-16} x2={10} y2={-26} stroke={stroke} strokeWidth={1.8} />
      {/* Emitter lead with outward arrow */}
      <line x1={-6} y1={5} x2={10} y2={16} stroke={stroke} strokeWidth={1.8} />
      <polygon points="9,15 3,15 6,10" fill={stroke} />
      <line x1={10} y1={16} x2={10} y2={26} stroke={stroke} strokeWidth={1.8} />
      <text x={26} y={-2} className="font-mono text-[10px] font-bold" fill="#FAFAFA">{label}</text>
      <text x={26} y={10} className="font-mono text-[8px]" fill="#A1A1AA">{val}</text>
    </g>
  );
}

function TestPointDot({
  x,
  y,
  label,
  sub,
  color = 'var(--accent-led, #FAFAFA)',
  position = 'top',
  active,
}: {
  x: number;
  y: number;
  label: string;
  sub?: string;
  color?: string;
  position?: 'top' | 'bottom' | 'right';
  active?: boolean;
}) {
  const px = position === 'right' ? x + 12 : x - 34;
  const py = position === 'top' ? y - 34 : position === 'bottom' ? y + 12 : y - 11;
  return (
    <g>
      <circle cx={x} cy={y} r={active ? 7 : 5.5} fill="#000000" stroke={color} strokeWidth={2} />
      <circle cx={x} cy={y} r={2.3} fill={color} />
      <rect
        x={px}
        y={py}
        width={68}
        height={sub ? 24 : 18}
        rx={5}
        fill={active ? '#121215' : '#09090B'}
        stroke={active ? '#FAFAFA' : color}
        strokeWidth={active ? 1.7 : 1.1}
      />
      <text x={px + 34} y={py + 11.5} textAnchor="middle" className="font-mono text-[9px] font-bold" fill="#FAFAFA">
        {label}
      </text>
      {sub && (
        <text x={px + 34} y={py + 20.5} textAnchor="middle" className="font-mono text-[7px]" fill="#A1A1AA">
          {sub}
        </text>
      )}
    </g>
  );
}

function ModCalloutTag({
  x,
  y,
  text,
  tone = 'amber',
}: {
  x: number;
  y: number;
  text: string;
  tone?: 'amber' | 'emerald';
}) {
  const width = Math.max(76, text.length * 5.9 + 16);
  const bg = tone === 'emerald' ? 'rgba(34, 197, 94, 0.12)' : 'rgba(245, 158, 11, 0.12)';
  const stroke = tone === 'emerald' ? '#22C55E' : '#F59E0B';
  const fg = tone === 'emerald' ? '#86EFAC' : '#FCD34D';
  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect x={-width / 2} y={-9.5} width={width} height={19} rx={5} fill="#09090B" />
      <rect x={-width / 2} y={-9.5} width={width} height={19} rx={5} fill={bg} stroke={stroke} strokeWidth={1.1} />
      <text x={0} y={3.2} textAnchor="middle" className="font-mono text-[8.5px] font-bold tracking-tight" fill={fg}>
        {text}
      </text>
    </g>
  );
}

export function InteractiveSchematic({ milestone, className = '' }: InteractiveSchematicProps) {
  const nodes = SCHEMATIC_NODES[milestone];
  const [selectedByStage, setSelectedByStage] = useState<Record<string, string | null>>({
    m1: null,
    m2: null,
    m3: null,
    m4: null,
  });
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [isInView, setIsInView] = useState(true);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  // Pause CSS signal-pulse animations whenever diagram scrolls off-screen
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        setIsInView(entries[0]?.isIntersecting ?? true);
      },
      { rootMargin: '40px', threshold: 0.01 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Phase 5: Rapid ~350ms left-to-right SVG wire draw-on with subtle 0–90ms stagger
  useLayoutEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const circuitRoot = svg.querySelector('[data-schematic-circuit="true"]');
    if (!circuitRoot) return;

    const candidates = circuitRoot.querySelectorAll<SVGGeometryElement>(
      'path, line, polyline',
    );
    // Batched READ pass: collect all getBBox() measurements before any DOM mutations
    const measured: Array<{ el: SVGGeometryElement; delayMs: number }> = [];

    candidates.forEach((el) => {
      if (
        el.hasAttribute('data-signal-pulse') ||
        el.hasAttribute('stroke-dasharray') ||
        el.closest('[data-no-draw="true"]')
      ) {
        return;
      }

      let xStart = 0;
      try {
        const box = el.getBBox();
        if (box.width < 1 && box.height < 1) return;
        xStart = box.x;
      } catch {
        return;
      }

      const norm = Math.max(0, Math.min(1, xStart / 960));
      measured.push({ el, delayMs: Math.round(norm * 90) });
    });

    // Batched WRITE pass: zero interleaved layout/SVG reflows
    for (let i = 0; i < measured.length; i++) {
      const { el, delayMs } = measured[i];
      el.setAttribute('pathLength', '1');
      el.style.setProperty('--sch-delay', `${delayMs}ms`);
      el.classList.add('sch-draw-wire');
    }

    const cleanupTimer = window.setTimeout(() => {
      for (let i = 0; i < measured.length; i++) {
        const { el } = measured[i];
        el.classList.remove('sch-draw-wire');
        el.style.removeProperty('--sch-delay');
      }
    }, 520);

    return () => {
      window.clearTimeout(cleanupTimer);
      for (let i = 0; i < measured.length; i++) {
        const { el } = measured[i];
        el.classList.remove('sch-draw-wire');
        el.style.removeProperty('--sch-delay');
      }
    };
  }, [milestone]);

  const selectedId = selectedByStage[milestone] ?? null;
  const activeId = hoveredId ?? selectedId;
  const activeNode = useMemo(
    () => (activeId ? nodes.find((n) => n.id === activeId) ?? null : null),
    [nodes, activeId]
  );

  const selectNode = (id: string) => {
    setSelectedByStage((prev) => ({
      ...prev,
      [milestone]: prev[milestone] === id ? null : id,
    }));
  };

  const bind = (id: string) => ({
    'data-part-id': id,
    role: 'button' as const,
    tabIndex: 0,
    style: { cursor: 'pointer', outline: 'none' },
    'aria-label': nodes.find((n) => n.id === id)?.label ?? id,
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
    if (partId) selectNode(partId);
  };

  const handleSvgKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const partId = (e.target as Element | null)?.closest<SVGGElement>(
      '[data-part-id]',
    )?.dataset.partId;
    if (partId) {
      e.preventDefault();
      selectNode(partId);
    }
  };

  const hi = (id: string) => activeId === id;

  return (
    <div ref={containerRef} className={`flex h-full w-full flex-col overflow-hidden bg-[#09090B] ${className}`}>
      {/* Drafting SVG Canvas */}
      <div className="relative flex h-full w-full flex-1 items-center justify-center overflow-hidden bg-[#09090B] p-3 sm:p-5">
        <svg
          ref={svgRef}
          viewBox="0 0 960 400"
          preserveAspectRatio="xMidYMid meet"
          data-in-view={isInView ? 'true' : 'false'}
          data-schematic-active={activeId ? 'true' : undefined}
          onMouseOver={handleSvgMouseOver}
          onMouseLeave={handleSvgMouseLeave}
          onClick={handleSvgClick}
          onKeyDown={handleSvgKeyDown}
          className="block h-full w-full max-h-full max-w-full"
          role="img"
          aria-label={`Interactive IEEE/IEC vector schematic for ${milestone.toUpperCase()}`}
        >
          {/* Pure Carbon CAD background + hairline schematic drafting frame */}
          <rect x={0} y={0} width={960} height={400} fill="#000000" />
          <g stroke="rgba(255,255,255,0.035)" strokeWidth={1}>
            {Array.from({ length: 24 }).map((_, i) => (
              <line key={`sgv-${i}`} x1={i * 40} y1={0} x2={i * 40} y2={400} />
            ))}
            {Array.from({ length: 10 }).map((_, i) => (
              <line key={`sgh-${i}`} x1={0} y1={i * 40} x2={960} y2={i * 40} />
            ))}
          </g>
          <rect x={12} y={12} width={936} height={376} rx={6} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={1} />

          {/* ============================================================== */}
          {/* M1 SCHEMATIC                                                   */}
          {/* ============================================================== */}
          {milestone === 'm1' && (
            <g data-schematic-circuit="true">
              {/* Functional Stage Regions */}
              <g {...bind('m1-tank')}>
                <rect
                  x={44}
                  y={52}
                  width={364}
                  height={286}
                  rx={8}
                  fill={hi('m1-tank') ? 'rgba(239,68,68,0.06)' : 'rgba(255,255,255,0.015)'}
                  stroke={hi('m1-tank') ? 'var(--accent-led, #EF4444)' : 'rgba(255,255,255,0.08)'}
                  strokeDasharray="4 4"
                />
                <text x={58} y={72} className="sch-symbols-fade font-mono text-[9.5px] font-bold tracking-wider" fill="#A1A1AA">
                  1 · INDUCTIVE FEED & LC TANK
                </text>
              </g>

              <g {...bind('m1-det')}>
                <rect
                  x={432}
                  y={52}
                  width={482}
                  height={286}
                  rx={8}
                  fill={hi('m1-det') ? 'rgba(239,68,68,0.06)' : 'rgba(255,255,255,0.015)'}
                  stroke={hi('m1-det') ? 'var(--accent-led, #EF4444)' : 'rgba(255,255,255,0.12)'}
                  strokeDasharray="4 4"
                />
                <text x={446} y={72} className="sch-symbols-fade font-mono text-[9.5px] font-bold tracking-wider" fill="#A1A1AA">
                  2 · 1N60P ENVELOPE DETECTOR (τ = 49.5 µs)
                </text>
              </g>

              {/* Dual-layer Live Signal Flow Pulse (LC Tank -> 1N60P Detector -> TP3) */}
              <path
                data-signal-pulse="true"
                pathLength={1}
                d="M 218 292 L 218 140 L 512 140 L 826 140"
                fill="none"
                stroke="var(--accent-hex, #EF4444)"
                strokeWidth={2}
                strokeLinecap="round"
                pointerEvents="none"
                className="sch-signal-base"
              />
              <path
                data-signal-pulse="true"
                pathLength={1}
                d="M 218 292 L 218 140 L 512 140 L 826 140"
                fill="none"
                stroke="var(--accent-hex, #EF4444)"
                strokeWidth={2.6}
                strokeLinecap="round"
                pointerEvents="none"
                className="sch-signal-pulse"
              />

              {/* 5-Turn Test Loop + Source */}
              <g {...bind('m1-tank')}>
                <circle cx={92} cy={205} r={22} fill="#09090B" stroke="#D4D4D8" strokeWidth={1.7} />
                <path d="M 81 205 Q 86.5 193 92 205 T 103 205" fill="none" stroke="var(--accent-led, #EF4444)" strokeWidth={1.8} />
                <text x={92} y={244} textAnchor="middle" className="font-mono text-[9px] font-bold" fill="#FAFAFA">ESP32 / GEN</text>
                <text x={92} y={256} textAnchor="middle" className="font-mono text-[8px]" fill="#A1A1AA">531–1602 kHz</text>

                <polyline points="92,183 92,158 158,158" fill="none" stroke="#D4D4D8" strokeWidth={1.7} />
                <polyline points="92,227 92,252 158,252" fill="none" stroke="#D4D4D8" strokeWidth={1.7} />
                {/* 5-turn vertical inductor */}
                <path
                  d="M 158 158 C 170 158, 170 176, 158 176 C 170 176, 170 194, 158 194 C 170 194, 170 212, 158 212 C 170 212, 170 230, 158 230 C 170 230, 170 252, 158 252"
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth={2}
                />
                <text x={156} y={272} textAnchor="middle" className="font-mono text-[9px] font-bold" fill="#FCD34D">5T LOOP</text>

                {/* Air-core mutual coupling lines */}
                <line x1={184} y1={164} x2={184} y2={244} stroke="#71717A" strokeWidth={1.4} strokeDasharray="3 3" />
                <line x1={194} y1={164} x2={194} y2={244} stroke="#71717A" strokeWidth={1.4} strokeDasharray="3 3" />

                {/* 75-Turn Tank Coil L1 */}
                <path
                  d="M 218 140 L 218 160 C 204 160, 204 176, 218 176 C 204 176, 204 192, 218 192 C 204 192, 204 208, 218 208 C 204 208, 204 224, 218 224 C 204 224, 204 240, 218 240 C 204 240, 204 256, 218 256 L 218 292"
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth={2.2}
                />
                <text x={242} y={204} className="font-mono text-[10px] font-bold" fill="#FAFAFA">L1</text>
                <text x={242} y={217} className="font-mono text-[8.5px]" fill="#A1A1AA">75 turns</text>
                <text x={242} y={229} className="font-mono text-[8.5px]" fill="#A1A1AA">291.5 µH</text>

                {/* VC1 Variable Capacitor */}
                <line x1={218} y1={140} x2={342} y2={140} stroke="#D4D4D8" strokeWidth={1.8} />
                <line x1={342} y1={140} x2={342} y2={196} stroke="#D4D4D8" strokeWidth={1.8} />
                <line x1={326} y1={196} x2={358} y2={196} stroke="#D4D4D8" strokeWidth={2.4} />
                <line x1={326} y1={208} x2={358} y2={208} stroke="#D4D4D8" strokeWidth={2.4} />
                <line x1={342} y1={208} x2={342} y2={292} stroke="#D4D4D8" strokeWidth={1.8} />
                {/* Variable capacitor diagonal arrow */}
                <line x1={320} y1={224} x2={364} y2={182} stroke="var(--accent-led, #EF4444)" strokeWidth={1.8} />
                <polygon points="366,180 356,183 363,190" fill="var(--accent-led, #EF4444)" />
                <text x={368} y={202} className="font-mono text-[10px] font-bold" fill="#FAFAFA">VC1</text>
                <text x={368} y={214} className="font-mono text-[8.5px]" fill="#A1A1AA">20–280 pF</text>
              </g>

              {/* Top Signal Wire to D_M1 & RC */}
              <line x1={342} y1={140} x2={492} y2={140} stroke="#D4D4D8" strokeWidth={1.8} />
              <line x1={532} y1={140} x2={826} y2={140} stroke="#D4D4D8" strokeWidth={1.8} />
              {/* Bottom Ground Bus */}
              <line x1={218} y1={292} x2={748} y2={292} stroke="#71717A" strokeWidth={1.8} />
              <SymGround x={480} y={292} />

              {/* Junction Dots */}
              {[
                { x: 342, y: 140 },
                { x: 342, y: 292 },
                { x: 642, y: 140 },
                { x: 642, y: 292 },
                { x: 748, y: 140 },
              ].map((j, i) => (
                <circle key={`m1j-${i}`} cx={j.x} cy={j.y} r={3.2} fill="#D4D4D8" />
              ))}

              {/* D_M1 1N60P Diode + R6 15k + C5 3.3nF */}
              <g {...bind('m1-det')}>
                <SymDiodeH x={512} y={140} label="D_M1" val="1N60P" highlight={hi('m1-det')} color="#F97316" />
                <line x1={642} y1={140} x2={642} y2={188} stroke="#D4D4D8" strokeWidth={1.7} />
                <SymResistorV x={642} y={212} label="R6" val="15 kΩ" labelSide="left" highlight={hi('m1-det')} />
                <line x1={642} y1={236} x2={642} y2={292} stroke="#D4D4D8" strokeWidth={1.7} />

                <line x1={748} y1={140} x2={748} y2={194} stroke="#D4D4D8" strokeWidth={1.7} />
                <SymCapV x={748} y={212} label="C5" val="3.3 nF" highlight={hi('m1-det')} />
                <line x1={748} y1={230} x2={748} y2={292} stroke="#D4D4D8" strokeWidth={1.7} />
              </g>

              {/* TP1 & TP3 Interactive Test Points */}
              <g {...bind('m1-tp1')}>
                <TestPointDot x={412} y={140} label="TP1" sub="×10 SCOPE" color="#EF4444" active={hi('m1-tp1')} />
              </g>
              <g {...bind('m1-tp3')}>
                <TestPointDot x={826} y={140} label="TP3" sub="DMM / ADC" color="#22C55E" active={hi('m1-tp3')} />
              </g>
            </g>
          )}

          {/* ============================================================== */}
          {/* M2 SCHEMATIC                                                   */}
          {/* ============================================================== */}
          {milestone === 'm2' && (
            <g data-schematic-circuit="true">
              {/* Dual-layer Live Signal Flow Pulse (RV1 -> Q1 -> Q2 -> 1N4148 Detector -> LEVEL & OUT) */}
              <path
                data-signal-pulse="true"
                pathLength={1}
                d="M 68 188 L 154 188 L 154 232 L 350 232 L 350 180 L 416 180 L 416 232 L 526 232 L 526 178 L 882 178"
                fill="none"
                stroke="var(--accent-hex, #F97316)"
                strokeWidth={2}
                strokeLinecap="round"
                pointerEvents="none"
                className="sch-signal-base"
              />
              <path
                data-signal-pulse="true"
                pathLength={1}
                d="M 68 188 L 154 188 L 154 232 L 350 232 L 350 180 L 416 180 L 416 232 L 526 232 L 526 178 L 882 178"
                fill="none"
                stroke="var(--accent-hex, #F97316)"
                strokeWidth={2.6}
                strokeLinecap="round"
                pointerEvents="none"
                className="sch-signal-pulse"
              />

              {/* Top Power Supply Bus: BATT -> D1 -> R1 -> V_R (C2 ∥ C1) */}
              <g {...bind('m2-rail')}>
                <rect
                  x={32}
                  y={30}
                  width={364}
                  height={76}
                  rx={6}
                  fill={hi('m2-rail') ? 'rgba(249,115,22,0.08)' : 'transparent'}
                  stroke={hi('m2-rail') ? '#F97316' : 'rgba(255,255,255,0.07)'}
                  strokeDasharray="3 3"
                />
                <rect x={44} y={54} width={44} height={22} rx={3} fill="#121215" stroke="#EF4444" strokeWidth={1.3} />
                <text x={66} y={68.5} textAnchor="middle" className="font-mono text-[8.5px] font-bold" fill="#FCA5A5">BATT</text>
                <line x1={88} y1={65} x2={122} y2={65} stroke="#EF4444" strokeWidth={1.8} />
                <SymDiodeH x={142} y={65} label="D1" val="1N5819" schottky highlight={hi('m2-rail')} color="#EF4444" />
                <line x1={162} y1={65} x2={206} y2={65} stroke="#EF4444" strokeWidth={1.8} />
                <SymResistorH x={230} y={65} label="R1" val="220 Ω" highlight={hi('m2-rail')} accent="#EF4444" />
                <line x1={254} y1={65} x2={526} y2={65} stroke="#EF4444" strokeWidth={1.9} />
                <text x={432} y={55} textAnchor="middle" className="font-mono text-[9px] font-bold" fill="#FCA5A5">V_R DECOUPLED RAIL</text>
                {/* C2 10µF & C1 100nF */}
                <line x1={296} y1={65} x2={296} y2={92} stroke="#D4D4D8" strokeWidth={1.5} />
                <SymCapV x={296} y={110} label="C2" val="10µF" polarized labelSide="left" highlight={hi('m2-rail')} />
                <line x1={296} y1={128} x2={296} y2={140} stroke="#71717A" strokeWidth={1.5} />
                <SymGround x={296} y={140} />
                <line x1={356} y1={65} x2={356} y2={92} stroke="#D4D4D8" strokeWidth={1.5} />
                <SymCapV x={356} y={110} label="C1" val="100nF" labelSide="right" highlight={hi('m2-rail')} />
                <line x1={356} y1={128} x2={356} y2={140} stroke="#71717A" strokeWidth={1.5} />
                <SymGround x={356} y={140} />
              </g>

              {/* Left Input: L2 6T Link -> RV1 1k -> C3 10nF */}
              <g {...bind('m2-in')}>
                <path
                  d="M 68 188 C 80 188, 80 202, 68 202 C 80 202, 80 216, 68 216 C 80 216, 80 230, 68 230 C 80 230, 80 244, 68 244 L 68 326"
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth={2}
                />
                <text x={52} y={220} textAnchor="end" className="font-mono text-[9.5px] font-bold" fill="#FCD34D">L2</text>
                <text x={52} y={232} textAnchor="end" className="font-mono text-[8px]" fill="#A1A1AA">6T</text>
                <line x1={68} y1={188} x2={154} y2={188} stroke="#D4D4D8" strokeWidth={1.8} />
                {/* RV1 Potentiometer */}
                <line x1={154} y1={188} x2={154} y2={208} stroke="#D4D4D8" strokeWidth={1.7} />
                <SymResistorV x={154} y={232} label="RV1" val="1 kΩ" labelSide="left" highlight={hi('m2-in')} />
                <line x1={154} y1={256} x2={154} y2={326} stroke="#D4D4D8" strokeWidth={1.7} />
                {/* Wiper */}
                <line x1={164} y1={232} x2={222} y2={232} stroke="#D4D4D8" strokeWidth={1.7} />
                <polygon points="160,232 169,228 169,236" fill="var(--accent-led, #F97316)" />
                <SymCapH x={240} y={232} label="C3" val="10 nF" highlight={hi('m2-in')} />
                <line x1={258} y1={232} x2={316} y2={232} stroke="#D4D4D8" strokeWidth={1.7} />
              </g>

              {/* Q1 & Q2 Stages */}
              <g {...bind('m2-q1q2')}>
                {/* Q1 */}
                <SymNPN x={340} y={232} label="Q1" val="2N3904" highlight={hi('m2-q1q2')} />
                <line x1={350} y1={258} x2={350} y2={326} stroke="#D4D4D8" strokeWidth={1.7} />
                {/* R2 2k Collector load */}
                <line x1={350} y1={65} x2={350} y2={122} stroke="#D4D4D8" strokeWidth={1.7} />
                <SymResistorV x={350} y={146} label="R2" val="2 kΩ" labelSide="right" highlight={hi('m2-q1q2')} />
                <line x1={350} y1={170} x2={350} y2={206} stroke="#D4D4D8" strokeWidth={1.7} />
                {/* R3 100k Feedback (clean break around resistor body) */}
                <polyline points="288,232 288,180 292,180" fill="none" stroke="#D4D4D8" strokeWidth={1.5} />
                <line x1={340} y1={180} x2={350} y2={180} stroke="#D4D4D8" strokeWidth={1.5} />
                <SymResistorH x={316} y={180} label="R3" val="100k" highlight={hi('m2-q1q2')} />

                {/* C4 10nF interstage */}
                <polyline points="350,180 416,180 416,232 426,232" fill="none" stroke="#D4D4D8" strokeWidth={1.7} />
                <SymCapH x={444} y={232} label="C4" val="10 nF" highlight={hi('m2-q1q2')} />
                <line x1={462} y1={232} x2={494} y2={232} stroke="#D4D4D8" strokeWidth={1.7} />

                {/* Q2 */}
                <SymNPN x={516} y={232} label="Q2" val="2N3904" highlight={hi('m2-q1q2')} />
                <line x1={526} y1={258} x2={526} y2={326} stroke="#D4D4D8" strokeWidth={1.7} />
                {/* R4 2k Collector load */}
                <line x1={526} y1={65} x2={526} y2={122} stroke="#D4D4D8" strokeWidth={1.7} />
                <SymResistorV x={526} y={146} label="R4" val="2 kΩ" labelSide="right" highlight={hi('m2-q1q2')} />
                <line x1={526} y1={170} x2={526} y2={206} stroke="#D4D4D8" strokeWidth={1.7} />
                {/* R5 100k Feedback (clean break around resistor body) */}
                <polyline points="476,232 476,178 478,178" fill="none" stroke="#D4D4D8" strokeWidth={1.5} />
                <line x1={524} y1={178} x2={526} y2={178} stroke="#D4D4D8" strokeWidth={1.5} />
                <SymResistorH x={500} y={178} label="R5" val="100k" highlight={hi('m2-q1q2')} />
              </g>

              {/* Biased Detector D2 -> R6 ∥ C5 -> C6 -> OUT */}
              <line x1={526} y1={178} x2={644} y2={178} stroke="#D4D4D8" strokeWidth={1.8} />
              <g {...bind('m2-tp3')}>
                <SymDiodeH x={664} y={178} label="D2" val="1N4148" highlight={hi('m2-tp3')} color="#F97316" />
                <line x1={684} y1={178} x2={812} y2={178} stroke="#D4D4D8" strokeWidth={1.8} />
                <line x1={716} y1={178} x2={716} y2={226} stroke="#D4D4D8" strokeWidth={1.7} />
                <SymResistorV x={716} y={250} label="R6" val="15 kΩ" labelSide="left" highlight={hi('m2-tp3')} />
                <line x1={716} y1={274} x2={716} y2={326} stroke="#D4D4D8" strokeWidth={1.7} />

                <line x1={776} y1={178} x2={776} y2={232} stroke="#D4D4D8" strokeWidth={1.7} />
                <SymCapV x={776} y={250} label="C5" val="3.3 nF" highlight={hi('m2-tp3')} />
                <line x1={776} y1={268} x2={776} y2={326} stroke="#D4D4D8" strokeWidth={1.7} />
              </g>

              {/* C6 1µF -> OUT */}
              <g {...bind('m2-out')}>
                <SymCapH x={830} y={178} label="C6" val="1 µF" polarized highlight={hi('m2-out')} />
                <line x1={848} y1={178} x2={882} y2={178} stroke="#D4D4D8" strokeWidth={1.8} />
                <TestPointDot x={882} y={178} label="OUT" sub="TO M3 RV2" color="#22C55E" position="bottom" active={hi('m2-out')} />
              </g>

              {/* Bottom Ground Bus */}
              <line x1={68} y1={326} x2={776} y2={326} stroke="#71717A" strokeWidth={1.8} />
              <SymGround x={444} y={326} />

              {/* Test Points TP2 & TP3/LEVEL */}
              <g {...bind('m2-tp2')}>
                <TestPointDot x={596} y={178} label="TP2" sub="Q2 RF OUT" color="#F97316" active={hi('m2-tp2')} />
              </g>
              <g {...bind('m2-tp3')}>
                <TestPointDot x={748} y={178} label="LEVEL" sub="TP3 DC" color="#F97316" active={hi('m2-tp3')} />
              </g>
            </g>
          )}

          {/* ============================================================== */}
          {/* M3 SCHEMATIC                                                   */}
          {/* ============================================================== */}
          {milestone === 'm3' && (
            <g data-schematic-circuit="true">
              {/* Dual-layer Live Signal Flow Pulse (Audio IN -> RV2 -> R7 -> LM386 -> Choke/C10 -> Speaker) */}
              <path
                data-signal-pulse="true"
                pathLength={1}
                d="M 74 204 L 142 204 L 142 226 L 444 226 L 554 202 L 858 202 L 858 242"
                fill="none"
                stroke="var(--accent-hex, #EAB308)"
                strokeWidth={2}
                strokeLinecap="round"
                pointerEvents="none"
                className="sch-signal-base"
              />
              <path
                data-signal-pulse="true"
                pathLength={1}
                d="M 74 204 L 142 204 L 142 226 L 444 226 L 554 202 L 858 202 L 858 242"
                fill="none"
                stroke="var(--accent-hex, #EAB308)"
                strokeWidth={2.6}
                strokeLinecap="round"
                pointerEvents="none"
                className="sch-signal-pulse"
              />

              {/* Top Power Rail with ADDED D3 & ADDED C15 220µF */}
              <g {...bind('m3-mod-rail')}>
                <rect x={44} y={54} width={44} height={22} rx={3} fill="#121215" stroke="#EF4444" strokeWidth={1.3} />
                <text x={66} y={68.5} textAnchor="middle" className="font-mono text-[8.5px] font-bold" fill="#FCA5A5">VCC</text>
                <line x1={88} y1={65} x2={150} y2={65} stroke="#EF4444" strokeWidth={1.9} />
                <SymDiodeH x={170} y={65} label="D3" val="PROT" highlight={hi('m3-mod-rail')} color="#F59E0B" />
                <line x1={190} y1={65} x2={492} y2={65} stroke="#F59E0B" strokeWidth={2} />
                <line x1={492} y1={65} x2={492} y2={162} stroke="#F59E0B" strokeWidth={1.8} />

                {/* C15 220µF & C11 0.1µF */}
                <line x1={276} y1={65} x2={276} y2={92} stroke="#22C55E" strokeWidth={1.7} />
                <SymCapV x={276} y={110} label="C15" val="220 µF" polarized labelSide="left" highlight={hi('m3-mod-rail')} />
                <line x1={276} y1={128} x2={276} y2={140} stroke="#71717A" strokeWidth={1.5} />
                <SymGround x={276} y={140} />

                <line x1={346} y1={65} x2={346} y2={92} stroke="#D4D4D8" strokeWidth={1.6} />
                <SymCapV x={346} y={110} label="C11" val="0.1 µF" labelSide="right" highlight={hi('m3-mod-rail')} />
                <line x1={346} y1={128} x2={346} y2={140} stroke="#71717A" strokeWidth={1.5} />
                <SymGround x={346} y={140} />

                {/* Custom Engineering Modification Callout Tags */}
                <ModCalloutTag x={170} y={32} text="MOD · ADDED D3 PROT" tone="amber" />
                <ModCalloutTag x={324} y={32} text="MOD · C15 = 220 µF" tone="emerald" />
              </g>

              {/* Left Input: OUT/IN Jumper -> RV2 -> R7 + C7 + C8 */}
              <g {...bind('m3-in')}>
                <TestPointDot x={74} y={204} label="OUT / IN" sub="JUMPER" color="#22C55E" position="top" active={hi('m3-in')} />
                <line x1={74} y1={204} x2={142} y2={204} stroke="#D4D4D8" strokeWidth={1.8} />
                <line x1={142} y1={204} x2={142} y2={220} stroke="#D4D4D8" strokeWidth={1.7} />
                <SymResistorV x={142} y={244} label="RV2" val="10 kΩ" labelSide="left" highlight={hi('m3-in')} />
                <line x1={142} y1={268} x2={142} y2={334} stroke="#D4D4D8" strokeWidth={1.7} />
                {/* Wiper to R7 10k */}
                <line x1={152} y1={226} x2={208} y2={226} stroke="#D4D4D8" strokeWidth={1.8} />
                <polygon points="148,226 157,222 157,230" fill="var(--accent-led, #EAB308)" />
                <SymResistorH x={232} y={226} label="R7" val="10 kΩ" highlight={hi('m3-in')} />
                <line x1={256} y1={226} x2={444} y2={226} stroke="#D4D4D8" strokeWidth={1.8} />
                {/* C7 2.2 nF & C8 0.1 µF */}
                <line x1={296} y1={226} x2={296} y2={262} stroke="#D4D4D8" strokeWidth={1.7} />
                <SymCapV x={296} y={280} label="C7" val="2.2 nF" labelSide="left" highlight={hi('m3-in')} />
                <line x1={296} y1={298} x2={296} y2={334} stroke="#D4D4D8" strokeWidth={1.7} />
                <line x1={374} y1={226} x2={374} y2={262} stroke="#D4D4D8" strokeWidth={1.7} />
                <SymCapV x={374} y={280} label="C8" val="0.1 µF" labelSide="right" highlight={hi('m3-in')} />
                <line x1={374} y1={298} x2={374} y2={334} stroke="#D4D4D8" strokeWidth={1.7} />
              </g>

              {/* U1 LM386N-1 Op-Amp Power Triangle */}
              <g {...bind('m3-u1')}>
                <polygon
                  points="444,148 444,256 554,202"
                  fill="#09090B"
                  stroke={hi('m3-u1') ? 'var(--accent-led, #EAB308)' : '#E4E4E7'}
                  strokeWidth={hi('m3-u1') ? 2.4 : 1.9}
                />
                <text x={456} y={230} className="font-mono text-[13px] font-bold" fill="#FAFAFA">+</text>
                <text x={456} y={182} className="font-mono text-[14px] font-bold" fill="#A1A1AA">−</text>
                <text x={492} y={198} textAnchor="middle" className="font-mono text-[11px] font-bold" fill="#FAFAFA">U1</text>
                <text x={492} y={211} textAnchor="middle" className="font-mono text-[8.5px]" fill="#FDE047">LM386N-1</text>
                {/* Pin labels */}
                <text x={436} y={221} textAnchor="end" className="font-mono text-[8px]" fill="#A1A1AA">3</text>
                <text x={436} y={175} textAnchor="end" className="font-mono text-[8px]" fill="#A1A1AA">2</text>
                <text x={500} y={162} className="font-mono text-[8px]" fill="#F59E0B">6 (V+)</text>
                <text x={500} y={252} className="font-mono text-[8px]" fill="#A1A1AA">4 (GND)</text>
                <text x={558} y={196} className="font-mono text-[8px]" fill="#D4D4D8">5</text>

                {/* Pin 2 & Pin 4 to GND */}
                <polyline points="444,178 416,178 416,334" fill="none" stroke="#71717A" strokeWidth={1.6} />
                <line x1={492} y1={232} x2={492} y2={334} stroke="#71717A" strokeWidth={1.6} />

                {/* C12 10µF across Pins 1–8 (Gain = 200) */}
                <polyline points="472,162 472,118 524,118" fill="none" stroke="#D4D4D8" strokeWidth={1.6} />
                <SymCapH x={542} y={118} label="C12 (1–8)" val="10 µF · Av=200" polarized highlight={hi('m3-u1')} />
                <polyline points="560,118 584,118 584,176 520,176" fill="none" stroke="#D4D4D8" strokeWidth={1.6} />
              </g>

              {/* Pin 7 Bypass Node & C13 */}
              <g {...bind('m3-pin7')}>
                <line x1={526} y1={216} x2={526} y2={266} stroke="#EAB308" strokeWidth={1.7} />
                <SymCapV x={526} y={284} label="C13" val="10 µF" polarized labelSide="right" highlight={hi('m3-pin7')} />
                <line x1={526} y1={302} x2={526} y2={334} stroke="#71717A" strokeWidth={1.6} />
                <TestPointDot x={526} y={244} label="PIN 7" sub="BYPASS" color="#EAB308" position="right" active={hi('m3-pin7')} />
              </g>

              {/* Output Choke L3 ∥ R8 + C9 Zobel + C10 220µF + 8Ω Speaker */}
              <g {...bind('m3-choke')}>
                <line x1={554} y1={202} x2={610} y2={202} stroke="#D4D4D8" strokeWidth={1.8} />
                {/* L3 100µH RF Choke */}
                <path
                  d="M 610 174 L 626 174 C 626 162, 640 162, 640 174 C 640 162, 654 162, 654 174 C 654 162, 668 162, 668 174 C 668 162, 682 162, 682 174 L 698 174"
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth={2}
                />
                <text x={654} y={154} textAnchor="middle" className="font-mono text-[9.5px] font-bold" fill="#FCD34D">L3 · 100 µH</text>
                <line x1={610} y1={174} x2={610} y2={202} stroke="#D4D4D8" strokeWidth={1.7} />
                <line x1={698} y1={174} x2={698} y2={202} stroke="#D4D4D8" strokeWidth={1.7} />

                {/* R8 47 Ω parallel damping + C9 47 nF Zobel to GND */}
                <line x1={610} y1={202} x2={630} y2={202} stroke="#D4D4D8" strokeWidth={1.8} />
                <SymResistorH x={654} y={202} label="R8" val="47 Ω" highlight={hi('m3-choke')} />
                <line x1={678} y1={202} x2={754} y2={202} stroke="#D4D4D8" strokeWidth={1.8} />
                <line x1={714} y1={202} x2={714} y2={262} stroke="#D4D4D8" strokeWidth={1.7} />
                <SymCapV x={714} y={280} label="C9" val="47 nF" labelSide="right" highlight={hi('m3-choke')} />
                <line x1={714} y1={298} x2={714} y2={334} stroke="#D4D4D8" strokeWidth={1.7} />

                {/* C10 220µF Output Coupling */}
                <SymCapH x={772} y={202} label="C10" val="220 µF" polarized highlight={hi('m3-choke')} />
                <line x1={790} y1={202} x2={858} y2={202} stroke="#D4D4D8" strokeWidth={1.8} />

                {/* 8 Ω Moving-Coil Speaker */}
                <polyline points="858,202 858,224 858,224" fill="none" stroke="#D4D4D8" strokeWidth={1.8} />
                <rect x={850} y={224} width={16} height={34} fill="#09090B" stroke="#E4E4E7" strokeWidth={1.8} />
                <polygon points="866,224 892,208 892,274 866,258" fill="#121215" stroke="#E4E4E7" strokeWidth={1.8} />
                <polyline points="858,258 858,334 142,334" fill="none" stroke="#71717A" strokeWidth={1.8} />
                <text x={874} y={292} textAnchor="middle" className="font-mono text-[10px] font-bold" fill="#FAFAFA">LS1 · 8 Ω</text>
                <text x={874} y={304} textAnchor="middle" className="font-mono text-[8px]" fill="#A1A1AA">SPK OUT</text>
              </g>

              <SymGround x={492} y={334} />
            </g>
          )}

          {/* ============================================================== */}
          {/* M4 SCHEMATIC                                                   */}
          {/* ============================================================== */}
          {milestone === 'm4' && (
            <g data-schematic-circuit="true">
              {/* Dual-layer Live Signal Flow Pulse (LEVEL -> LM358 Zero-Subtractor -> v_M -> LM339 4-LED Ladder) */}
              <path
                data-signal-pulse="true"
                pathLength={1}
                d="M 278 270 L 424 270 L 498 252 L 664 252 L 664 128 L 734 120 L 794 120"
                fill="none"
                stroke="var(--accent-hex, #22C55E)"
                strokeWidth={2}
                strokeLinecap="round"
                pointerEvents="none"
                className="sch-signal-base"
              />
              <path
                data-signal-pulse="true"
                pathLength={1}
                d="M 278 270 L 424 270 L 498 252 L 664 252 L 664 128 L 734 120 L 794 120"
                fill="none"
                stroke="var(--accent-hex, #22C55E)"
                strokeWidth={2.6}
                strokeLinecap="round"
                pointerEvents="none"
                className="sch-signal-pulse"
              />
              <path
                data-signal-pulse="true"
                pathLength={1}
                d="M 278 270 L 424 270 L 498 252 L 664 252 L 664 308 L 734 300 L 794 300"
                fill="none"
                stroke="var(--accent-hex, #22C55E)"
                strokeWidth={1.8}
                strokeLinecap="round"
                pointerEvents="none"
                className="sch-signal-base"
              />
              <path
                data-signal-pulse="true"
                pathLength={1}
                d="M 278 270 L 424 270 L 498 252 L 664 252 L 664 308 L 734 300 L 794 300"
                fill="none"
                stroke="var(--accent-hex, #22C55E)"
                strokeWidth={2.2}
                strokeLinecap="round"
                pointerEvents="none"
                className="sch-signal-pulse-secondary"
              />

              {/* Top Unified 9 V Rail + J1/J2 + D1/D3/D4 + C15 Architecture Bar */}
              <g {...bind('m4-rail')}>
                <rect x={36} y={40} width={54} height={22} rx={3} fill="#121215" stroke="#22C55E" strokeWidth={1.3} />
                <text x={63} y={54.5} textAnchor="middle" className="font-mono text-[8.5px] font-bold" fill="#86EFAC">9V BUS</text>
                <line x1={90} y1={51} x2={132} y2={51} stroke="#22C55E" strokeWidth={2} />
                <SymDiodeH x={152} y={51} label="D4" val="PROT" highlight={hi('m4-rail')} color="#F59E0B" />
                <line x1={172} y1={51} x2={882} y2={51} stroke="#22C55E" strokeWidth={2} />
                <text x={190} y={42} className="font-mono text-[8.5px] font-bold" fill="#86EFAC">≈ 8.3 V POST-D4</text>

                {/* Modification Tags directly anchored to top bus */}
                <ModCalloutTag x={398} y={31} text="UNIFIED 9 V · J1 / J2 JUMPERS" tone="emerald" />
                <ModCalloutTag x={604} y={31} text="D1 / D3 / D4 ISOLATION · C15 220 µF" tone="amber" />
              </g>

              {/* Left Reference Branch: R9 (1k) -> Blue D5 (2.6V) + R10/RV3/R11 -> U2:A Buffer */}
              <g {...bind('m4-ref-mod')}>
                <line x1={88} y1={51} x2={88} y2={92} stroke="#D4D4D8" strokeWidth={1.7} />
                <SymResistorV x={88} y={116} label="R9" val="1 kΩ" labelSide="left" highlight={hi('m4-ref-mod')} />
                <line x1={88} y1={140} x2={88} y2={190} stroke="#D4D4D8" strokeWidth={1.7} />
                <SymLED x={88} y={208} label="D5" color="#38BDF8" vertical />
                <line x1={88} y1={224} x2={88} y2={358} stroke="#71717A" strokeWidth={1.7} />

                {/* Divider R10 (6.8k) -> RV3 (10k) -> R11 (10k MOD!) */}
                <line x1={88} y1={164} x2={172} y2={164} stroke="#38BDF8" strokeWidth={1.8} />
                <circle cx={88} cy={164} r={3} fill="#38BDF8" />
                <line x1={172} y1={164} x2={172} y2={166} stroke="#D4D4D8" strokeWidth={1.7} />
                <SymResistorV x={172} y={190} label="R10" val="6.8 kΩ" labelSide="right" highlight={hi('m4-ref-mod')} />
                <line x1={172} y1={214} x2={172} y2={224} stroke="#D4D4D8" strokeWidth={1.7} />
                <SymResistorV x={172} y={248} label="RV3" val="10 kΩ" labelSide="right" highlight={hi('m4-ref-mod')} />
                <line x1={172} y1={272} x2={172} y2={286} stroke="#D4D4D8" strokeWidth={1.7} />
                <SymResistorV x={172} y={310} label="R11" val="10 kΩ" labelSide="right" highlight={hi('m4-ref-mod')} accent="#22C55E" />
                <line x1={172} y1={334} x2={172} y2={358} stroke="#71717A" strokeWidth={1.7} />

                <ModCalloutTag x={88} y={252} text="D5 BLUE 2.6 V" tone="amber" />
                <ModCalloutTag x={96} y={318} text="R11: 15k → 10k" tone="emerald" />
              </g>

              {/* U2:A Unity-Gain Buffer -> V_Z */}
              <g {...bind('m4-vz')}>
                <polyline points="182,248 242,248 242,150 264,150" fill="none" stroke="#D4D4D8" strokeWidth={1.7} />
                <polygon points="178,248 186,244 186,252" fill="#D4D4D8" />
                <polygon
                  points="264,126 264,192 326,159"
                  fill="#09090B"
                  stroke={hi('m4-vz') ? '#22C55E' : '#E4E4E7'}
                  strokeWidth={hi('m4-vz') ? 2.2 : 1.7}
                />
                <text x={273} y={154} className="font-mono text-[11px] font-bold" fill="#FAFAFA">+</text>
                <text x={273} y={178} className="font-mono text-[12px] font-bold" fill="#A1A1AA">−</text>
                <text x={291} y={162} textAnchor="middle" className="font-mono text-[8.5px] font-bold" fill="#D4D4D8">U2:A</text>
                {/* Unity feedback loop */}
                <polyline points="326,159 342,159 342,202 252,202 252,174 264,174" fill="none" stroke="#D4D4D8" strokeWidth={1.5} />
                <TestPointDot x={342} y={159} label="VZ" sub="0.97–1.94 V" color="#22C55E" position="top" active={hi('m4-vz')} />
              </g>

              {/* LEVEL Input + R13 100k + C14 1µF Smoother */}
              <g {...bind('m4-level')}>
                <TestPointDot x={278} y={270} label="LEVEL" sub="FROM M2" color="#F97316" position="bottom" active={hi('m4-level')} />
                <line x1={278} y1={270} x2={312} y2={270} stroke="#D4D4D8" strokeWidth={1.8} />
                <SymResistorH x={336} y={270} label="R13" val="100 kΩ" highlight={hi('m4-level')} />
                <line x1={360} y1={270} x2={424} y2={270} stroke="#D4D4D8" strokeWidth={1.8} />
                <line x1={386} y1={270} x2={386} y2={300} stroke="#D4D4D8" strokeWidth={1.6} />
                <SymCapV x={386} y={318} label="C14" val="1 µF (0.1s)" polarized labelSide="left" highlight={hi('m4-level')} />
                <line x1={386} y1={336} x2={386} y2={358} stroke="#71717A" strokeWidth={1.6} />
              </g>

              {/* U2:B Difference Amplifier (v_M = 11*LEVEL - 10*V_Z) */}
              <g {...bind('m4-vm')}>
                {/* R12 10k from V_Z to U2:B (-) */}
                <polyline points="342,159 342,234 360,234" fill="none" stroke="#D4D4D8" strokeWidth={1.6} />
                <SymResistorH x={384} y={234} label="R12" val="10 kΩ" highlight={hi('m4-vm')} />
                <line x1={408} y1={234} x2={424} y2={234} stroke="#D4D4D8" strokeWidth={1.6} />
                {/* R14 100k feedback */}
                <polyline points="416,234 416,184 446,184" fill="none" stroke="#D4D4D8" strokeWidth={1.5} />
                <SymResistorH x={470} y={184} label="R14" val="100 kΩ" highlight={hi('m4-vm')} />
                <polyline points="494,184 522,184 522,252" fill="none" stroke="#D4D4D8" strokeWidth={1.5} />

                <polygon
                  points="424,218 424,286 498,252"
                  fill="#09090B"
                  stroke={hi('m4-vm') ? '#22C55E' : '#E4E4E7'}
                  strokeWidth={hi('m4-vm') ? 2.2 : 1.8}
                />
                <text x={433} y={274} className="font-mono text-[11px] font-bold" fill="#FAFAFA">+</text>
                <text x={433} y={238} className="font-mono text-[12px] font-bold" fill="#A1A1AA">−</text>
                <text x={456} y={252} textAnchor="middle" className="font-mono text-[9px] font-bold" fill="#FAFAFA">U2:B</text>
                <text x={456} y={263} textAnchor="middle" className="font-mono text-[7.5px]" fill="#A1A1AA">LM358</text>
                <line x1={498} y1={252} x2={664} y2={252} stroke="#22C55E" strokeWidth={2} />
                <TestPointDot x={562} y={252} label="vM (PIN 7)" sub="11L − 10VZ" color="#22C55E" position="bottom" active={hi('m4-vm')} />
              </g>

              {/* Right 5-Resistor Threshold Ladder + LM339 Quad Comparator + D6–D9 Color Bar */}
              <g {...bind('m4-ladder')}>
                {/* Ladder vertical spine at x=620 with continuous inter-resistor junctions */}
                <line x1={620} y1={51} x2={620} y2={60} stroke="#D4D4D8" strokeWidth={1.6} />
                <SymResistorV x={620} y={84} label="R15" val="68k" labelSide="left" highlight={hi('m4-ladder')} />
                <line x1={620} y1={108} x2={620} y2={120} stroke="#D4D4D8" strokeWidth={1.6} />
                <SymResistorV x={620} y={144} label="R19" val="39k" labelSide="left" highlight={hi('m4-ladder')} />
                <line x1={620} y1={168} x2={620} y2={180} stroke="#D4D4D8" strokeWidth={1.6} />
                <SymResistorV x={620} y={204} label="R16" val="22k" labelSide="left" highlight={hi('m4-ladder')} />
                <line x1={620} y1={228} x2={620} y2={240} stroke="#D4D4D8" strokeWidth={1.6} />
                <SymResistorV x={620} y={264} label="R17" val="10k" labelSide="left" highlight={hi('m4-ladder')} />
                <line x1={620} y1={288} x2={620} y2={300} stroke="#D4D4D8" strokeWidth={1.6} />
                <SymResistorV x={620} y={324} label="R18" val="10k" labelSide="left" highlight={hi('m4-ladder')} />
                <line x1={620} y1={348} x2={620} y2={358} stroke="#71717A" strokeWidth={1.6} />

                {/* Shared v_M vertical bus into all four LM339 (-) inputs at x=664 */}
                <line x1={664} y1={128} x2={664} y2={308} stroke="#22C55E" strokeWidth={1.7} />

                {/* Right V+ LED anode feed bus at x=882 */}
                <line x1={882} y1={51} x2={882} y2={300} stroke="#22C55E" strokeWidth={1.8} />

                {/* 4 Comparator Rows cleanly tapped on exact inter-resistor junctions: T4=114, T3=174, T2=234, T1=294 */}
                {[
                  { y: 120, tapY: 114, tap: 'T4 4.51V', unit: 'U3:B', led: 'D9 GRN', color: '#22C55E', res: 'R20' },
                  { y: 180, tapY: 174, tap: 'T3 2.34V', unit: 'U3:A', led: 'D8 YEL', color: '#EAB308', res: 'R21' },
                  { y: 240, tapY: 234, tap: 'T2 1.11V', unit: 'U3:C', led: 'D7 ORN', color: '#F97316', res: 'R22' },
                  { y: 300, tapY: 294, tap: 'T1 0.56V', unit: 'U3:D', led: 'D6 RED', color: '#EF4444', res: 'R23' },
                ].map((row) => (
                  <g key={row.tap}>
                    {/* Tap from ladder junction to comparator (+) */}
                    <circle cx={620} cy={row.tapY} r={2.8} fill="#D4D4D8" />
                    <line x1={620} y1={row.tapY} x2={684} y2={row.tapY} stroke="#D4D4D8" strokeWidth={1.5} />
                    <text x={652} y={row.tapY - 5} textAnchor="middle" className="font-mono text-[7.5px] font-bold" fill="#D4D4D8">
                      {row.tap}
                    </text>
                    {/* v_M bus into comparator (-) */}
                    <circle cx={664} cy={row.y + 8} r={2.4} fill="#22C55E" />
                    <line x1={664} y1={row.y + 8} x2={684} y2={row.y + 8} stroke="#22C55E" strokeWidth={1.5} />
                    {/* LM339 comparator triangle */}
                    <polygon
                      points={`684,${row.y - 18} 684,${row.y + 18} 734,${row.y}`}
                      fill="#09090B"
                      stroke={hi('m4-ladder') ? row.color : '#D4D4D8'}
                      strokeWidth={1.6}
                    />
                    <text x={691} y={row.y - 3} className="font-mono text-[9px] font-bold" fill="#FAFAFA">+</text>
                    <text x={691} y={row.y + 11} className="font-mono text-[10px] font-bold" fill="#A1A1AA">−</text>
                    <text x={709} y={row.y + 3} textAnchor="middle" className="font-mono text-[7.5px] font-bold" fill="#D4D4D8">{row.unit}</text>
                    {/* Output -> LED -> 1k -> V+ */}
                    <line x1={734} y1={row.y} x2={758} y2={row.y} stroke={row.color} strokeWidth={1.6} />
                    <SymLED x={776} y={row.y} label={row.led} color={row.color} />
                    <line x1={794} y1={row.y} x2={812} y2={row.y} stroke="#D4D4D8" strokeWidth={1.5} />
                    <SymResistorH x={836} y={row.y} label={row.res} val="1k" />
                    <line x1={860} y1={row.y} x2={882} y2={row.y} stroke="#22C55E" strokeWidth={1.6} />
                  </g>
                ))}
              </g>

              {/* Continuous Ground Bus */}
              <line x1={88} y1={358} x2={620} y2={358} stroke="#71717A" strokeWidth={1.8} />
              <SymGround x={352} y={358} />
            </g>
          )}
        </svg>

        {/* Floating Zero-Layout-Shift HUD Tooltip Overlay */}
        <div
          aria-live="polite"
          className={`pointer-events-none absolute bottom-3 left-3 z-20 max-w-[360px] rounded-lg border border-white/[0.10] bg-[#09090B]/92 px-3 py-2 backdrop-blur-md transition-opacity duration-150 ${
            activeNode ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {activeNode && (
            <div className="space-y-1">
              <span className="font-mono text-[11px] font-semibold text-[#FAFAFA]">
                {activeNode.label}
              </span>
              <p className="font-mono text-[11px] text-[#A1A1AA]">
                {activeNode.designators}
              </p>
              <p className="text-xs leading-snug text-[#A1A1AA]">
                {activeNode.expectedBehavior}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
