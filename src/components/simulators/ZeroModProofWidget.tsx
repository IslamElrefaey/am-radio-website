import { useEffect, useMemo, useRef, useState } from 'react';
import katex from 'katex';
import { AlertOctagon, CheckCircle2, Info, Sliders, Zap } from 'lucide-react';
import {
  BLUE_LED_COMPARISON,
  LADDER_THRESHOLD_COMPARISON,
  type BlueLedComparisonCase,
} from '../../data/radioData';

export interface ZeroModProofWidgetProps {
  onSignalLevelChange?: (level: number) => void;
  className?: string;
}

type ProofModeId = BlueLedComparisonCase['id'];

const MODE_LABELS: Record<ProofModeId, { short: string; sub: string }> = {
  'lab-original': { short: 'Lab Original', sub: 'Red 1.8 V · R11 15 kΩ' },
  'unmodified-blue': { short: 'Blue Unmodified', sub: 'Blue 2.6 V · R11 15 kΩ' },
  'final-fix': { short: 'Our Final Fix', sub: 'Blue 2.6 V · R11 10 kΩ' },
};

const REST_LEVEL_V = 1.06;
const REST_TARGET_VM_V = 0.2;
const OPAMP_MAX_V = 6.8;
const RANGE_BAR_MIN_V = 0.7;
const RANGE_BAR_MAX_V = 1.95;

// 9 V post-D4 comparator thresholds synchronized with radioData.ts LADDER_THRESHOLD_COMPARISON
const METER_STEPS = [
  {
    tap: LADDER_THRESHOLD_COMPARISON[0].tap,
    thresholdV: LADDER_THRESHOLD_COMPARISON[0].final_9V_postD4_V, // 0.56 V
    deltaLevelMv: LADDER_THRESHOLD_COMPARISON[0].deltaLevel_9V_mV,
    ledId: 'D6',
    ledName: 'Red',
    ledShort: 'RED',
    hex: '#EF4444',
  },
  {
    tap: LADDER_THRESHOLD_COMPARISON[1].tap,
    thresholdV: LADDER_THRESHOLD_COMPARISON[1].final_9V_postD4_V, // 1.11 V
    deltaLevelMv: LADDER_THRESHOLD_COMPARISON[1].deltaLevel_9V_mV,
    ledId: 'D7',
    ledName: 'Orange',
    ledShort: 'ORN',
    hex: '#F97316',
  },
  {
    tap: LADDER_THRESHOLD_COMPARISON[2].tap,
    thresholdV: LADDER_THRESHOLD_COMPARISON[2].final_9V_postD4_V, // 2.34 V
    deltaLevelMv: LADDER_THRESHOLD_COMPARISON[2].deltaLevel_9V_mV,
    ledId: 'D8',
    ledName: 'Yellow',
    ledShort: 'YEL',
    hex: '#EAB308',
  },
  {
    tap: LADDER_THRESHOLD_COMPARISON[3].tap,
    thresholdV: LADDER_THRESHOLD_COMPARISON[3].final_9V_postD4_V, // 4.51 V
    deltaLevelMv: LADDER_THRESHOLD_COMPARISON[3].deltaLevel_9V_mV,
    ledId: 'D9',
    ledName: 'Green',
    ledShort: 'GRN',
    hex: '#22C55E',
  },
];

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

function toBarPct(volts: number): number {
  const clamped = Math.max(RANGE_BAR_MIN_V, Math.min(RANGE_BAR_MAX_V, volts));
  return ((clamped - RANGE_BAR_MIN_V) / (RANGE_BAR_MAX_V - RANGE_BAR_MIN_V)) * 100;
}

export function ZeroModProofWidget({
  onSignalLevelChange,
  className = '',
}: ZeroModProofWidgetProps) {
  const [modeId, setModeId] = useState<ProofModeId>('final-fix');
  // Default RV3 = 18% sets V_Z ≈ 1.145 V in Final Fix so v_M ≈ 0.21 V at rest LEVEL = 1.06 V
  const [rv3Pct, setRv3Pct] = useState<number>(18);
  const [levelV, setLevelV] = useState<number>(REST_LEVEL_V);

  const activeCase = useMemo(
    () => BLUE_LED_COMPARISON.find((c) => c.id === modeId) ?? BLUE_LED_COMPARISON[2],
    [modeId]
  );

  // Exact circuit computation
  const alpha = rv3Pct / 100;
  const wiperDeg = Math.round(alpha * 270);
  const vzV =
    activeCase.ledDrop_V *
    ((activeCase.r11_kOhm + alpha * activeCase.rv3_kOhm) / activeCase.rTot_kOhm);
  const vmRawV = 11 * levelV - 10 * vzV;
  const isSaturatedLow = vmRawV <= 0;
  const isClampedHigh = vmRawV >= OPAMP_MAX_V;
  const vmClampedV = Math.max(0, Math.min(OPAMP_MAX_V, vmRawV));

  // Count how many 9 V comparator thresholds (T1..T4) are crossed
  const litCount = useMemo(
    () => METER_STEPS.filter((step) => vmClampedV >= step.thresholdV).length,
    [vmClampedV]
  );

  // Notify parent (e.g. M4 3D PCB LED sync) without unstable callback dependency loops
  const cbRef = useRef(onSignalLevelChange);
  cbRef.current = onSignalLevelChange;
  useEffect(() => {
    cbRef.current?.(litCount);
  }, [litCount]);

  // Helper: compute optimal RV3% to zero v_M = 0.20 V at current rest LEVEL (1.06 V)
  const handleAutoZeroAtRest = (targetMode: ProofModeId = modeId) => {
    const cfg = BLUE_LED_COMPARISON.find((c) => c.id === targetMode) ?? activeCase;
    const vzReq = (11 * REST_LEVEL_V - REST_TARGET_VM_V) / 10; // 1.146 V ≈ 1.15 V
    const rawAlpha =
      ((vzReq / cfg.ledDrop_V) * cfg.rTot_kOhm - cfg.r11_kOhm) / cfg.rv3_kOhm;
    const clampedPct = Math.round(Math.max(0, Math.min(1, rawAlpha)) * 100);
    setLevelV(REST_LEVEL_V);
    setRv3Pct(clampedPct);
  };

  const handleSelectMode = (nextMode: ProofModeId) => {
    setModeId(nextMode);
    // Automatically show what happens when trying to calibrate rest LEVEL = 1.06 V in each mode
    handleAutoZeroAtRest(nextMode);
  };

  const d5Color = activeCase.ledType.startsWith('Blue') ? '#38BDF8' : '#EF4444';
  const showUnmodifiedFailBanner = modeId === 'unmodified-blue';

  return (
    <div
      className={`overflow-hidden rounded-2xl border border-white/[0.08] bg-[#09090B] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ${className}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] bg-[#09090B] px-5 py-4">
        <div className="flex items-center gap-3">
          <span
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.09] bg-[#121215]"
            style={{ color: 'var(--accent-led, #22C55E)' }}
          >
            <Sliders className="h-4 w-4" />
          </span>
          <div>
            <h3 className="font-display text-base font-semibold tracking-[-0.02em] text-[#FAFAFA]">
              Blue Reference LED (2.6 V) + R11 Engineering Proof Simulator
            </h3>
            <p className="text-[15px] leading-snug text-[#A1A1AA]">
              Interactive 3-mode verification of LM358 zeroing, single-supply saturation &amp; 9 V LM339 LED thresholds.
            </p>
          </div>
        </div>

        {/* 3-Mode Segmented Toggle */}
        <div
          role="tablist"
          aria-label="Zero reference circuit configuration"
          className="inline-flex flex-wrap gap-1 rounded-lg border border-white/[0.09] bg-[#000000] p-1"
        >
          {BLUE_LED_COMPARISON.map((c) => {
            const active = modeId === c.id;
            const meta = MODE_LABELS[c.id];
            const accentColor =
              c.status === 'failure'
                ? '#EF4444'
                : c.status === 'final'
                  ? '#22C55E'
                  : '#A1A1AA';
            return (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectMode(c.id)}
                className={`cursor-pointer rounded-lg border px-3 py-1.5 text-left transition-colors ${
                  active
                    ? 'border-white/20 bg-[#16161A] text-[#FAFAFA]'
                    : 'border-transparent bg-transparent text-[#A1A1AA] hover:bg-[#121215] hover:text-[#FAFAFA]'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold leading-tight">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{
                      backgroundColor: accentColor,
                      opacity: active ? 1 : 0.65,
                    }}
                  />
                  {meta.short}
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-[#71717A]">{meta.sub}</div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-5 p-5">
        {/* Governing KaTeX Equations Strip */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#000000] px-4 py-3.5">
            <div className="min-w-0 overflow-x-auto overflow-y-hidden py-1 pr-2 text-[15px] text-[#FAFAFA]">
              <MathFormula tex={String.raw`v_M = 11\,\text{LEVEL} - 10\,V_Z`} />
            </div>
            <span className="shrink-0 font-mono text-xs text-[#A1A1AA]">
              Rest: 0.20 V @ 1.06 V
            </span>
          </div>
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#000000] px-4 py-3.5">
            <div className="min-w-0 overflow-x-auto overflow-y-hidden py-1 pr-2 text-[15px] text-[#FAFAFA]">
              <MathFormula
                tex={String.raw`V_Z = V_{\text{ref}} \cdot \frac{R_{11} + \alpha\,R_{V3}}{R_{10} + R_{V3} + R_{11}}`}
              />
            </div>
            <span className="shrink-0 font-mono text-xs tabular-nums text-[#A1A1AA]">
              R<sub>tot</sub> = {activeCase.rTot_kOhm.toFixed(1)} kΩ
            </span>
          </div>
        </div>

        {/* Mode Status Banner */}
        {showUnmodifiedFailBanner ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/[0.12] bg-[#121215] px-4 py-3.5"
          >
            <div className="flex items-start gap-3">
              <AlertOctagon className="mt-0.5 h-5 w-5 shrink-0 text-[#EF4444]" />
              <div>
                <div className="font-mono text-xs font-semibold uppercase tracking-wide text-[#FAFAFA] sm:text-[13px]">
                  FAIL · LM358 Saturates to 0 V — LEDs Stuck OFF at 1.06 V Rest
                </div>
                <p className="mt-1 text-[15px] leading-relaxed text-[#A1A1AA]">
                  V<sub>Z,min</sub> = 1.23 V &gt; 1.15 V required (min zeroable LEVEL = 1.13 V &gt; 1.06 V). Even at RV3 = 0%, 11(1.06) − 10(1.23) = −0.60 V pins single-supply LM358 to 0 V.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleSelectMode('final-fix')}
              className="shrink-0 cursor-pointer rounded-lg bg-[#FAFAFA] px-4 py-2 font-mono text-xs font-semibold text-[#000000] transition-colors hover:bg-white/90"
            >
              Apply R11 = 10 kΩ Fix →
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#121215] px-4 py-3.5">
            <div className="flex items-start gap-3">
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0"
                style={{ color: modeId === 'final-fix' ? '#22C55E' : '#A1A1AA' }}
              />
              <div>
                <div className="font-mono text-xs font-semibold text-[#FAFAFA] sm:text-[13px]">
                  {modeId === 'final-fix'
                    ? 'PASS · +71% Wider Zeroing Range (LEVEL ∈ [0.90, 1.78] V · Width 0.88 V)'
                    : 'BASELINE · LAB5 Original Red LED (LEVEL ∈ [0.79, 1.30] V · Width 0.51 V)'}
                </div>
                <p className="mt-1 text-[15px] leading-relaxed text-[#A1A1AA]">{activeCase.verdict}</p>
              </div>
            </div>
            <span className="rounded-lg border border-white/[0.1] bg-[#09090B] px-3 py-1 font-mono text-xs tabular-nums text-[#A1A1AA]">
              {activeCase.sensitivity_mVPerDeg.toFixed(1)} mV/deg
            </span>
          </div>
        )}

        {/* Interactive Sliders + Live Telemetry + 5-LED Bar */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Interactive Controls */}
          <div className="space-y-4 lg:col-span-6">
            {/* RV3 Slider */}
            <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121215] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="rv3-slider" className="text-[15px] font-medium text-[#FAFAFA]">
                  RV3 Zero Potentiometer (10 kΩ)
                </label>
                <div className="flex items-center gap-2.5 font-mono text-xs tabular-nums">
                  <span className="text-[#A1A1AA]">
                    {rv3Pct}% ({wiperDeg}°)
                  </span>
                  <span className="font-semibold text-[#FAFAFA]">V_Z = {vzV.toFixed(2)} V</span>
                </div>
              </div>
              <input
                id="rv3-slider"
                type="range"
                min={0}
                max={100}
                step={1}
                value={rv3Pct}
                onChange={(e) => setRv3Pct(Number(e.target.value))}
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#27272A]"
                style={{ accentColor: '#FAFAFA' }}
              />
              <div className="flex items-center justify-between font-mono text-xs tabular-nums text-[#71717A]">
                <span>0% · {activeCase.vzMin_V.toFixed(2)} V</span>
                <span>Span {activeCase.vzSpan_V.toFixed(2)} V</span>
                <span>100% · {activeCase.vzMax_V.toFixed(2)} V</span>
              </div>
            </div>

            {/* Simulated LEVEL Slider */}
            <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121215] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="level-slider" className="text-[15px] font-medium text-[#FAFAFA]">
                  Simulated Detector LEVEL Voltage
                </label>
                <span
                  className="font-mono text-sm font-semibold tabular-nums"
                  style={{ color: 'var(--accent-led, #22C55E)' }}
                >
                  {levelV.toFixed(2)} V
                </span>
              </div>
              <input
                id="level-slider"
                type="range"
                min={0.75}
                max={1.85}
                step={0.01}
                value={levelV}
                onChange={(e) => setLevelV(Number(e.target.value))}
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#27272A]"
                style={{ accentColor: 'var(--accent-led, #22C55E)' }}
              />
              <div className="flex items-center justify-between font-mono text-xs tabular-nums text-[#71717A]">
                <span>0.75 V (Low β)</span>
                <span>1.06 V (Rest)</span>
                <span>1.85 V (Strong AM)</span>
              </div>

              {/* Quick Signal Test Presets */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleAutoZeroAtRest(modeId)}
                  className="cursor-pointer rounded-lg border border-white/20 bg-[#16161A] px-2.5 py-1.5 font-mono text-xs font-medium text-[#FAFAFA] transition-colors hover:border-white/35"
                >
                  Zero @ 1.06 V
                </button>
                {[
                  { label: 'Weak (+55 mV)', v: 1.12 },
                  { label: 'Mid (+110 mV)', v: 1.17 },
                  { label: 'Strong (+230 mV)', v: 1.29 },
                  { label: 'Peak (+420 mV)', v: 1.48 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setLevelV(preset.v)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1.5 font-mono text-xs transition-colors ${
                      Math.abs(levelV - preset.v) < 0.006
                        ? 'border-white/25 bg-[#16161A] text-[#FAFAFA]'
                        : 'border-white/[0.08] bg-[#0C0C0E] text-[#A1A1AA] hover:border-white/[0.16] hover:bg-[#16161A] hover:text-[#FAFAFA]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Live Op-Amp Output + Mini 5-LED Signal Bar */}
          <div className="flex flex-col justify-between gap-4 lg:col-span-6">
            {/* Computed Telemetry Cards */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-white/[0.08] bg-[#000000] px-3.5 py-3.5">
                <div className="font-mono text-xs uppercase tracking-wider text-[#71717A]">
                  Buffer V<sub>Z</sub>
                </div>
                <div className="mt-1.5 font-mono text-lg font-bold tabular-nums text-[#FAFAFA]">
                  {vzV.toFixed(2)} V
                </div>
                <div className="mt-0.5 font-mono text-xs tabular-nums text-[#71717A]">
                  Req: 1.15 V
                </div>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-[#000000] px-3.5 py-3.5">
                <div className="font-mono text-xs uppercase tracking-wider text-[#71717A]">
                  LM358 v<sub>M</sub>
                </div>
                <div
                  className={`mt-1.5 font-mono text-lg font-bold tabular-nums ${
                    isSaturatedLow
                      ? 'text-[#EF4444]'
                      : isClampedHigh
                        ? 'text-[#EAB308]'
                        : 'text-[#FAFAFA]'
                  }`}
                >
                  {vmClampedV.toFixed(2)} V
                </div>
                <div className="mt-0.5 font-mono text-xs tabular-nums text-[#A1A1AA]">
                  {isSaturatedLow
                    ? `Sat 0V (${vmRawV.toFixed(2)}V)`
                    : isClampedHigh
                      ? 'Rail 6.8V max'
                      : 'Linear [0–6.8V]'}
                </div>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-[#000000] px-3.5 py-3.5">
                <div className="font-mono text-xs uppercase tracking-wider text-[#71717A]">
                  Meter Lock
                </div>
                <div className="mt-1.5 font-mono text-lg font-bold tabular-nums text-[#22C55E]">
                  {litCount} / 4
                </div>
                <div className="mt-0.5 font-mono text-xs text-[#A1A1AA]">
                  {litCount === 0 ? 'Rest / Idle' : litCount === 4 ? 'Peak Signal' : `T${litCount} Crossed`}
                </div>
              </div>
            </div>

            {/* Live Mini 5-LED Signal Bar (D5 Ref + D6–D9) */}
            <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#000000] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#FAFAFA]">
                  <Zap className="h-3.5 w-3.5 text-[#22C55E]" />
                  LIVE 5-LED ENCLOSURE BAR (9 V POST-D4 LADDER)
                </span>
                <span className="text-[#71717A]">~6 mA / LED</span>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {/* D5 Reference LED (Always ON) */}
                <div className="flex flex-col items-center gap-2 rounded-lg border border-white/[0.09] bg-[#09090B] px-1.5 py-3">
                  <div
                    className="h-5 w-5 rounded-full border border-white/30"
                    style={{
                      backgroundColor: d5Color,
                      boxShadow: `0 0 14px ${d5Color}99`,
                    }}
                  />
                  <div className="font-mono text-xs font-semibold text-[#FAFAFA]">D5 REF</div>
                  <div className="font-mono text-[11px] tabular-nums text-[#A1A1AA]">
                    {activeCase.ledDrop_V.toFixed(1)} V ON
                  </div>
                </div>

                {/* D6 Red -> D7 Orange -> D8 Yellow -> D9 Green */}
                {METER_STEPS.map((step) => {
                  const isOn = vmClampedV >= step.thresholdV;
                  return (
                    <div
                      key={step.tap}
                      className={`flex flex-col items-center gap-2 rounded-lg border px-1.5 py-3 transition-colors ${
                        isOn
                          ? 'border-white/20 bg-[#121215]'
                          : 'border-white/[0.06] bg-[#09090B]'
                      }`}
                    >
                      <div
                        className="h-5 w-5 rounded-full border transition-all duration-150"
                        style={{
                          backgroundColor: isOn ? step.hex : '#18181B',
                          borderColor: isOn ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.12)',
                          boxShadow: isOn ? `0 0 14px ${step.hex}AA` : 'none',
                        }}
                      />
                      <div className="font-mono text-xs font-semibold text-[#FAFAFA]">
                        {step.ledId} {step.ledShort}
                      </div>
                      <div
                        className={`font-mono text-[11px] tabular-nums ${
                          isOn ? 'text-[#FAFAFA]' : 'text-[#71717A]'
                        }`}
                      >
                        {step.tap} {step.thresholdV.toFixed(2)}V
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Visual Comparative Zeroable LEVEL Range Bar (All 3 Modes Side-by-Side) */}
        <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121215] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
            <span className="font-semibold text-[#FAFAFA]">
              ZEROABLE LEVEL WINDOW COMPARISON (FOR v<sub>M</sub> = 0.20 V REST)
            </span>
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1.5 text-[#A1A1AA]">
                <span className="inline-block h-0.5 w-2.5 bg-[#EAB308]" />
                Rest LEVEL = 1.06 V
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#FAFAFA]">
                <span className="inline-block h-2 w-2 rounded-full bg-white" />
                Current LEVEL = {levelV.toFixed(2)} V
              </span>
            </div>
          </div>

          <div className="space-y-2">
            {BLUE_LED_COMPARISON.map((c) => {
              const leftPct = toBarPct(c.levelMin_V);
              const widthPct = toBarPct(c.levelMax_V) - leftPct;
              const isSelected = c.id === modeId;
              const barColor =
                c.status === 'failure'
                  ? '#EF4444'
                  : c.status === 'final'
                    ? '#22C55E'
                    : '#A1A1AA';
              return (
                <div
                  key={c.id}
                  onClick={() => handleSelectMode(c.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelectMode(c.id);
                    }
                  }}
                  className={`grid cursor-pointer grid-cols-1 items-center gap-2 rounded-lg border px-3 py-2.5 transition-colors sm:grid-cols-12 ${
                    isSelected
                      ? 'border-white/20 bg-[#16161A]'
                      : 'border-white/[0.06] bg-[#09090B] hover:border-white/[0.14]'
                  }`}
                >
                  <div className="flex items-center justify-between sm:col-span-3 sm:block">
                    <div className="text-xs font-semibold text-[#FAFAFA]">
                      {MODE_LABELS[c.id].short}
                    </div>
                    <div className="font-mono text-[11px] tabular-nums text-[#A1A1AA]">
                      [{c.levelMin_V.toFixed(2)}, {c.levelMax_V.toFixed(2)}] V · Δ{c.levelWidth_V.toFixed(2)} V
                    </div>
                  </div>

                  <div className="relative h-6 rounded-lg border border-white/[0.08] bg-[#000000] sm:col-span-9">
                    {/* Mode's Zeroable Range Bar */}
                    <div
                      className="absolute bottom-1 top-1 rounded"
                      style={{
                        left: `${leftPct}%`,
                        width: `${widthPct}%`,
                        backgroundColor: `${barColor}2B`,
                        border: `1.5px solid ${barColor}`,
                      }}
                    />
                    {/* 1.06 V Rest Reference Marker */}
                    <div
                      className="absolute bottom-0 top-0 border-l-2 border-dashed border-[#EAB308]"
                      style={{ left: `${toBarPct(REST_LEVEL_V)}%` }}
                    />
                    {/* Current Slider LEVEL Marker */}
                    <div
                      className="absolute bottom-0.5 top-0.5 w-0.5 bg-white"
                      style={{ left: `${toBarPct(levelV)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Axis Scale Footer */}
          <div className="grid grid-cols-1 gap-2 font-mono text-xs tabular-nums text-[#71717A] sm:grid-cols-12">
            <div className="hidden sm:col-span-3 sm:block" />
            <div className="flex justify-between px-1 sm:col-span-9">
              <span>0.70 V</span>
              <span>0.95 V</span>
              <span>1.20 V</span>
              <span>1.45 V</span>
              <span>1.70 V</span>
              <span>1.95 V</span>
            </div>
          </div>
        </div>

        {/* Candid Engineering Trade-Off Footnote */}
        <div className="flex items-start gap-3 rounded-xl border border-white/[0.08] bg-[#121215] px-4 py-3.5 text-[15px] leading-relaxed text-[#A1A1AA]">
          <Info className="mt-1 h-4 w-4 shrink-0 text-[#71717A]" />
          <div>
            <span className="font-semibold text-[#FAFAFA]">Candid Engineering Trade-Off:</span>{' '}
            Lowering <span className="font-mono text-[13px] text-[#FAFAFA]">R11</span> from{' '}
            <span className="font-mono text-[13px] text-[#FAFAFA]">15 kΩ → 10 kΩ</span> expands zeroable{' '}
            <span className="font-mono text-[13px] text-[#FAFAFA]">LEVEL</span> by{' '}
            <span className="font-mono text-[13px] text-[#22C55E]">+71%</span> (0.90–1.78 V) at the cost of
            higher trim sensitivity (<span className="font-mono text-[13px] text-[#FAFAFA]">35.9 mV/deg</span>{' '}
            vs <span className="font-mono text-[13px] text-[#FAFAFA]">21.0 mV/deg</span> original), requiring a
            lighter touch on <span className="font-mono text-[13px] text-[#FAFAFA]">RV3</span>. Raising{' '}
            <span className="font-mono text-[13px] text-[#FAFAFA]">R10 = 22 kΩ</span> instead would have
            preserved the original 21 mV/deg feel, but would have sacrificed upper{' '}
            <span className="font-mono text-[13px] text-[#FAFAFA]">LEVEL</span> headroom needed for unified 9 V
            operation across varying <span className="font-mono text-[13px] text-[#FAFAFA]">2N3904</span> β
            batches (~150–350).
          </div>
        </div>
      </div>
    </div>
  );
}
