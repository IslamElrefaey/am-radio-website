import React, { useCallback, useEffect, useLayoutEffect, useRef, useState, type JSX } from 'react';
import { RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';

export type FullSchematicZone = 'all' | 'm1' | 'm2' | 'm3' | 'm4';

export interface FullRadioSchematicProps {
  className?: string;
  heightClass?: string;
}

interface ComponentTooltipInfo {
  id: string;
  zone: Exclude<FullSchematicZone, 'all'>;
  designator: string;
  name: string;
  detail: string;
  badge?: string;
}

const ZONE_META: Record<
  Exclude<FullSchematicZone, 'all'>,
  { label: string; title: string; color: string; x: number; y: number; w: number; h: number }
> = {
  m1: {
    label: 'M1',
    title: 'M1 · LC TANK & TUNER',
    color: '#EF4444',
    x: 22,
    y: 24,
    w: 236,
    h: 348,
  },
  m2: {
    label: 'M2',
    title: 'M2 · RF AMPLIFIER & DETECTOR',
    color: '#F97316',
    x: 272,
    y: 24,
    w: 564,
    h: 348,
  },
  m3: {
    label: 'M3',
    title: 'M3 · LM386 AUDIO POWER STAGE',
    color: '#EAB308',
    x: 850,
    y: 24,
    w: 688,
    h: 348,
  },
  m4: {
    label: 'M4',
    title: 'M4 · 4-LED SIGNAL METER & UNIFIED 9 V BUS',
    color: '#22C55E',
    x: 22,
    y: 388,
    w: 1516,
    h: 348,
  },
};

const TOOLTIPS: Record<string, ComponentTooltipInfo> = {
  'l1-l2': {
    id: 'l1-l2',
    zone: 'm1',
    designator: 'L1 / L2 · VC1',
    name: '3-Wire Ferrite Tank & Tuning Cap',
    detail: '75T L1 main tank + 6T L2 coupling link + VC1 (20–280 pF) sweeping 531–1602 kHz into RV1.',
  },
  'd1-rail': {
    id: 'd1-rail',
    zone: 'm2',
    designator: 'D1 · R1 · C1/C2',
    name: 'M2 Reverse Protection & RC Filter',
    detail: 'D1 protection diode + R1 (220 Ω) + C2 (10 µF) ∥ C1 (100 nF) decouple the RF amplifier rail.',
    badge: 'PROTECTION',
  },
  'q1-q2': {
    id: 'q1-q2',
    zone: 'm2',
    designator: 'Q1, Q2 (2N3904)',
    name: 'Two-Stage Common-Emitter RF Amp',
    detail: 'Self-biased R2/R4 = 2 kΩ, R3/R5 = 100 kΩ with C3/C4 = 10 nF coupling; TP2 monitors amplified RF.',
  },
  'd2-det': {
    id: 'd2-det',
    zone: 'm2',
    designator: 'D2 · TP3/LEVEL · OUT',
    name: 'Biased 1N4148 Envelope Detector',
    detail: 'R6 (15 kΩ) ∥ C5 (3.3 nF) extracts DC LEVEL for M4 while C6 (1 µF) AC-couples audio to OUT.',
  },
  'd3-c15': {
    id: 'd3-c15',
    zone: 'm3',
    designator: 'D3 + C15 (220 µF)',
    name: 'Added Audio Protection & Reservoir',
    detail: 'Added D3 isolates the M3 rail; added C15 (220 µF ∥ C11 0.1 µF) on LM386 Pin 6 stops motorboating.',
    badge: 'CUSTOM MOD',
  },
  'u1-lm386': {
    id: 'u1-lm386',
    zone: 'm3',
    designator: 'U1 · LM386N-1',
    name: 'Audio Power Amp (Gain = 200)',
    detail: 'RV2 (10 kΩ) + R7/C7/C8 7.2 kHz LPF; C12 (10 µF pins 1–8) sets 46 dB gain; C13 bypasses Pin 7.',
  },
  'l3-spk': {
    id: 'l3-spk',
    zone: 'm3',
    designator: 'L3 · R8/C9 · C10 · LS1',
    name: '100 µH RF Choke, Zobel & 8 Ω Speaker',
    detail: 'L3 (100 µH) ∥ R8 (47 Ω) + C9 (47 nF) blocks RF feedback; C10 (220 µF) blocks DC to LS1.',
  },
  'd4-jumpers': {
    id: 'd4-jumpers',
    zone: 'm4',
    designator: 'D4 + J1 / J2',
    name: 'Unified 9 V Bus & Isolation Jumpers',
    detail: 'D4 protects M4 (~8.3 V post-D4) while removable J1 & J2 headers unify or isolate M2/M3/M4 rails.',
    badge: 'CUSTOM MOD',
  },
  'd5-r11': {
    id: 'd5-r11',
    zone: 'm4',
    designator: 'D5 Blue (2.6 V) + R11 = 10 kΩ',
    name: 'Modified Blue Zero Reference (+71% Range)',
    detail: 'Lowering R11 from 15 kΩ to 10 kΩ restores V_Z ∈ [0.97, 1.94] V and expands zeroable LEVEL to [0.90, 1.78] V.',
    badge: 'CUSTOM MOD',
  },
  'u2-lm358': {
    id: 'u2-lm358',
    zone: 'm4',
    designator: 'U2:A / U2:B (LM358)',
    name: 'V_Z Buffer & 11× Difference Amp',
    detail: 'U2:A buffers RV3 (V_Z); R13 (100 kΩ) + C14 (1 µF) smooths LEVEL (τ = 0.1 s); v_M = 11·LEVEL − 10·V_Z.',
  },
  'u3-ladder': {
    id: 'u3-ladder',
    zone: 'm4',
    designator: 'U3 (LM339) · D6–D9',
    name: '5-Resistor Ladder & 4-LED Signal Meter',
    detail: 'R15–R19 (68k/39k/22k/10k/10k) sets 9 V taps T1–T4 (0.56–4.51 V) driving Red, Orange, Yellow & Green LEDs.',
  },
};

const MIN_SCALE = 0.75;
const MAX_SCALE = 3.5;

const clampScale = (v: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, v));

// Crisp vector schematic symbol helpers
function ResH({ x, y, label, val, stroke = '#D4D4D8', accentLabel }: { x: number; y: number; label: string; val: string; stroke?: string; accentLabel?: string }) {
  return (
    <g>
      <path
        d={`M ${x - 22} ${y} L ${x - 15} ${y} L ${x - 12} ${y - 5.5} L ${x - 6} ${y + 5.5} L ${x} ${y - 5.5} L ${x + 6} ${y + 5.5} L ${x + 12} ${y - 5.5} L ${x + 15} ${y} L ${x + 22} ${y}`}
        fill="none"
        stroke={stroke}
        strokeWidth={1.65}
        strokeLinejoin="round"
      />
      <text x={x} y={y - 10} textAnchor="middle" className="font-mono text-[9.5px] font-bold" fill={accentLabel ?? '#FAFAFA'}>
        {label}
      </text>
      <text x={x} y={y + 15.5} textAnchor="middle" className="font-mono text-[8.5px]" fill="#A1A1AA">
        {val}
      </text>
    </g>
  );
}

function ResV({
  x,
  y,
  label,
  val,
  side = 'right',
  stroke = '#D4D4D8',
  accentLabel,
}: {
  x: number;
  y: number;
  label: string;
  val: string;
  side?: 'left' | 'right';
  stroke?: string;
  accentLabel?: string;
}) {
  const tx = side === 'right' ? x + 11 : x - 11;
  const anchor = side === 'right' ? 'start' : 'end';
  return (
    <g>
      <path
        d={`M ${x} ${y - 22} L ${x} ${y - 15} L ${x + 5.5} ${y - 12} L ${x - 5.5} ${y - 6} L ${x + 5.5} ${y} L ${x - 5.5} ${y + 6} L ${x + 5.5} ${y + 12} L ${x} ${y + 15} L ${x} ${y + 22}`}
        fill="none"
        stroke={stroke}
        strokeWidth={1.65}
        strokeLinejoin="round"
      />
      <text x={tx} y={y - 2} textAnchor={anchor} className="font-mono text-[9.5px] font-bold" fill={accentLabel ?? '#FAFAFA'}>
        {label}
      </text>
      <text x={tx} y={y + 10} textAnchor={anchor} className="font-mono text-[8.5px]" fill="#A1A1AA">
        {val}
      </text>
    </g>
  );
}

function CapH({ x, y, label, val, pol = false, stroke = '#D4D4D8' }: { x: number; y: number; label: string; val: string; pol?: boolean; stroke?: string }) {
  return (
    <g>
      <line x1={x - 16} y1={y} x2={x - 3.5} y2={y} stroke={stroke} strokeWidth={1.65} />
      <line x1={x + 3.5} y1={y} x2={x + 16} y2={y} stroke={stroke} strokeWidth={1.65} />
      <line x1={x - 3.5} y1={y - 10} x2={x - 3.5} y2={y + 10} stroke={stroke} strokeWidth={2.1} />
      {pol ? (
        <path d={`M ${x + 5.5} ${y - 10} Q ${x + 1.5} ${y} ${x + 5.5} ${y + 10}`} fill="none" stroke={stroke} strokeWidth={2.1} />
      ) : (
        <line x1={x + 3.5} y1={y - 10} x2={x + 3.5} y2={y + 10} stroke={stroke} strokeWidth={2.1} />
      )}
      <text x={x} y={y - 14} textAnchor="middle" className="font-mono text-[9.5px] font-bold" fill="#FAFAFA">{label}</text>
      <text x={x} y={y + 20} textAnchor="middle" className="font-mono text-[8.5px]" fill="#A1A1AA">{val}</text>
    </g>
  );
}

function CapV({
  x,
  y,
  label,
  val,
  pol = false,
  side = 'right',
  stroke = '#D4D4D8',
  accentLabel,
}: {
  x: number;
  y: number;
  label: string;
  val: string;
  pol?: boolean;
  side?: 'left' | 'right';
  stroke?: string;
  accentLabel?: string;
}) {
  const tx = side === 'right' ? x + 14 : x - 14;
  const anchor = side === 'right' ? 'start' : 'end';
  return (
    <g>
      <line x1={x} y1={y - 16} x2={x} y2={y - 3.5} stroke={stroke} strokeWidth={1.65} />
      <line x1={x} y1={y + 3.5} x2={x} y2={y + 16} stroke={stroke} strokeWidth={1.65} />
      <line x1={x - 10} y1={y - 3.5} x2={x + 10} y2={y - 3.5} stroke={stroke} strokeWidth={2.1} />
      {pol ? (
        <path d={`M ${x - 10} ${y + 5.5} Q ${x} ${y + 1.5} ${x + 10} ${y + 5.5}`} fill="none" stroke={stroke} strokeWidth={2.1} />
      ) : (
        <line x1={x - 10} y1={y + 3.5} x2={x + 10} y2={y + 3.5} stroke={stroke} strokeWidth={2.1} />
      )}
      <text x={tx} y={y - 2} textAnchor={anchor} className="font-mono text-[9.5px] font-bold" fill={accentLabel ?? '#FAFAFA'}>{label}</text>
      <text x={tx} y={y + 10} textAnchor={anchor} className="font-mono text-[8.5px]" fill="#A1A1AA">{val}</text>
    </g>
  );
}

function DiodeH({ x, y, label, val, stroke = '#D4D4D8', accentLabel }: { x: number; y: number; label: string; val?: string; stroke?: string; accentLabel?: string }) {
  return (
    <g>
      <line x1={x - 18} y1={y} x2={x + 18} y2={y} stroke={stroke} strokeWidth={1.65} />
      <polygon points={`${x - 7},${y - 7} ${x - 7},${y + 7} ${x + 7},${y}`} fill="#09090B" stroke={stroke} strokeWidth={1.7} />
      <line x1={x + 7} y1={y - 8} x2={x + 7} y2={y + 8} stroke={stroke} strokeWidth={2} />
      <text x={x} y={y - 12} textAnchor="middle" className="font-mono text-[9.5px] font-bold" fill={accentLabel ?? '#FAFAFA'}>{label}</text>
      {val && <text x={x} y={y + 18} textAnchor="middle" className="font-mono text-[8px]" fill="#A1A1AA">{val}</text>}
    </g>
  );
}

function Gnd({ x, y }: { x: number; y: number }) {
  return (
    <g stroke="#71717A" strokeWidth={1.6} strokeLinecap="round">
      <line x1={x} y1={y} x2={x} y2={y + 7} />
      <line x1={x - 9} y1={y + 7} x2={x + 9} y2={y + 7} />
      <line x1={x - 5.5} y1={y + 11.5} x2={x + 5.5} y2={y + 11.5} />
      <line x1={x - 2} y1={y + 16} x2={x + 2} y2={y + 16} />
    </g>
  );
}

function HeaderPinBox({ x, y, label, pins = 2, accent = '#A1A1AA' }: { x: number; y: number; label: string; pins?: 2 | 3; accent?: string }) {
  const w = pins === 3 ? 42 : 34;
  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect x={-w / 2} y={-10} width={w} height={20} rx={3} fill="#121215" stroke={accent} strokeWidth={1.2} />
      {Array.from({ length: pins }).map((_, idx) => {
        const px = pins === 3 ? -12 + idx * 12 : -7 + idx * 14;
        return <circle key={idx} cx={px} cy={0} r={2.4} fill="#09090B" stroke="#D4D4D8" strokeWidth={1.2} />;
      })}
      <text x={0} y={-14} textAnchor="middle" className="font-mono text-[8.5px] font-bold" fill="#FAFAFA">
        {label}
      </text>
    </g>
  );
}

function NpnTransistor({ x, y, label }: { x: number; y: number; label: string }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <circle cx={2} cy={0} r={17} fill="#09090B" stroke="#E4E4E7" strokeWidth={1.35} />
      <line x1={-19} y1={0} x2={-5} y2={0} stroke="#E4E4E7" strokeWidth={1.7} />
      <line x1={-5} y1={-10} x2={-5} y2={10} stroke="#E4E4E7" strokeWidth={2.3} />
      <line x1={-5} y1={-4.5} x2={9} y2={-15} stroke="#E4E4E7" strokeWidth={1.7} />
      <line x1={9} y1={-15} x2={9} y2={-24} stroke="#E4E4E7" strokeWidth={1.7} />
      <line x1={-5} y1={4.5} x2={9} y2={15} stroke="#E4E4E7" strokeWidth={1.7} />
      <polygon points="8,14 2.5,14 5.5,9.5" fill="#E4E4E7" />
      <line x1={9} y1={15} x2={9} y2={24} stroke="#E4E4E7" strokeWidth={1.7} />
      <text x={23} y={-2} className="font-mono text-[9.5px] font-bold" fill="#FAFAFA">{label}</text>
      <text x={23} y={9.5} className="font-mono text-[8px]" fill="#A1A1AA">2N3904</text>
    </g>
  );
}

function LedSym({ x, y, label, color, vertical = false }: { x: number; y: number; label: string; color: string; vertical?: boolean }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      {vertical ? (
        <>
          <line x1={0} y1={-15} x2={0} y2={15} stroke={color} strokeWidth={1.7} />
          <polygon points="-6.5,-6.5 6.5,-6.5 0,6.5" fill={color} fillOpacity={0.28} stroke={color} strokeWidth={1.6} />
          <line x1={-7.5} y1={6.5} x2={7.5} y2={6.5} stroke={color} strokeWidth={2} />
          <path d="M 9 -2 L 15 -7 M 12 -7 L 15 -7 L 14 -4" fill="none" stroke={color} strokeWidth={1.2} />
          <path d="M 9 3 L 15 -2 M 12 -2 L 15 -2 L 14 1" fill="none" stroke={color} strokeWidth={1.2} />
          <text x={-12} y={3} textAnchor="end" className="font-mono text-[9.5px] font-bold" fill={color}>{label}</text>
        </>
      ) : (
        <>
          <line x1={-16} y1={0} x2={16} y2={0} stroke={color} strokeWidth={1.65} />
          <polygon points="6.5,-6.5 6.5,6.5 -6.5,0" fill={color} fillOpacity={0.28} stroke={color} strokeWidth={1.6} />
          <line x1={-6.5} y1={-7.5} x2={-6.5} y2={7.5} stroke={color} strokeWidth={2} />
          <path d="M -2 -9 L -7 -15 M -4 -15 L -7 -15 L -7 -12" fill="none" stroke={color} strokeWidth={1.2} />
          <path d="M 4 -9 L -1 -15 M 2 -15 L -1 -15 L -1 -12" fill="none" stroke={color} strokeWidth={1.2} />
          <text x={0} y={16.5} textAnchor="middle" className="font-mono text-[8.5px] font-bold" fill={color}>{label}</text>
        </>
      )}
    </g>
  );
}

function NodeTag({ x, y, label, color }: { x: number; y: number; label: string; color: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={4.5} fill="#09090B" stroke={color} strokeWidth={1.8} />
      <circle cx={x} cy={y} r={1.8} fill={color} />
      <rect x={x - 22} y={y - 24} width={44} height={15} rx={3} fill="#09090B" stroke={color} strokeWidth={1} />
      <text x={x} y={y - 13.5} textAnchor="middle" className="font-mono text-[8.5px] font-bold" fill="#FAFAFA">{label}</text>
    </g>
  );
}

export function FullRadioSchematic({
  className = '',
  heightClass = 'h-[420px]',
}: FullRadioSchematicProps): JSX.Element {
  const [activeZone, setActiveZone] = useState<FullSchematicZone>('all');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isInView, setIsInView] = useState(true);

  const viewportRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  // Pause CSS signal-pulse animations whenever full schematic scrolls off-screen
  useEffect(() => {
    const el = viewportRef.current;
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

      const norm = Math.max(0, Math.min(1, xStart / 1560));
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
  }, []);
  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({ active: false, pointerId: -1, startX: 0, startY: 0, origX: 0, origY: 0 });

  const handleReset = useCallback(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  const handleZoomIn = useCallback(() => {
    setScale((prev) => clampScale(Number((prev * 1.25).toFixed(3))));
  }, []);

  const handleZoomOut = useCallback(() => {
    setScale((prev) => {
      const next = clampScale(Number((prev / 1.25).toFixed(3)));
      if (next <= 1) setOffset({ x: 0, y: 0 });
      return next;
    });
  }, []);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const cx = e.clientX - rect.left - rect.width / 2;
      const cy = e.clientY - rect.top - rect.height / 2;
      const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
      setScale((prevScale) => {
        const nextScale = clampScale(prevScale * factor);
        const ratio = nextScale / prevScale;
        if (nextScale <= 1) {
          setOffset({ x: 0, y: 0 });
        } else if (ratio !== 1) {
          setOffset((prev) => ({
            x: cx - (cx - prev.x) * ratio,
            y: cy - (cy - prev.y) * ratio,
          }));
        }
        return nextScale;
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!isDragging && Math.hypot(dx, dy) > 4) {
      setIsDragging(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore synthetic events
      }
    }
    if (isDragging || Math.hypot(dx, dy) > 4) {
      setOffset({ x: d.origX + dx, y: d.origY + dy });
    }
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    d.active = false;
    setIsDragging(false);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
  };

  const zoneOpacity = (z: Exclude<FullSchematicZone, 'all'>) =>
    activeZone === 'all' || activeZone === z ? 1 : 0.25;

  const zoneFillOpacity = (z: Exclude<FullSchematicZone, 'all'>) =>
    activeZone === z ? 0.1 : 0.055;

  const zoneStrokeOpacity = (z: Exclude<FullSchematicZone, 'all'>) =>
    activeZone === z ? 0.85 : 0.36;

  const toggleZone = (z: Exclude<FullSchematicZone, 'all'>) => {
    setActiveZone((prev) => (prev === z ? 'all' : z));
  };

  const bindHover = (id: string) => ({
    'data-part-id': id,
    style: { cursor: 'pointer' },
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
    const zoneId = (e.target as Element | null)?.closest<SVGGElement>(
      '[data-zone-id]',
    )?.dataset.zoneId as Exclude<FullSchematicZone, 'all'> | undefined;
    if (zoneId) toggleZone(zoneId);
  };

  const activeTip = hoveredId ? TOOLTIPS[hoveredId] ?? null : null;

  return (
    <div className={`flex flex-col overflow-hidden bg-[#09090B] ${className}`}>
      {/* Slim Monochrome Stage Filter & Zoom Control Strip */}
      <div className="flex min-h-[42px] shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[#09090B] px-4 py-1.5">
        {/* Left: Clean Borderless Stage Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter schematic milestone zone"
          className="flex flex-wrap items-center gap-x-4 gap-y-1"
        >
          {(
            [
              { id: 'all', label: 'All Stages', color: '#FAFAFA' },
              { id: 'm1', label: 'M1', color: '#EF4444' },
              { id: 'm2', label: 'M2', color: '#F97316' },
              { id: 'm3', label: 'M3', color: '#EAB308' },
              { id: 'm4', label: 'M4', color: '#22C55E' },
            ] as const
          ).map((tab) => {
            const selected = activeZone === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveZone(tab.id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 bg-transparent pb-0.5 font-mono text-xs transition-colors ${
                  selected
                    ? 'font-medium text-[#FAFAFA]'
                    : 'text-[#71717A] hover:text-[#FAFAFA]'
                }`}
                style={{
                  borderBottom: selected
                    ? `1px solid ${tab.color}`
                    : '1px solid transparent',
                }}
              >
                {tab.id !== 'all' && (
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{
                      backgroundColor: tab.color,
                      opacity: selected || activeZone === 'all' ? 1 : 0.45,
                    }}
                  />
                )}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right: Crisp Zoom Controls (+ / - / Reset) */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={scale <= MIN_SCALE}
            aria-label="Zoom out schematic"
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/[0.10] bg-[#0C0C0E] text-[#E4E4E7] transition-colors hover:border-white/25 hover:bg-[#16161A] disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-[44px] text-center font-mono text-xs tabular-nums text-[#A1A1AA]">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={handleZoomIn}
            disabled={scale >= MAX_SCALE}
            aria-label="Zoom in schematic"
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/[0.10] bg-[#0C0C0E] text-[#E4E4E7] transition-colors hover:border-white/25 hover:bg-[#16161A] disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            disabled={scale === 1 && offset.x === 0 && offset.y === 0}
            aria-label="Reset schematic zoom and pan"
            className="ml-1 inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-white/[0.10] bg-[#0C0C0E] px-2 font-mono text-xs text-[#A1A1AA] transition-colors hover:border-white/25 hover:bg-[#16161A] hover:text-[#FAFAFA] disabled:cursor-not-allowed disabled:opacity-35"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Interactive Zoomable & Pannable Vector SVG Viewport */}
      <div
        ref={viewportRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onDoubleClick={() => {
          if (scale > 1.05) {
            handleReset();
          } else {
            setScale(2);
            setOffset({ x: 0, y: 0 });
          }
        }}
        className={`relative flex-1 min-h-0 overflow-hidden bg-[#000000] select-none ${heightClass} ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div
          className="flex h-full w-full items-center justify-center p-2 sm:p-4"
          style={{
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
            transformOrigin: 'center center',
            transition: isDragging ? 'none' : 'transform 120ms cubic-bezier(0.16, 1, 0.3, 1)',
            willChange: 'transform',
          }}
        >
          <svg
            ref={svgRef}
            viewBox="0 0 1560 760"
            preserveAspectRatio="xMidYMid meet"
            data-in-view={isInView ? 'true' : 'false'}
            data-schematic-active={hoveredId || activeZone !== 'all' ? 'true' : undefined}
            onMouseOver={handleSvgMouseOver}
            onMouseLeave={handleSvgMouseLeave}
            onClick={handleSvgClick}
            className="h-full w-full max-h-full max-w-full"
            role="img"
            aria-label="Complete interactive vector schematic of Team 23 Unified 9V AM Radio combining M1, M2, M3, and M4"
          >
            {/* Pure OLED Carbon Grid */}
            <rect x={0} y={0} width={1560} height={760} fill="#000000" />
            <g stroke="rgba(255,255,255,0.032)" strokeWidth={1}>
              {Array.from({ length: 40 }).map((_, i) => (
                <line key={`fv-${i}`} x1={i * 40} y1={0} x2={i * 40} y2={760} />
              ))}
              {Array.from({ length: 20 }).map((_, i) => (
                <line key={`fh-${i}`} x1={0} y1={i * 40} x2={1560} y2={i * 40} />
              ))}
            </g>

            {/* 4 Translucent Milestone Zone Highlight Rectangles */}
            {(['m1', 'm2', 'm3', 'm4'] as const).map((zKey) => {
              const z = ZONE_META[zKey];
              return (
                <g
                  key={zKey}
                  data-zone-id={zKey}
                  opacity={zoneOpacity(zKey)}
                  style={{ transition: 'opacity 200ms ease', cursor: 'pointer' }}
                >
                  <rect
                    x={z.x}
                    y={z.y}
                    width={z.w}
                    height={z.h}
                    rx={12}
                    fill={z.color}
                    fillOpacity={zoneFillOpacity(zKey)}
                    stroke={z.color}
                    strokeOpacity={zoneStrokeOpacity(zKey)}
                    strokeWidth={activeZone === zKey ? 1.8 : 1.15}
                    strokeDasharray={activeZone === zKey ? undefined : '6 4'}
                  />
                  {/* Crisp Corner Stage Title Badge Inside SVG */}
                  <rect
                    x={z.x + 12}
                    y={z.y + 10}
                    width={z.title.length * 6.3 + 22}
                    height={20}
                    rx={5}
                    fill="#09090B"
                    stroke={z.color}
                    strokeOpacity={0.55}
                    strokeWidth={1}
                  />
                  <circle cx={z.x + 22} cy={z.y + 20} r={3} fill={z.color} />
                  <text
                    x={z.x + 31}
                    y={z.y + 23.5}
                    className="font-mono text-[9.5px] font-bold tracking-wider"
                    fill="#FAFAFA"
                  >
                    {z.title}
                  </text>
                </g>
              );
            })}

            {/* Circuit Net Container (Phase 5 trace draw-on + Phase 6 live signal flow pulse) */}
            <g data-schematic-circuit="true">
              {/* Inter-Stage Bus Connections (M1->M2, M2 OUT->M3 IN, M2 LEVEL->M4 LEVEL, M4 9V Bus->M2/M3) */}
              <g stroke="#71717A" strokeWidth={1.4} fill="none" strokeDasharray="4 3" opacity={activeZone === 'all' ? 0.75 : 0.25}>
                {/* M2 OUT (804, 198) -> M3 IN (884, 198) */}
                <line x1={822} y1={198} x2={876} y2={198} stroke="#EAB308" />
                {/* M2 LEVEL/TP3 (724, 198) -> drops cleanly into M4 LEVEL header (544, 520) */}
                <polyline points="724,198 724,380 544,380 544,504" stroke="#22C55E" />
                {/* Unified 9V J1/J2 (254, 466) -> feeds M2 BATT & M3 VCC */}
                <polyline points="254,446 254,378 308,378 308,96" stroke="#22C55E" />
                <polyline points="298,446 298,384 892,384 892,96" stroke="#22C55E" />
              </g>

              {/* Dual-layer Live Signal Flow Pulse (M1 Tank -> M2 RF -> M3 Audio Speaker + M4 Meter Chain) */}
              <path
                data-signal-pulse="true"
                pathLength={1}
                d="M 72 136 L 116 136 L 116 162 L 214 162 L 214 220 L 477 220 L 477 194 L 522 194 L 522 220 L 610 220 L 610 198 L 805 198 L 944 198 L 944 234 L 1156 234 L 1246 222 L 1488 222"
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
                d="M 72 136 L 116 136 L 116 162 L 214 162 L 214 220 L 477 220 L 477 194 L 522 194 L 522 220 L 610 220 L 610 198 L 805 198 L 944 198 L 944 234 L 1156 234 L 1246 222 L 1488 222"
                fill="none"
                stroke="var(--accent-hex, #22C55E)"
                strokeWidth={2.8}
                strokeLinecap="round"
                pointerEvents="none"
                className="sch-signal-pulse"
              />
              <path
                data-signal-pulse="true"
                pathLength={1}
                d="M 724 198 L 724 380 L 544 380 L 544 610 L 690 610 L 756 582 L 1064 582 L 1064 514 L 1148 506 L 1258 506"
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
                d="M 724 198 L 724 380 L 544 380 L 544 610 L 690 610 L 756 582 L 1064 582 L 1064 514 L 1148 506 L 1258 506"
                fill="none"
                stroke="var(--accent-hex, #22C55E)"
                strokeWidth={2.5}
                strokeLinecap="round"
                pointerEvents="none"
                className="sch-signal-pulse-secondary"
              />

            {/* ============================================================ */}
            {/* ZONE 1: M1 · LC TANK & TUNER (RED)                           */}
            {/* ============================================================ */}
            <g opacity={zoneOpacity('m1')} style={{ transition: 'opacity 200ms ease' }}>
              <g {...bindHover('l1-l2')}>
                <HeaderPinBox x={72} y={136} label="ANT" accent="#EF4444" />
                <polyline points="89,136 116,136 116,162" fill="none" stroke="#D4D4D8" strokeWidth={1.7} />

                {/* L1 (75T Main Tank Coil) */}
                <path
                  d="M 116 162 C 102 162, 102 178, 116 178 C 102 178, 102 194, 116 194 C 102 194, 102 210, 116 210 C 102 210, 102 226, 116 226 C 102 226, 102 242, 116 242 L 116 322"
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth={2.1}
                />
                <text x={96} y={200} textAnchor="end" className="font-mono text-[9.5px] font-bold" fill="#FAFAFA">L1</text>
                <text x={96} y={212} textAnchor="end" className="font-mono text-[8px]" fill="#A1A1AA">75T</text>

                {/* Twin Ferrite Core Bars */}
                <line x1={126} y1={164} x2={126} y2={244} stroke="#71717A" strokeWidth={1.6} />
                <line x1={132} y1={164} x2={132} y2={244} stroke="#71717A" strokeWidth={1.6} />

                {/* L2 (6T Coupling Link) */}
                <path
                  d="M 142 162 C 156 162, 156 178, 142 178 C 156 178, 156 194, 142 194 C 156 194, 156 210, 142 210 C 156 210, 156 226, 142 226 L 142 322"
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth={2.1}
                />
                <text x={158} y={196} className="font-mono text-[9.5px] font-bold" fill="#FAFAFA">L2</text>
                <text x={158} y={208} className="font-mono text-[8px]" fill="#A1A1AA">6T</text>

                {/* VC1 Variable Capacitor parallel with L1 */}
                <polyline points="116,256 64,256 64,274" fill="none" stroke="#D4D4D8" strokeWidth={1.6} />
                <line x1={52} y1={274} x2={76} y2={274} stroke="#D4D4D8" strokeWidth={2.2} />
                <line x1={52} y1={284} x2={76} y2={284} stroke="#D4D4D8" strokeWidth={2.2} />
                <line x1={48} y1={296} x2={80} y2={264} stroke="#EF4444" strokeWidth={1.6} />
                <polygon points="82,262 74,265 79,270" fill="#EF4444" />
                <polyline points="64,284 64,322 232,322" fill="none" stroke="#71717A" strokeWidth={1.7} />
                <text x={64} y={313} textAnchor="middle" className="font-mono text-[8.5px] font-bold" fill="#FAFAFA">VC1 20–280pF</text>
                <Gnd x={116} y={322} />

                {/* Feed from L2 hot to RV1 (1k RF Gain) */}
                <polyline points="142,162 214,162 214,196" fill="none" stroke="#D4D4D8" strokeWidth={1.7} />
                <ResV x={214} y={220} label="RV1" val="1 kΩ" side="left" stroke="#EF4444" />
                <line x1={214} y1={242} x2={214} y2={322} stroke="#71717A" strokeWidth={1.6} />
                {/* RV1 Wiper out into M2 C3 */}
                <line x1={224} y1={220} x2={316} y2={220} stroke="#D4D4D8" strokeWidth={1.7} />
                <polygon points="220,220 229,216 229,224" fill="#EF4444" />
              </g>
            </g>

            {/* ============================================================ */}
            {/* ZONE 2: M2 · RF AMPLIFIER & DETECTOR (ORANGE)                */}
            {/* ============================================================ */}
            <g opacity={zoneOpacity('m2')} style={{ transition: 'opacity 200ms ease' }}>
              {/* BATT -> D1 -> R1 220 -> V_R (C2 10uF || C1 100nF) */}
              <g {...bindHover('d1-rail')}>
                <HeaderPinBox x={308} y={86} label="BATT" accent="#F97316" />
                <line x1={325} y1={86} x2={346} y2={86} stroke="#F97316" strokeWidth={1.8} />
                <DiodeH x={364} y={86} label="D1" val="1N5819" stroke="#F97316" />
                <line x1={382} y1={86} x2={410} y2={86} stroke="#F97316" strokeWidth={1.8} />
                <ResH x={432} y={86} label="R1" val="220 Ω" stroke="#F97316" />
                <line x1={454} y1={86} x2={610} y2={86} stroke="#F97316" strokeWidth={1.8} />

                {/* C2 10uF & C1 100nF */}
                <line x1={374} y1={86} x2={374} y2={116} stroke="#D4D4D8" strokeWidth={1.4} />
                <circle cx={374} cy={86} r={2.5} fill="#F97316" />
                <CapV x={374} y={132} label="C2" val="10µF" pol side="left" />
                <line x1={374} y1={148} x2={374} y2={164} stroke="#71717A" strokeWidth={1.4} />
                <Gnd x={374} y={164} />

                <line x1={422} y1={86} x2={422} y2={116} stroke="#D4D4D8" strokeWidth={1.4} />
                <circle cx={422} cy={86} r={2.5} fill="#F97316" />
                <CapV x={422} y={132} label="C1" val="100nF" side="right" />
                <line x1={422} y1={148} x2={422} y2={164} stroke="#71717A" strokeWidth={1.4} />
                <Gnd x={422} y={164} />
              </g>

              {/* Q1 & Q2 Cascaded RF Stages */}
              <g {...bindHover('q1-q2')}>
                <CapH x={332} y={220} label="C3" val="10 nF" />
                <line x1={348} y1={220} x2={448} y2={220} stroke="#D4D4D8" strokeWidth={1.7} />

                {/* Q1 */}
                <NpnTransistor x={468} y={220} label="Q1" />
                <line x1={477} y1={244} x2={477} y2={322} stroke="#71717A" strokeWidth={1.6} />
                <line x1={477} y1={86} x2={477} y2={122} stroke="#D4D4D8" strokeWidth={1.6} />
                <circle cx={477} cy={86} r={2.6} fill="#F97316" />
                <ResV x={477} y={144} label="R2" val="2 kΩ" side="right" />
                <line x1={477} y1={166} x2={477} y2={196} stroke="#D4D4D8" strokeWidth={1.6} />
                {/* R3 100k Feedback */}
                <polyline points="402,220 402,178 416,178" fill="none" stroke="#D4D4D8" strokeWidth={1.5} />
                <ResH x={438} y={178} label="R3" val="100k" />
                <line x1={460} y1={178} x2={477} y2={178} stroke="#D4D4D8" strokeWidth={1.5} />
                <circle cx={477} cy={178} r={2.5} fill="#D4D4D8" />

                {/* Interstage C4 10nF */}
                <polyline points="477,194 522,194 522,220 532,220" fill="none" stroke="#D4D4D8" strokeWidth={1.7} />
                <CapH x={548} y={220} label="C4" val="10 nF" />
                <line x1={564} y1={220} x2={582} y2={220} stroke="#D4D4D8" strokeWidth={1.7} />

                {/* Q2 */}
                <NpnTransistor x={601} y={220} label="Q2" />
                <line x1={610} y1={244} x2={610} y2={322} stroke="#71717A" strokeWidth={1.6} />
                <line x1={610} y1={86} x2={610} y2={122} stroke="#D4D4D8" strokeWidth={1.6} />
                <ResV x={610} y={144} label="R4" val="2 kΩ" side="right" />
                <line x1={610} y1={166} x2={610} y2={198} stroke="#D4D4D8" strokeWidth={1.6} />
                {/* R5 100k Feedback */}
                <polyline points="572,220 572,176 575,176" fill="none" stroke="#D4D4D8" strokeWidth={1.4} />
                <line x1={610} y1={176} x2={610} y2={176} stroke="#D4D4D8" />
                <text x={588} y={168} textAnchor="middle" className="font-mono text-[8.5px] font-bold" fill="#FAFAFA">R5 100k</text>
                <line x1={572} y1={176} x2={610} y2={176} stroke="#D4D4D8" strokeWidth={1.4} strokeDasharray="3 2" />

                {/* TP2 Node */}
                <line x1={610} y1={198} x2={668} y2={198} stroke="#D4D4D8" strokeWidth={1.7} />
                <NodeTag x={642} y={198} label="TP2" color="#F97316" />
              </g>

              {/* Biased Detector D2 -> R6 || C5 -> TP3/LEVEL -> C6 -> OUT */}
              <g {...bindHover('d2-det')}>
                <DiodeH x={686} y={198} label="D2" val="1N4148" stroke="#F97316" />
                <line x1={704} y1={198} x2={756} y2={198} stroke="#D4D4D8" strokeWidth={1.7} />
                <NodeTag x={724} y={198} label="TP3" color="#22C55E" />

                {/* R6 15k & C5 3.3nF */}
                <line x1={708} y1={198} x2={708} y2={244} stroke="#D4D4D8" strokeWidth={1.6} />
                <ResV x={708} y={266} label="R6" val="15 kΩ" side="left" />
                <line x1={708} y1={288} x2={708} y2={322} stroke="#71717A" strokeWidth={1.6} />

                <line x1={744} y1={198} x2={744} y2={250} stroke="#D4D4D8" strokeWidth={1.6} />
                <CapV x={744} y={266} label="C5" val="3.3nF" side="right" />
                <line x1={744} y1={282} x2={744} y2={322} stroke="#71717A" strokeWidth={1.6} />

                {/* C6 1uF -> OUT */}
                <CapH x={772} y={198} label="C6" val="1 µF" pol />
                <HeaderPinBox x={805} y={198} label="OUT" accent="#EAB308" />

                {/* M2 GND bus */}
                <line x1={477} y1={322} x2={744} y2={322} stroke="#71717A" strokeWidth={1.7} />
                <Gnd x={610} y={322} />
              </g>
            </g>

            {/* ============================================================ */}
            {/* ZONE 3: M3 · LM386 AUDIO POWER STAGE (AMBER/YELLOW)          */}
            {/* ============================================================ */}
            <g opacity={zoneOpacity('m3')} style={{ transition: 'opacity 200ms ease' }}>
              {/* VCC -> D3 (ADDED) -> C15 220uF (ADDED) || C11 0.1uF -> U1 Pin 6 */}
              <g {...bindHover('d3-c15')}>
                <HeaderPinBox x={892} y={86} label="VCC" accent="#EAB308" />
                <line x1={909} y1={86} x2={946} y2={86} stroke="#EAB308" strokeWidth={1.8} />
                <DiodeH x={964} y={86} label="D3 · MOD" val="PROT" stroke="#EAB308" accentLabel="#FDE047" />
                <line x1={982} y1={86} x2={1192} y2={86} stroke="#EAB308" strokeWidth={1.8} />

                {/* C15 220uF ADDED */}
                <line x1={1038} y1={86} x2={1038} y2={112} stroke="#EAB308" strokeWidth={1.6} />
                <circle cx={1038} cy={86} r={2.6} fill="#EAB308" />
                <CapV x={1038} y={128} label="C15 · MOD" val="220 µF" pol side="right" stroke="#EAB308" accentLabel="#FDE047" />
                <line x1={1038} y1={144} x2={1038} y2={162} stroke="#71717A" strokeWidth={1.5} />
                <Gnd x={1038} y={162} />

                {/* C11 0.1uF */}
                <line x1={1124} y1={86} x2={1124} y2={112} stroke="#D4D4D8" strokeWidth={1.5} />
                <circle cx={1124} cy={86} r={2.4} fill="#EAB308" />
                <CapV x={1124} y={128} label="C11" val="0.1 µF" side="right" />
                <line x1={1124} y1={144} x2={1124} y2={162} stroke="#71717A" strokeWidth={1.5} />
                <Gnd x={1124} y={162} />
              </g>

              {/* IN -> RV2 10k -> R7 10k + C7 2.2nF + C8 0.1uF -> U1 LM386 */}
              <g {...bindHover('u1-lm386')}>
                <HeaderPinBox x={894} y={198} label="IN" accent="#EAB308" />
                <line x1={911} y1={198} x2={944} y2={198} stroke="#D4D4D8" strokeWidth={1.7} />
                <line x1={944} y1={198} x2={944} y2={212} stroke="#D4D4D8" strokeWidth={1.6} />
                <ResV x={944} y={234} label="RV2" val="10 kΩ" side="left" />
                <line x1={944} y1={256} x2={944} y2={322} stroke="#71717A" strokeWidth={1.6} />

                {/* RV2 Wiper -> R7 -> C8 -> Pin 3 */}
                <line x1={954} y1={234} x2={992} y2={234} stroke="#D4D4D8" strokeWidth={1.7} />
                <polygon points="950,234 959,230 959,238" fill="#EAB308" />
                <ResH x={1014} y={234} label="R7" val="10 kΩ" />
                <line x1={1036} y1={234} x2={1088} y2={234} stroke="#D4D4D8" strokeWidth={1.7} />
                <line x1={1064} y1={234} x2={1064} y2={266} stroke="#D4D4D8" strokeWidth={1.5} />
                <circle cx={1064} cy={234} r={2.4} fill="#D4D4D8" />
                <CapV x={1064} y={282} label="C7" val="2.2nF" side="left" />
                <line x1={1064} y1={298} x2={1064} y2={322} stroke="#71717A" strokeWidth={1.5} />

                <CapH x={1104} y={234} label="C8" val="0.1 µF" />
                <line x1={1120} y1={234} x2={1156} y2={234} stroke="#D4D4D8" strokeWidth={1.7} />

                {/* U1 LM386 Op-Amp Triangle */}
                <polygon points="1156,176 1156,268 1246,222" fill="#09090B" stroke="#EAB308" strokeWidth={1.9} />
                <text x={1166} y={238} className="font-mono text-[11px] font-bold" fill="#FAFAFA">+</text>
                <text x={1166} y={208} className="font-mono text-[12px] font-bold" fill="#A1A1AA">−</text>
                <text x={1195} y={219} textAnchor="middle" className="font-mono text-[10px] font-bold" fill="#FAFAFA">U1</text>
                <text x={1195} y={232} textAnchor="middle" className="font-mono text-[8.5px]" fill="#FDE047">LM386</text>

                {/* Pin 6 Supply */}
                <line x1={1192} y1={86} x2={1192} y2={195} stroke="#EAB308" strokeWidth={1.7} />
                <text x={1184} y={186} textAnchor="end" className="font-mono text-[8px]" fill="#A1A1AA">6</text>

                {/* C12 10uF Gain 200 (Pins 1-8) */}
                <polyline points="1174,185 1174,148 1218,148" fill="none" stroke="#D4D4D8" strokeWidth={1.4} />
                <CapH x={1234} y={148} label="C12" val="10µF (G200)" pol />
                <polyline points="1250,148 1250,192 1212,205" fill="none" stroke="#D4D4D8" strokeWidth={1.4} />

                {/* Pin 2 & Pin 4 GND + Pin 7 C13 Bypass */}
                <polyline points="1156,204 1138,204 1138,322" fill="none" stroke="#71717A" strokeWidth={1.5} />
                <line x1={1184} y1={253} x2={1184} y2={322} stroke="#71717A" strokeWidth={1.5} />
                <line x1={1210} y1={240} x2={1210} y2={270} stroke="#EAB308" strokeWidth={1.5} />
                <CapV x={1210} y={286} label="C13" val="10µF P7" pol side="right" />
                <line x1={1210} y1={302} x2={1210} y2={322} stroke="#71717A" strokeWidth={1.5} />
              </g>

              {/* Output: L3 100uH || R8 47 + C9 47nF -> C10 220uF -> SPK -> LS1 */}
              <g {...bindHover('l3-spk')}>
                <line x1={1246} y1={222} x2={1282} y2={222} stroke="#D4D4D8" strokeWidth={1.8} />
                {/* L3 100uH Choke (top branch) */}
                <polyline points="1282,222 1282,190 1296,190" fill="none" stroke="#D4D4D8" strokeWidth={1.6} />
                <path
                  d="M 1296 190 C 1296 178, 1308 178, 1308 190 C 1308 178, 1320 178, 1320 190 C 1320 178, 1332 178, 1332 190 C 1332 178, 1344 178, 1344 190"
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth={2}
                />
                <text x={1320} y={174} textAnchor="middle" className="font-mono text-[9.5px] font-bold" fill="#FAFAFA">L3 100µH</text>
                <polyline points="1344,190 1358,190 1358,222" fill="none" stroke="#D4D4D8" strokeWidth={1.6} />

                {/* R8 47 Ohm parallel */}
                <line x1={1282} y1={222} x2={1298} y2={222} stroke="#D4D4D8" strokeWidth={1.6} />
                <ResH x={1320} y={222} label="R8" val="47 Ω" />
                <line x1={1342} y1={222} x2={1398} y2={222} stroke="#D4D4D8" strokeWidth={1.7} />

                {/* C9 47nF Zobel */}
                <line x1={1366} y1={222} x2={1366} y2={264} stroke="#D4D4D8" strokeWidth={1.5} />
                <circle cx={1366} cy={222} r={2.5} fill="#D4D4D8" />
                <CapV x={1366} y={280} label="C9" val="47nF" side="left" />
                <line x1={1366} y1={296} x2={1366} y2={322} stroke="#71717A" strokeWidth={1.5} />

                {/* C10 220uF Output Coupling */}
                <CapH x={1414} y={222} label="C10" val="220 µF" pol />
                <line x1={1430} y1={222} x2={1460} y2={222} stroke="#D4D4D8" strokeWidth={1.7} />

                {/* SPK Header & LS1 8 Ohm Speaker */}
                <HeaderPinBox x={1468} y={176} label="SPK" accent="#EAB308" />
                <line x1={1460} y1={186} x2={1460} y2={222} stroke="#D4D4D8" strokeWidth={1.6} />
                <line x1={1460} y1={222} x2={1488} y2={222} stroke="#D4D4D8" strokeWidth={1.7} />

                {/* Speaker Symbol LS1 */}
                <g transform="translate(1488, 222)">
                  <rect x={0} y={-10} width={10} height={20} fill="#121215" stroke="#E4E4E7" strokeWidth={1.6} />
                  <polygon points="10,-10 24,-22 24,22 10,10" fill="#121215" stroke="#E4E4E7" strokeWidth={1.6} />
                  <text x={14} y={36} textAnchor="middle" className="font-mono text-[9.5px] font-bold" fill="#FAFAFA">LS1</text>
                  <text x={14} y={48} textAnchor="middle" className="font-mono text-[8px]" fill="#A1A1AA">8 Ω SPK</text>
                </g>
                <polyline points="1488,232 1474,232 1474,322 944,322" fill="none" stroke="#71717A" strokeWidth={1.6} />
                <Gnd x={1210} y={322} />
              </g>
            </g>

            {/* ============================================================ */}
            {/* ZONE 4: M4 · 4-LED SIGNAL METER & 9 V BUS (EMERALD GREEN)    */}
            {/* ============================================================ */}
            <g opacity={zoneOpacity('m4')} style={{ transition: 'opacity 200ms ease' }}>
              {/* BATT1 -> D4 (ADDED) -> J1/J2 Unified 9V Bus */}
              <g {...bindHover('d4-jumpers')}>
                <HeaderPinBox x={72} y={466} label="BATT1 (9V)" accent="#22C55E" />
                <line x1={89} y1={466} x2={122} y2={466} stroke="#22C55E" strokeWidth={1.9} />
                <DiodeH x={140} y={466} label="D4 · MOD" val="PROT" stroke="#22C55E" accentLabel="#86EFAC" />
                <line x1={158} y1={466} x2={1454} y2={466} stroke="#22C55E" strokeWidth={1.9} />
                <text x={1446} y={456} textAnchor="end" className="font-mono text-[9px] font-bold" fill="#86EFAC">
                  UNIFIED 9 V RAIL (~8.3 V POST-D4)
                </text>

                {/* J2 & J1 Jumpers */}
                <HeaderPinBox x={254} y={466} label="J2" pins={3} accent="#22C55E" />
                <HeaderPinBox x={298} y={466} label="J1" pins={3} accent="#22C55E" />
              </g>

              {/* Blue Reference D5 (2.6V) + R10 (6.8k) + RV3 (10k) + R11 (10k MOD) */}
              <g {...bindHover('d5-r11')}>
                <line x1={194} y1={466} x2={194} y2={498} stroke="#22C55E" strokeWidth={1.6} />
                <circle cx={194} cy={466} r={2.6} fill="#22C55E" />
                <ResV x={194} y={520} label="R9" val="1 kΩ" side="left" />
                <line x1={194} y1={542} x2={194} y2={586} stroke="#D4D4D8" strokeWidth={1.6} />
                <LedSym x={194} y={602} label="D5 BLUE" color="#38BDF8" vertical />
                <line x1={194} y1={617} x2={194} y2={694} stroke="#71717A" strokeWidth={1.6} />

                {/* 2.6V Reference tap into R10 -> RV3 -> R11 (10k MOD) */}
                <line x1={194} y1={562} x2={278} y2={562} stroke="#D4D4D8" strokeWidth={1.6} />
                <circle cx={194} cy={562} r={2.6} fill="#38BDF8" />
                <ResV x={278} y={584} label="R10" val="6.8 kΩ" side="right" />
                <line x1={278} y1={606} x2={278} y2={610} stroke="#D4D4D8" strokeWidth={1.5} />
                <ResV x={278} y={630} label="RV3" val="10 kΩ" side="right" />
                <ResV x={278} y={672} label="R11 · MOD" val="10 kΩ" side="right" stroke="#22C55E" accentLabel="#86EFAC" />
                <line x1={278} y1={694} x2={278} y2={694} stroke="#71717A" />
              </g>

              {/* U2:A Unity Buffer (VZ) + LEVEL Smoother (R13/C14) + U2:B Diff Amp (R12/R14 -> vM) */}
              <g {...bindHover('u2-lm358')}>
                {/* RV3 Wiper -> U2:A (+) */}
                <polyline points="288,630 356,630 356,554 388,554" fill="none" stroke="#D4D4D8" strokeWidth={1.65} />
                <polygon points="284,630 293,626 293,634" fill="#22C55E" />

                {/* U2:A Buffer */}
                <polygon points="388,532 388,592 444,562" fill="#09090B" stroke="#E4E4E7" strokeWidth={1.7} />
                <text x={396} y={558} className="font-mono text-[10px] font-bold" fill="#FAFAFA">+</text>
                <text x={396} y={579} className="font-mono text-[11px] font-bold" fill="#A1A1AA">−</text>
                <text x={414} y={565} textAnchor="middle" className="font-mono text-[8.5px] font-bold" fill="#D4D4D8">U2:A</text>
                <polyline points="444,562 462,562 462,602 374,602 374,574 388,574" fill="none" stroke="#A1A1AA" strokeWidth={1.4} />
                <text x={464} y={553} className="font-mono text-[8.5px] font-bold" fill="#86EFAC">V_Z</text>

                {/* R12 10k from V_Z to U2:B (-) + R14 100k feedback */}
                <line x1={462} y1={562} x2={590} y2={562} stroke="#D4D4D8" strokeWidth={1.6} />
                <ResH x={612} y={562} label="R12" val="10 kΩ" />
                <line x1={634} y1={562} x2={690} y2={562} stroke="#D4D4D8" strokeWidth={1.6} />
                <polyline points="668,562 668,518 698,518" fill="none" stroke="#D4D4D8" strokeWidth={1.5} />
                <circle cx={668} cy={562} r={2.5} fill="#D4D4D8" />
                <ResH x={720} y={518} label="R14" val="100 kΩ" />
                <polyline points="742,518 778,518 778,582" fill="none" stroke="#D4D4D8" strokeWidth={1.5} />

                {/* LEVEL Header + R13 100k + C14 1uF -> U2:B (+) */}
                <HeaderPinBox x={544} y={514} label="LEVEL" accent="#22C55E" />
                <polyline points="544,524 544,610 582,610" fill="none" stroke="#22C55E" strokeWidth={1.65} />
                <ResH x={604} y={610} label="R13" val="100 kΩ" />
                <line x1={626} y1={610} x2={690} y2={610} stroke="#D4D4D8" strokeWidth={1.65} />
                <line x1={652} y1={610} x2={652} y2={644} stroke="#D4D4D8" strokeWidth={1.5} />
                <circle cx={652} cy={610} r={2.4} fill="#D4D4D8" />
                <CapV x={652} y={660} label="C14" val="1 µF" pol side="left" />
                <line x1={652} y1={676} x2={652} y2={694} stroke="#71717A" strokeWidth={1.5} />

                {/* U2:B LM358 Difference Amp */}
                <polygon points="690,548 690,618 756,582" fill="#09090B" stroke="#22C55E" strokeWidth={1.8} />
                <text x={699} y={569} className="font-mono text-[11px] font-bold" fill="#A1A1AA">−</text>
                <text x={699} y={606} className="font-mono text-[10px] font-bold" fill="#FAFAFA">+</text>
                <text x={718} y={585} textAnchor="middle" className="font-mono text-[8.5px] font-bold" fill="#FAFAFA">U2:B</text>
                <text x={718} y={634} textAnchor="middle" className="font-mono text-[8px]" fill="#A1A1AA">LM358 (Av=11)</text>

                {/* v_M Output Bus -> LM339 Comparators */}
                <line x1={756} y1={582} x2={1064} y2={582} stroke="#22C55E" strokeWidth={1.9} />
                <NodeTag x={818} y={582} label="vM" color="#22C55E" />
              </g>

              {/* 5-Resistor Comparator Threshold Ladder + U3:A–D LM339 + D6–D9 + R20–R23 */}
              <g {...bindHover('u3-ladder')}>
                {/* Ladder vertical column at x = 944 */}
                <line x1={944} y1={466} x2={944} y2={480} stroke="#22C55E" strokeWidth={1.6} />
                <circle cx={944} cy={466} r={2.6} fill="#22C55E" />
                <ResV x={944} y={500} label="R15" val="68k" side="left" />
                <ResV x={944} y={544} label="R19" val="39k" side="left" />
                <ResV x={944} y={588} label="R16" val="22k" side="left" />
                <ResV x={944} y={632} label="R17" val="10k" side="left" />
                <ResV x={944} y={672} label="R18" val="10k" side="left" />

                {/* v_M vertical distribution bus at x = 1064 */}
                <line x1={1064} y1={514} x2={1064} y2={670} stroke="#22C55E" strokeWidth={1.7} />

                {/* Right +9V supply return rail for R20–R23 at x = 1454 */}
                <line x1={1454} y1={466} x2={1454} y2={662} stroke="#22C55E" strokeWidth={1.8} />

                {/* 4 LM339 Comparator Channels (D6 Red -> D9 Green) */}
                {[
                  { y: 506, tapY: 522, tap: 'T4 · 4.51V', unit: 'U3:B', led: 'D9 GRN', color: '#22C55E', res: 'R23' },
                  { y: 558, tapY: 566, tap: 'T3 · 2.34V', unit: 'U3:A', led: 'D8 YEL', color: '#EAB308', res: 'R22' },
                  { y: 610, tapY: 610, tap: 'T2 · 1.11V', unit: 'U3:C', led: 'D7 ORN', color: '#F97316', res: 'R21' },
                  { y: 662, tapY: 652, tap: 'T1 · 0.56V', unit: 'U3:D', led: 'D6 RED', color: '#EF4444', res: 'R20' },
                ].map((ch) => (
                  <g key={ch.unit}>
                    {/* Ladder tap -> comparator (+) */}
                    <circle cx={944} cy={ch.tapY} r={2.5} fill="#D4D4D8" />
                    <polyline
                      points={`944,${ch.tapY} 1020,${ch.tapY} 1020,${ch.y - 8} 1094,${ch.y - 8}`}
                      fill="none"
                      stroke="#D4D4D8"
                      strokeWidth={1.4}
                    />
                    <text x={984} y={ch.tapY - 4} textAnchor="middle" className="font-mono text-[8px] font-semibold" fill="#A1A1AA">
                      {ch.tap}
                    </text>

                    {/* v_M bus -> comparator (-) */}
                    <circle cx={1064} cy={ch.y + 8} r={2.4} fill="#22C55E" />
                    <line x1={1064} y1={ch.y + 8} x2={1094} y2={ch.y + 8} stroke="#22C55E" strokeWidth={1.5} />

                    {/* LM339 Triangle */}
                    <polygon
                      points={`1094,${ch.y - 17} 1094,${ch.y + 17} 1148,${ch.y}`}
                      fill="#09090B"
                      stroke={ch.color}
                      strokeWidth={1.55}
                    />
                    <text x={1101} y={ch.y - 3} className="font-mono text-[9px] font-bold" fill="#FAFAFA">+</text>
                    <text x={1101} y={ch.y + 11} className="font-mono text-[10px] font-bold" fill="#A1A1AA">−</text>
                    <text x={1120} y={ch.y + 3} textAnchor="middle" className="font-mono text-[8px] font-bold" fill="#FAFAFA">{ch.unit}</text>

                    {/* Output -> LED -> 1k -> +9V Rail */}
                    <line x1={1148} y1={ch.y} x2={1226} y2={ch.y} stroke={ch.color} strokeWidth={1.6} />
                    <LedSym x={1242} y={ch.y} label={ch.led} color={ch.color} />
                    <line x1={1258} y1={ch.y} x2={1340} y2={ch.y} stroke="#D4D4D8" strokeWidth={1.5} />
                    <ResH x={1362} y={ch.y} label={ch.res} val="1 kΩ" />
                    <line x1={1384} y1={ch.y} x2={1454} y2={ch.y} stroke="#22C55E" strokeWidth={1.5} />
                    <circle cx={1454} cy={ch.y} r={2.4} fill="#22C55E" />
                  </g>
                ))}
                <text x={1120} y={702} textAnchor="middle" className="font-mono text-[8.5px]" fill="#A1A1AA">
                  U3 · LM339 QUAD COMPARATOR
                </text>
              </g>

              {/* M4 Continuous Ground Bus */}
              <line x1={194} y1={694} x2={944} y2={694} stroke="#71717A" strokeWidth={1.7} />
              <Gnd x={568} y={694} />
            </g>
            </g>
          </svg>
        </div>

        {/* Floating Zero-Layout-Shift HUD Tooltip Overlay */}
        <div
          aria-live="polite"
          className={`pointer-events-none absolute bottom-3 left-3 z-20 max-w-[360px] rounded-lg border border-white/[0.10] bg-[#09090B]/92 px-3 py-2 backdrop-blur-md transition-opacity duration-150 ${
            activeTip ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {activeTip && (
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: ZONE_META[activeTip.zone].color }}
                />
                <span className="font-mono text-[11px] font-semibold text-[#FAFAFA]">
                  {activeTip.designator}
                </span>
                {activeTip.badge && (
                  <span className="font-mono text-[10px] font-semibold tracking-wider text-[#22C55E]">
                    {activeTip.badge}
                  </span>
                )}
              </div>
              <p className="text-xs font-medium text-[#FAFAFA]">{activeTip.name}</p>
              <p className="text-xs leading-snug text-[#A1A1AA]">{activeTip.detail}</p>
            </div>
          )}
        </div>

        {/* Subtle Bottom-Right Pan/Zoom Hint */}
        <div className="pointer-events-none absolute right-3 bottom-3 z-10 rounded-lg border border-white/[0.08] bg-[#09090B]/85 px-2.5 py-1 font-mono text-[11px] text-[#71717A] backdrop-blur-sm">
          Scroll to zoom · Drag to pan · Click zone to isolate
        </div>
      </div>
    </div>
  );
}

export default FullRadioSchematic;
