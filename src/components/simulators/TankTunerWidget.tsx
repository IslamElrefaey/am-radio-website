import { useEffect, useMemo, useRef, useState } from 'react';
import katex from 'katex';
import { Radio, Waves } from 'lucide-react';

export interface TankTunerWidgetProps {
  className?: string;
}

const NOMINAL_L_UH = 291.5; // 75-turn Ø50 mm × 25 mm PVC coil via Wheeler's formula
const MW_MIN_KHZ = 531;
const MW_MAX_KHZ = 1602;
const SCALE_MIN_KHZ = 450;
const SCALE_MAX_KHZ = 2200;

function MathFormula({
  tex,
  displayMode = false,
  className = '',
}: {
  tex: string;
  displayMode?: boolean;
  className?: string;
}) {
  const html = useMemo(
    () => katex.renderToString(tex, { throwOnError: false, displayMode }),
    [tex, displayMode]
  );
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

function calcResonantKHz(lUh: number, cPf: number): number {
  const lH = lUh * 1e-6;
  const cF = cPf * 1e-12;
  return 1 / (2 * Math.PI * Math.sqrt(lH * cF)) / 1e3;
}

const TUNING_PRESETS = [
  { label: 'Band Low', cPf: 280 },
  { label: '819 kHz Nom', cPf: 130 },
  { label: '1000 kHz', cPf: 87 },
  { label: 'Band High', cPf: 34 },
  { label: 'Min C (20 pF)', cPf: 20 },
];

export function TankTunerWidget({ className = '' }: TankTunerWidgetProps) {
  const [vc1Pf, setVc1Pf] = useState<number>(130);
  const [strayPf, setStrayPf] = useState<0 | 12>(0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mainTraceRef = useRef<SVGPathElement | null>(null);
  const highlightTraceRef = useRef<SVGPathElement | null>(null);
  const phaseRef = useRef<number>(0);

  const cEffPf = vc1Pf + strayPf;
  const f0KHz = useMemo(() => calcResonantKHz(NOMINAL_L_UH, cEffPf), [cEffPf]);
  const f0MHz = f0KHz / 1000;
  const periodUs = 1000 / f0KHz;
  const reactanceOhm = 2 * Math.PI * f0KHz * 1e3 * (NOMINAL_L_UH * 1e-6);

  const inMwBand = f0KHz >= MW_MIN_KHZ && f0KHz <= MW_MAX_KHZ;
  const bandStatus = inMwBand
    ? 'IN MW BROADCAST BAND'
    : f0KHz > MW_MAX_KHZ
      ? 'ABOVE MW BAND (> 1602 kHz)'
      : 'BELOW MW BAND (< 531 kHz)';

  // Build crisp SVG oscilloscope RF carrier path whose spatial cycles scale directly with f_0
  const buildCarrierPath = (freqMHz: number, phaseVal: number) => {
    const width = 560;
    const midY = 66;
    const amp = 42;
    const samples = 200;
    // Spatial cycles across 5 µs oscilloscope horizontal window: cycles = f0(MHz) * 5 µs
    const cycles = freqMHz * 5.0;
    let d = '';
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const x = t * width;
      // Subtle 18% AM modulation envelope hint so it reads unmistakably as an AM RF carrier
      const env = 0.84 + 0.16 * Math.sin(t * Math.PI * 2 - phaseVal * 0.35);
      const y = midY - Math.sin(t * cycles * Math.PI * 2 - phaseVal) * amp * env;
      d += i === 0 ? `M ${x.toFixed(1)} ${y.toFixed(1)}` : ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    return d;
  };

  const initialCarrierPath = useMemo(() => buildCarrierPath(f0MHz, 0), [f0MHz]);

  // Zero-React-re-render SVG path animation, automatically paused when offscreen or reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const el = containerRef.current;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;

    let isVisible = true;
    let rafId: number | null = null;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (isVisible) {
        const speed = 2.4 + (f0KHz / 1000) * 1.4;
        phaseRef.current = (phaseRef.current + dt * speed) % (Math.PI * 2);
        const d = buildCarrierPath(f0MHz, phaseRef.current);
        mainTraceRef.current?.setAttribute('d', d);
        highlightTraceRef.current?.setAttribute('d', d);
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    const startLoop = () => {
      if (rafId === null) {
        last = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const observer =
      el && typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const visible = entries[0]?.isIntersecting ?? true;
              isVisible = visible;
              if (visible) {
                startLoop();
              } else if (rafId !== null) {
                cancelAnimationFrame(rafId);
                rafId = null;
              }
            },
            { rootMargin: '80px' },
          )
        : null;

    if (observer && el) observer.observe(el);
    startLoop();

    return () => {
      observer?.disconnect();
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [f0KHz, f0MHz]);

  // Band scale positioning helper
  const freqToPct = (khz: number) => {
    const clamped = Math.max(SCALE_MIN_KHZ, Math.min(SCALE_MAX_KHZ, khz));
    return ((clamped - SCALE_MIN_KHZ) / (SCALE_MAX_KHZ - SCALE_MIN_KHZ)) * 100;
  };

  const mwLeftPct = freqToPct(MW_MIN_KHZ);
  const mwWidthPct = freqToPct(MW_MAX_KHZ) - mwLeftPct;
  const needlePct = freqToPct(f0KHz);

  // Full tuning span for current C_stray
  const minSweepKHz = calcResonantKHz(NOMINAL_L_UH, 280 + strayPf);
  const maxSweepKHz = calcResonantKHz(NOMINAL_L_UH, 20 + strayPf);

  return (
    <div
      ref={containerRef}
      className={`overflow-hidden rounded-2xl border border-white/[0.08] bg-[#09090B] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ${className}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[#09090B] px-5 py-4">
        <div className="flex items-center gap-3">
          <span
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.09] bg-[#121215]"
            style={{ color: 'var(--accent-led, #EF4444)' }}
          >
            <Radio className="h-4 w-4" />
          </span>
          <div>
            <h3 className="font-display text-base font-semibold tracking-[-0.02em] text-[#FAFAFA]">
              LC Tank Resonance Explorer · M1 Tuner Simulator
            </h3>
            <p className="text-[15px] leading-snug text-[#A1A1AA]">
              Sweep VC1 (20–280 pF) with our 75-turn coil (L = 291.5 µH) and test stray-capacitance detuning.
            </p>
          </div>
        </div>

        {/* Band Status Badge */}
        <span className="inline-flex items-center gap-2 rounded-lg border border-white/[0.1] bg-[#121215] px-3 py-1.5 font-mono text-xs font-medium text-[#FAFAFA]">
          <span
            className="h-2 w-2 rounded-full"
            style={{
              backgroundColor: inMwBand ? '#22C55E' : '#F59E0B',
              boxShadow: inMwBand ? '0 0 8px rgba(34,197,94,0.6)' : '0 0 8px rgba(245,158,11,0.5)',
            }}
          />
          {bandStatus}
        </span>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-5 p-5 lg:grid-cols-12">
        {/* Left Controls & Formula Column */}
        <div className="space-y-4 lg:col-span-5">
          {/* KaTeX Equation Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#000000] px-4 py-3.5">
            <div className="text-[15px] text-[#FAFAFA]">
              <MathFormula tex={String.raw`f_0 = \frac{1}{2\pi\sqrt{L(C + C_{\text{stray}})}}`} />
            </div>
            <div className="text-right font-mono text-xs tabular-nums text-[#A1A1AA]">
              <div>L = {NOMINAL_L_UH.toFixed(1)} µH</div>
              <div>
                C<sub>eff</sub> = {cEffPf} pF
              </div>
            </div>
          </div>

          {/* VC1 Tuning Capacitor Slider */}
          <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121215] p-4">
            <div className="flex items-center justify-between">
              <label htmlFor="vc1-slider" className="text-[15px] font-medium text-[#FAFAFA]">
                VC1 Tuning Capacitance
              </label>
              <span
                className="font-mono text-sm font-semibold tabular-nums"
                style={{ color: 'var(--accent-led, #EF4444)' }}
              >
                {vc1Pf} pF
              </span>
            </div>

            <input
              id="vc1-slider"
              type="range"
              min={20}
              max={280}
              step={1}
              value={vc1Pf}
              onChange={(e) => setVc1Pf(Number(e.target.value))}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#27272A]"
              style={{ accentColor: 'var(--accent-led, #EF4444)' }}
            />

            <div className="flex justify-between font-mono text-xs tabular-nums text-[#71717A]">
              <span>20 pF (High f₀)</span>
              <span>130 pF (Mid)</span>
              <span>280 pF (Low f₀)</span>
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {TUNING_PRESETS.map((p) => {
                const isSelected = vc1Pf === p.cPf;
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setVc1Pf(p.cPf)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1.5 font-mono text-xs transition-colors ${
                      isSelected
                        ? 'border-white/25 bg-[#16161A] text-[#FAFAFA]'
                        : 'border-white/[0.08] bg-[#0C0C0E] text-[#A1A1AA] hover:border-white/[0.16] hover:bg-[#16161A] hover:text-[#FAFAFA]'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Stray Capacitance Toggle */}
          <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#121215] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[15px] font-medium text-[#FAFAFA]">
                Stray &amp; Probe Capacitance (C<sub>stray</sub>)
              </span>
              <span className="font-mono text-xs tabular-nums text-[#A1A1AA]">
                Span: {minSweepKHz.toFixed(0)}–{maxSweepKHz.toFixed(0)} kHz
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {([0, 12] as const).map((val) => {
                const active = strayPf === val;
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setStrayPf(val)}
                    aria-pressed={active}
                    className={`cursor-pointer rounded-lg border px-3 py-2.5 text-left transition-colors ${
                      active
                        ? 'border-white/25 bg-[#16161A] text-[#FAFAFA]'
                        : 'border-white/[0.08] bg-[#0C0C0E] text-[#A1A1AA] hover:border-white/[0.16] hover:bg-[#16161A] hover:text-[#FAFAFA]'
                    }`}
                  >
                    <div className="font-mono text-xs font-semibold">
                      C<sub>stray</sub> = {val} pF
                    </div>
                    <div className="mt-0.5 text-xs text-[#71717A]">
                      {val === 0 ? 'Ideal LC calculation' : 'Wiring + ×10 probe'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Live Telemetry, MW Scale & Oscilloscope Column */}
        <div className="space-y-4 lg:col-span-7">
          {/* Primary Readout Bar */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="col-span-2 min-w-0 rounded-xl border border-white/[0.08] bg-[#000000] px-4 py-3.5">
              <div className="font-mono text-xs uppercase tracking-wider text-[#71717A]">
                Resonant Frequency f₀
              </div>
              <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span
                  className="font-mono text-2xl font-bold tabular-nums tracking-tight sm:text-3xl"
                  style={{ color: 'var(--accent-led, #EF4444)' }}
                >
                  {f0KHz.toFixed(1)}
                </span>
                <span className="font-mono text-xs text-[#FAFAFA]">kHz</span>
                <span className="ml-auto font-mono text-xs tabular-nums text-[#71717A]">
                  ({f0MHz.toFixed(3)} MHz)
                </span>
              </div>
            </div>
            <div className="min-w-0 rounded-xl border border-white/[0.08] bg-[#000000] px-4 py-3.5">
              <div className="font-mono text-xs uppercase tracking-wider text-[#71717A]">
                RF Period T
              </div>
              <div className="mt-2 font-mono text-lg font-semibold tabular-nums text-[#FAFAFA]">
                {periodUs.toFixed(2)} <span className="text-xs text-[#A1A1AA]">µs</span>
              </div>
            </div>
            <div className="min-w-0 rounded-xl border border-white/[0.08] bg-[#000000] px-4 py-3.5">
              <div className="font-mono text-xs uppercase tracking-wider text-[#71717A]">
                Tank X<sub>L</sub> = X<sub>C</sub>
              </div>
              <div className="mt-2 font-mono text-lg font-semibold tabular-nums text-[#FAFAFA]">
                {(reactanceOhm / 1000).toFixed(2)}{' '}
                <span className="text-xs text-[#A1A1AA]">kΩ</span>
              </div>
            </div>
          </div>

          {/* AM Medium-Wave Band Indicator Bar */}
          <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#121215] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
              <span className="text-[#A1A1AA]">MEDIUM-WAVE TUNING DIAL</span>
              <span className="text-[#FAFAFA]">AM MW BAND · 531–1602 kHz</span>
            </div>

            <div className="relative h-11 overflow-hidden rounded-lg border border-white/[0.08] bg-[#000000]">
              {/* Highlighted MW broadcast band region */}
              <div
                className="absolute bottom-0 top-0 border-x border-white/25 bg-white/[0.06]"
                style={{ left: `${mwLeftPct}%`, width: `${mwWidthPct}%` }}
              />
              {/* Tick marks */}
              {[531, 819, 1000, 1200, 1602, 2000].map((khz) => (
                <div
                  key={khz}
                  className="absolute bottom-0 top-0 border-l border-white/[0.08]"
                  style={{ left: `${freqToPct(khz)}%` }}
                >
                  <span className="absolute bottom-1 left-1.5 font-mono text-[11px] tabular-nums text-[#71717A]">
                    {khz}
                  </span>
                </div>
              ))}
              {/* Live Tuning Needle */}
              <div
                className="absolute bottom-0 top-0 w-0.5 transition-[left] duration-75"
                style={{
                  left: `${needlePct}%`,
                  backgroundColor: 'var(--accent-led, #EF4444)',
                  boxShadow: '0 0 10px var(--accent-glow, rgba(239,68,68,0.5))',
                }}
              >
                <div
                  className="-ml-[4px] h-2.5 w-2.5 rounded-full border border-[#000000]"
                  style={{ backgroundColor: 'var(--accent-led, #EF4444)' }}
                />
              </div>
            </div>
          </div>

          {/* Live Oscillating RF Carrier Scope Viewport */}
          <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#121215] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
              <span className="inline-flex items-center gap-1.5 text-[#FAFAFA]">
                <Waves className="h-3.5 w-3.5" style={{ color: 'var(--accent-led, #EF4444)' }} />
                TP1 LIVE RF CARRIER WAVEFORM
              </span>
              <span className="tabular-nums text-[#A1A1AA]">
                TIMEBASE: 0.5 µs/div (5 µs span · {(f0MHz * 5).toFixed(1)} cycles)
              </span>
            </div>

            <div className="overflow-hidden rounded-lg border border-white/[0.08] bg-[#000000]">
              <svg
                viewBox="0 0 560 132"
                className="block h-32 w-full"
                role="img"
                aria-label={`Oscillating RF carrier waveform at ${f0KHz.toFixed(1)} kilohertz`}
              >
                {/* Oscilloscope graticule */}
                <g stroke="rgba(255,255,255,0.08)" strokeWidth={1}>
                  {Array.from({ length: 11 }).map((_, i) => (
                    <line key={`ox-${i}`} x1={i * 56} y1={0} x2={i * 56} y2={132} />
                  ))}
                  {[22, 44, 66, 88, 110].map((y) => (
                    <line
                      key={`oy-${y}`}
                      x1={0}
                      y1={y}
                      x2={560}
                      y2={y}
                      stroke={y === 66 ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.08)'}
                    />
                  ))}
                </g>

                {/* Carrier waveform trace */}
                <path
                  ref={mainTraceRef}
                  d={initialCarrierPath}
                  fill="none"
                  stroke="var(--accent-led, #EF4444)"
                  strokeWidth={2}
                  strokeLinejoin="round"
                />
                {/* Soft inner highlight */}
                <path
                  ref={highlightTraceRef}
                  d={initialCarrierPath}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth={0.75}
                  opacity={0.45}
                />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
