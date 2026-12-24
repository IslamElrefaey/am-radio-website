import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import katex from 'katex';
import {
  Box,
  CheckCircle2,
  CircuitBoard,
  ClipboardList,
  FileText,
  Maximize2,
  Sliders,
} from 'lucide-react';
import {
  FinalPcbScene,
  type PcbHotspotId,
} from '../components/three/FinalPcbScene';
import { InteractiveSchematic } from '../components/schematics/InteractiveSchematic';
import { FullRadioSchematic } from '../components/schematics/FullRadioSchematic';
import { ZeroModProofWidget } from '../components/simulators/ZeroModProofWidget';
import { AudioShowcaseCard } from '../components/media/AudioShowcaseCard';
import { MeasurementTable } from '../components/data/MeasurementTable';
import { InspectorModal } from '../components/layout/InspectorModal';
import { StageExpandModal } from '../components/layout/StageExpandModal';
import {
  LabSpecCard,
  ScrollReveal,
  ShowcaseCrosshairs,
  useProximityCard,
} from '../components/layout/LabPrimitives';
import {
  SlidingSegmentedControl,
  type SlidingToggleOption,
} from '../components/layout/SlidingRail';
import { ScrambleText } from '../components/layout/ScrambleText';
import { BentoGallery } from '../components/media/BentoGallery';
import {
  ENGINEERING_MODIFICATIONS,
  LADDER_THRESHOLD_COMPARISON,
  getMilestoneById,
} from '../data/radioData';
import { getMeasurementsForMilestone } from '../data/measurements';
import { FEATURED_AUDIO_ASSET, MEDIA_MANIFEST } from '../data/mediaManifest';

type M4StageView = '3d' | 'schematic' | 'full-schematic';
type ActiveModal = null | 'measurements' | 'mods';

function FormulaBlock({ latex }: { latex: string }) {
  const html = useMemo(
    () => katex.renderToString(latex, { displayMode: true, throwOnError: false }),
    [latex],
  );
  return (
    <div
      className="min-w-0 max-w-full overflow-x-auto overflow-y-hidden py-1"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export function Milestone4Page() {
  // Celebratory default: 5/5 LEDs active (D5 Blue + D6..D9 lit on the 3D PCB)
  const [signalLevel, setSignalLevel] = useState<number>(4);
  const [activeHotspot, setActiveHotspot] = useState<PcbHotspotId | null>(null);
  const [viewMode, setViewMode] = useState<M4StageView>('3d');
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);
  const showcaseRef = useProximityCard<HTMLDivElement>();

  // Defer WebGL Canvas initialization briefly on M4 entry so the 300ms navbar
  // glide completes at a butter-smooth 60fps without main-thread shader stall.
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
    if (prefersReduced) {
      setCanvasReady(true);
      return;
    }
    const timer = window.setTimeout(() => setCanvasReady(true), 240);
    return () => window.clearTimeout(timer);
  }, []);

  // Guard initial ZeroModProofWidget mount emission so opening the modal does not
  // override the user's current 3D PCB LED level until a slider changes.
  const lastWidgetLevelRef = useRef<number | null>(null);
  const handleZeroWidgetSignalChange = useCallback((nextLevel: number) => {
    if (lastWidgetLevelRef.current === null) {
      lastWidgetLevelRef.current = nextLevel;
      return;
    }
    if (lastWidgetLevelRef.current === nextLevel) {
      return;
    }
    lastWidgetLevelRef.current = nextLevel;
    setSignalLevel(nextLevel);
  }, []);

  const milestone = getMilestoneById('m4');
  const measurements = getMeasurementsForMilestone('m4');

  // Real hardware photos & field demos only (ZERO Proteus renders, ZERO duplicate featured video)
  const m4HardwareGalleryItems = useMemo(
    () => MEDIA_MANIFEST.m4.filter((item) => !item.audioFeatured),
    [],
  );

  const litCount = signalLevel + 1;

  const handleOpenFullSchematicFromMods = useCallback(() => {
    setActiveModal(null);
    setViewMode('full-schematic');
    setIsExpanded(true);
  }, []);

  const stageOptions = useMemo<readonly SlidingToggleOption<M4StageView>[]>(
    () => [
      {
        id: '3d',
        label: '3D PCB',
        icon: <Box className="h-3.5 w-3.5" strokeWidth={1.75} />,
      },
      {
        id: 'schematic',
        label: 'M4 Meter Schematic',
        icon: <CircuitBoard className="h-3.5 w-3.5" strokeWidth={1.75} />,
      },
      {
        id: 'full-schematic',
        label: 'Full Radio Schematic',
        icon: <FileText className="h-3.5 w-3.5" strokeWidth={1.75} />,
      },
    ],
    [],
  );

  const stageTabs = (
    <SlidingSegmentedControl
      ariaLabel="Milestone 4 hardware view"
      options={stageOptions}
      value={viewMode}
      onChange={setViewMode}
    />
  );

  const modalEyebrow =
    viewMode === '3d'
      ? 'FINAL UNIFIED 9 V PCB · INTERACTIVE 3D'
      : viewMode === 'schematic'
        ? 'M4 · LAB5 PART B · VECTOR SCHEMATIC'
        : 'UNIFIED 9 V AM RADIO · M1–M4 VECTOR SCHEMATIC';

  const modalTitle =
    viewMode === '3d'
      ? 'Team 23 AM Radio PCB'
      : viewMode === 'schematic'
        ? 'M4 Signal Meter Vector Schematic'
        : 'Full Unified AM Radio Schematic';

  return (
    <div className="mx-auto w-[94vw] max-w-[1600px] pt-12 pb-16">
      {/* Pure-Black Editorial Header */}
      <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 max-w-3xl">
          <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-zinc-500 tabular-nums">
            <span
              className="h-2 w-2 rounded-full transition-colors duration-400"
              style={{
                backgroundColor: 'var(--accent-hex)',
                boxShadow: '0 0 8px var(--accent-hex)',
              }}
              aria-hidden="true"
            />
            <ScrambleText text={`M4 · LAB5 PART B · ${litCount}/5 LEDS ACTIVE`} />
          </p>

          <h1
            className="mt-3 font-display font-bold leading-[1.08] tracking-[-0.025em] text-[#F4F1EA]"
            style={{ fontSize: 'clamp(2.25rem, 3.8vw, 3.5rem)' }}
          >
            Signal Meter &amp; Final 3D PCB
          </h1>

          <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-zinc-400">
            LM358 zero-subtracting meter and LM339 4-LED ladder unified with
            M1–M3 on Team 23’s single-sided 9 V custom etched PCB.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveModal('measurements')}
            className="hw-switch-primary inline-flex cursor-pointer items-center gap-2 px-4 py-2.5 text-[15px] font-medium"
          >
            <ClipboardList
              className="h-4 w-4 transition-colors duration-400"
              style={{ color: 'var(--accent-hex)' }}
              strokeWidth={1.75}
            />
            <span>Measurements</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('mods')}
            className="hw-switch inline-flex cursor-pointer items-center gap-2 px-4 py-2.5 text-[15px] font-medium"
          >
            <Sliders className="h-4 w-4 text-zinc-400" strokeWidth={1.75} />
            <span>Mods &amp; Math</span>
          </button>
        </div>
      </header>

      {/* Balanced 12-Column Split 3D PCB / Schematic Showcase & Precision Spec Stack */}
      <ScrollReveal
        as="section"
        aria-label="Milestone 4 Interactive 3D PCB Showcase"
        className="mt-10 grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8"
      >
        {/* Left (8 cols): Clean Flat Neutral #09090B Showcase Frame + 4-Corner Crosshairs + Proximity Border */}
        <div
          ref={showcaseRef}
          className="hw-proximity-card flex flex-col overflow-hidden rounded-2xl border border-white/[0.10] bg-[#09090B] lg:col-span-8"
        >
          {/* Slim Control Bar */}
          <div className="flex min-h-[48px] shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] px-3 py-1.5 sm:px-4">
            {stageTabs}

            <button
              type="button"
              onClick={() => setIsExpanded(true)}
              title="Expand Fullscreen"
              aria-label="Expand Fullscreen"
              className="hw-switch inline-flex cursor-pointer items-center justify-center p-1.5 text-zinc-300 hover:text-[#F4F1EA]"
            >
              <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>

          {/* Locked-height Interactive Hardware Stage (0px shift across all 3 views, 200ms crossfade + micro-scale) */}
          <div className="relative h-[420px] w-full overflow-hidden bg-[#09090B] sm:h-[450px] lg:h-[470px]">
            <ShowcaseCrosshairs />

            {/* Persistent 3D PCB layer: stays mounted across tab switches (visibility:hidden + inert + paused),
                unmounts cleanly while expanded fullscreen so strictly one WebGL context is active at a time */}
            {!isExpanded && canvasReady ? (
              <div
                aria-hidden={viewMode !== '3d' || undefined}
                inert={viewMode !== '3d' ? true : undefined}
                className={`absolute inset-0 h-full w-full ${
                  viewMode === '3d'
                    ? 'stage-view-enter visible z-10'
                    : 'pointer-events-none invisible z-0'
                }`}
              >
                <FinalPcbScene
                  mode="interactive"
                  seamless={true}
                  fillContainer={true}
                  paused={viewMode !== '3d' || activeModal !== null}
                  signalLevel={signalLevel}
                  onSignalLevelChange={setSignalLevel}
                  activeHotspot={activeHotspot}
                  onSelectHotspot={setActiveHotspot}
                  className="h-full w-full"
                />
              </div>
            ) : null}

            {viewMode === '3d' ? (
              isExpanded ? (
                <div className="stage-view-enter relative z-10 flex h-full w-full flex-col items-center justify-center gap-2 bg-[#09090B] font-mono text-xs text-zinc-500">
                  <span>Inspecting 3D PCB in Fullscreen</span>
                </div>
              ) : !canvasReady ? (
                <div className="relative z-10 flex h-full w-full flex-col items-center justify-center gap-3 bg-[#09090B]">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-2 w-2 animate-pulse rounded-full bg-[#4ADE80]"
                      style={{ boxShadow: '0 0 8px rgba(74, 222, 128, 0.75)' }}
                      aria-hidden="true"
                    />
                    <span className="font-mono text-xs uppercase tracking-[0.16em] text-zinc-400">
                      LOADING 3D PCB...
                    </span>
                  </div>
                  <div className="h-[1px] w-36 overflow-hidden bg-white/[0.08]">
                    <div className="h-full w-1/2 animate-pulse bg-[#4ADE80]/80" />
                  </div>
                </div>
              ) : null
            ) : isExpanded ? (
              <div className="stage-view-enter relative z-10 flex h-full w-full flex-col items-center justify-center gap-2 bg-[#09090B] font-mono text-xs text-zinc-500">
                <span>
                  {viewMode === 'schematic'
                    ? 'Inspecting M4 Meter Schematic in Fullscreen'
                    : 'Inspecting Full Radio Schematic in Fullscreen'}
                </span>
              </div>
            ) : (
              <div key={viewMode} className="stage-view-enter relative z-10 h-full w-full">
                {viewMode === 'schematic' ? (
                  <InteractiveSchematic milestone="m4" />
                ) : (
                  <FullRadioSchematic heightClass="h-full" className="h-full" />
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right (4 cols): Top-aligned 3 Precision Numbered Spec Cards */}
        <div className="flex flex-col gap-3.5 lg:col-span-4">
          <LabSpecCard
            index="01"
            eyebrow="+71% Zeroing Range"
            title="Blue D5 + R11 = 10 kΩ"
            description="Lowering R11 from 15 kΩ to 10 kΩ restores full LEVEL baseline zeroing across the 2.6 V blue LED reference."
          />

          <LabSpecCard
            index="02"
            eyebrow="Anti-Motorboating & Isolation"
            title="C15 = 220 µF + D1/D3/D4"
            description="Pin-6 supply reservoir and per-stage isolation diodes eliminate low-frequency loudspeaker oscillation on one rail."
          />

          <LabSpecCard
            index="03"
            eyebrow="Single Battery · Jumpers"
            title="Unified 9 V + J1/J2"
            description="One 9 V power bus feeds M1–M4 while removable J1/J2 jumpers allow isolated stage-by-stage verification."
          />
        </div>
      </ScrollReveal>

      {/* Commanding Full-Width Cinema M4 Audio Showcase (DEFAULT Cinema Mode) */}
      <ScrollReveal className="mt-14">
        <AudioShowcaseCard
          asset={FEATURED_AUDIO_ASSET}
          suspended={isExpanded || activeModal !== null}
        />
      </ScrollReveal>

      {/* M4 Hardware Gallery (Zero Proteus Red-Box Renders, Zero Duplicate Video) */}
      <div className="mt-16">
        <BentoGallery
          items={m4HardwareGalleryItems}
          variant="milestone"
          eyebrow="FINAL HARDWARE"
          heading="Enclosed Radio & Custom PCB"
        />
      </div>

      {/* On-Demand Modal: Official LAB5 Dual 6 V vs Final Unified 9 V PCB Tables */}
      <InspectorModal
        open={activeModal === 'measurements'}
        onClose={() => setActiveModal(null)}
        size="xl"
        title="M4 Official Lab Measurements"
        eyebrow="LAB5 · 6 V vs 9 V PCB"
        subtitle="Side-by-side LAB5 Spec (6 V) and Final Unified PCB (9 V) bench record schemas (Tables 4, 5, and 6). All unrecorded slots render cleanly as —."
      >
        <div className="space-y-6">
          {measurements.tables.map((table) => (
            <MeasurementTable key={table.id} table={table} />
          ))}
        </div>
      </InspectorModal>

      {/* On-Demand Modal: Interactive Zeroing Proof, All 5 Mods & 6 V vs 9 V Ladder Table */}
      <InspectorModal
        open={activeModal === 'mods'}
        onClose={() => setActiveModal(null)}
        size="xl"
        title="Engineering Modifications & Zeroing Proof"
        eyebrow="5 MODS · BLUE D5 + R11"
        subtitle="Interactive Blue D5 (2.6 V) + R11 = 10 kΩ zeroing proof (synced to the 3D PCB LEDs), all five documented hardware modifications, and 6 V vs 9 V ladder thresholds."
      >
        <div className="space-y-10">
          {/* Quick 1-click Full Radio Schematic Inspector Action */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-5">
            <p className="font-mono text-xs text-zinc-400">
              Inspect every unified 9 V modification in context on the complete M1–M4 CAD schematic.
            </p>
            <button
              type="button"
              onClick={handleOpenFullSchematicFromMods}
              className="hw-switch inline-flex cursor-pointer items-center gap-2 px-3.5 py-2 font-mono text-xs font-medium uppercase tracking-[0.1em]"
            >
              <FileText className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />
              <span>View Full Radio Schematic</span>
            </button>
          </div>

          {/* Interactive Zeroing Proof Widget */}
          <ZeroModProofWidget
            onSignalLevelChange={handleZeroWidgetSignalChange}
          />

          {/* 5 Engineering Modifications Ledger */}
          <section aria-label="Five Hardware Modifications" className="space-y-4">
            <h3 className="font-display text-lg font-semibold text-[#FAFAFA]">
              Five Documented Hardware Modifications
            </h3>

            <div className="divide-y divide-white/[0.08] border-t border-white/[0.08]">
              {ENGINEERING_MODIFICATIONS.map((mod) => (
                <article key={mod.id} className="space-y-4 py-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="rounded-lg border border-white/[0.12] bg-[#09090B] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#FAFAFA]">
                        {mod.number}
                      </span>
                      <h4 className="font-display text-lg font-semibold text-[#FAFAFA]">
                        {mod.title}
                      </h4>
                    </div>

                    <span className="font-mono text-xs font-medium text-[#22C55E]">
                      {mod.highlightMetric}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    <div className="space-y-3 lg:col-span-6">
                      <p className="text-base leading-relaxed text-zinc-400">
                        <span className="font-mono text-xs font-semibold uppercase tracking-[0.05em] text-zinc-500">
                          Problem:{' '}
                        </span>
                        {mod.problem}
                      </p>
                      <p className="text-base leading-relaxed text-[#FAFAFA]">
                        <span className="font-mono text-xs font-semibold uppercase tracking-[0.05em] text-[#22C55E]">
                          Solution:{' '}
                        </span>
                        {mod.solution}
                      </p>
                    </div>

                    <div className="space-y-2.5 lg:col-span-6">
                      <ul className="space-y-1.5 text-base leading-relaxed text-zinc-400">
                        {mod.engineeringImpact.map((bullet) => (
                          <li key={bullet} className="flex items-start gap-2">
                            <CheckCircle2
                              className="mt-1 h-4 w-4 shrink-0 text-[#22C55E]"
                              strokeWidth={1.75}
                            />
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                      <p className="font-mono text-xs text-zinc-500">
                        Parts: {mod.designators.join(' · ')}
                      </p>
                    </div>
                  </div>

                  {mod.equations && mod.equations.length > 0 ? (
                    <div className="grid grid-cols-1 gap-4 pt-2 lg:grid-cols-2">
                      {mod.equations.map((eq) => (
                        <div
                          key={eq.id}
                          className="min-w-0 rounded-xl border border-white/[0.08] bg-[#09090B] p-4"
                        >
                          <span className="font-mono text-xs font-medium text-zinc-300">
                            {eq.title}
                          </span>
                          <div className="my-1 text-[#FAFAFA]">
                            <FormulaBlock latex={eq.latex} />
                          </div>
                          <p className="font-mono text-xs text-zinc-500">
                            {eq.variables}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : null}

                  {mod.tradeoffNote ? (
                    <p className="text-sm leading-relaxed text-zinc-500">
                      {mod.tradeoffNote}
                    </p>
                  ) : null}
                </article>
              ))}
            </div>
          </section>

          {/* 6 V vs 9 V Comparator Ladder Threshold Comparison Table */}
          <section
            aria-label="6V vs 9V Comparator Ladder Comparison"
            className="space-y-3"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-lg font-semibold text-[#FAFAFA]">
                Comparator Ladder Thresholds · 6 V Spec vs 9 V Unified PCB
              </h3>
              <span className="font-mono text-xs text-zinc-500">
                R15–R19 Total = 149 kΩ (~8.3 V Post-D4)
              </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#09090B]">
              <table className="w-full min-w-[580px] border-collapse text-left font-mono text-xs tabular-nums sm:text-sm">
                <thead>
                  <tr className="border-b border-white/[0.08] bg-[#121215] text-xs text-zinc-500">
                    <th className="px-4 py-3 font-semibold">Tap</th>
                    <th className="px-4 py-3 font-semibold">Comparator</th>
                    <th className="px-4 py-3 text-center font-semibold">
                      Ratio
                    </th>
                    <th className="px-4 py-3 text-right font-semibold">
                      6 V Spec
                    </th>
                    <th className="px-4 py-3 text-right font-semibold text-[#FAFAFA]">
                      9 V PCB
                    </th>
                    <th className="px-4 py-3 text-right font-semibold">
                      ΔLEVEL 6 V
                    </th>
                    <th className="px-4 py-3 text-right font-semibold text-[#22C55E]">
                      ΔLEVEL 9 V
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] bg-[#09090B]">
                  {LADDER_THRESHOLD_COMPARISON.map((row) => (
                    <tr key={row.tap}>
                      <td className="px-4 py-3 font-semibold text-[#FAFAFA]">
                        {row.tap}
                      </td>
                      <td className="px-4 py-3 text-zinc-300">
                        {row.comparator}
                      </td>
                      <td className="px-4 py-3 text-center text-zinc-500">
                        {row.ratioFraction}
                      </td>
                      <td className="px-4 py-3 text-right text-zinc-300">
                        {row.lab5_6V_V.toFixed(2)} V
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-[#FAFAFA]">
                        {row.final_9V_postD4_V.toFixed(2)} V
                      </td>
                      <td className="px-4 py-3 text-right text-zinc-500">
                        +{row.deltaLevel_6V_mV.toFixed(1)} mV
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-[#22C55E]">
                        +{row.deltaLevel_9V_mV.toFixed(1)} mV
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* M4 Governing Equations */}
          <section aria-label="Meter Governing Equations" className="space-y-4">
            <h3 className="font-display text-lg font-semibold text-[#FAFAFA]">
              Meter Transfer &amp; Smoothing Equations
            </h3>
            <div className="grid grid-cols-1 gap-6 border-t border-white/[0.08] pt-4 md:grid-cols-2">
              {milestone.equations.map((eq) => (
                <div
                  key={eq.id}
                  className="min-w-0 rounded-xl border border-white/[0.08] bg-[#09090B] p-4"
                >
                  <h4 className="font-display text-base font-semibold text-[#FAFAFA]">
                    {eq.title}
                  </h4>
                  <div className="my-1.5 text-[#FAFAFA]">
                    <FormulaBlock latex={eq.latex} />
                  </div>
                  <p className="font-mono text-xs leading-relaxed text-zinc-500">
                    {eq.variables}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </InspectorModal>

      {/* Fullscreen Interactive Stage Expand Modal (Single-Canvas Safe) */}
      <StageExpandModal
        open={isExpanded}
        onClose={() => setIsExpanded(false)}
        enableZoomPan={viewMode === 'schematic'}
        eyebrow={modalEyebrow}
        title={modalTitle}
        headerControls={stageTabs}
      >
        {isExpanded ? (
          viewMode === '3d' ? (
            <FinalPcbScene
              key="m4-modal-3d"
              mode="interactive"
              fullscreen={true}
              seamless={true}
              signalLevel={signalLevel}
              onSignalLevelChange={setSignalLevel}
              activeHotspot={activeHotspot}
              onSelectHotspot={setActiveHotspot}
              className="h-full w-full"
            />
          ) : viewMode === 'schematic' ? (
            <div
              key="m4-modal-schematic"
              className="stage-view-enter mx-auto h-[72vh] w-full max-w-[1360px]"
            >
              <InteractiveSchematic milestone="m4" />
            </div>
          ) : (
            <div key="m4-modal-full-schematic" className="stage-view-enter h-full w-full">
              <FullRadioSchematic heightClass="h-full" className="h-full" />
            </div>
          )
        ) : null}
      </StageExpandModal>
    </div>
  );
}

export default Milestone4Page;
