import { useMemo, useState } from 'react';
import katex from 'katex';
import {
  BookOpen,
  CircuitBoard,
  ClipboardList,
  Cpu,
  Maximize2,
} from 'lucide-react';
import { BreadboardVisual } from '../components/boards/BreadboardVisual';
import { InteractiveSchematic } from '../components/schematics/InteractiveSchematic';
import { TankTunerWidget } from '../components/simulators/TankTunerWidget';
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
import { getMilestoneById } from '../data/radioData';
import { getMeasurementsForMilestone } from '../data/measurements';
import { MEDIA_MANIFEST } from '../data/mediaManifest';

type StageView = 'breadboard' | 'schematic';
type ActiveModal = null | 'measurements' | 'notes';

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

export function Milestone1Page() {
  const [stageView, setStageView] = useState<StageView>('breadboard');
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const showcaseRef = useProximityCard<HTMLDivElement>();

  const milestone = getMilestoneById('m1');
  const measurements = getMeasurementsForMilestone('m1');

  const stageOptions = useMemo<readonly SlidingToggleOption<StageView>[]>(
    () => [
      {
        id: 'breadboard',
        label: 'Breadboard',
        icon: <Cpu className="h-3.5 w-3.5" strokeWidth={1.75} />,
      },
      {
        id: 'schematic',
        label: 'Schematic',
        icon: <CircuitBoard className="h-3.5 w-3.5" strokeWidth={1.75} />,
      },
    ],
    [],
  );

  const stageToggleTabs = (
    <SlidingSegmentedControl
      ariaLabel="Milestone 1 hardware view"
      options={stageOptions}
      value={stageView}
      onChange={setStageView}
    />
  );

  return (
    <div className="mx-auto w-[94vw] max-w-[1600px] pt-12 pb-16">
      {/* Pure-Black Editorial Header */}
      <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 max-w-3xl">
          <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-zinc-500">
            <span
              className="h-2 w-2 rounded-full transition-colors duration-400"
              style={{
                backgroundColor: 'var(--accent-hex)',
                boxShadow: '0 0 8px var(--accent-hex)',
              }}
              aria-hidden="true"
            />
            <ScrambleText text="M1 · LAB2 PART B" />
          </p>

          <h1
            className="mt-3 font-display font-bold leading-[1.08] tracking-[-0.025em] text-[#F4F1EA]"
            style={{ fontSize: 'clamp(2.25rem, 3.8vw, 3.5rem)' }}
          >
            Tuner &amp; Peak Detector
          </h1>

          <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-zinc-400">
            Hand-wound 75-turn PVC resonant tank tuned across 531–1602 kHz with
            a 1N60P germanium peak detector and automated ESP32 RF sweeps.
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
            onClick={() => setActiveModal('notes')}
            className="hw-switch inline-flex cursor-pointer items-center gap-2 px-4 py-2.5 text-[15px] font-medium"
          >
            <BookOpen className="h-4 w-4 text-zinc-400" strokeWidth={1.75} />
            <span>Engineering Notes</span>
          </button>
        </div>
      </header>

      {/* Balanced 12-Column Split Hardware Stage & Precision Spec Stack */}
      <ScrollReveal
        as="section"
        aria-label="Milestone 1 Interactive Hardware Showcase"
        className="mt-10 grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8"
      >
        {/* Left (8 cols): Clean Flat Neutral #09090B Showcase Frame + 4-Corner Crosshairs + Proximity Border */}
        <div
          ref={showcaseRef}
          className="hw-proximity-card flex flex-col overflow-hidden rounded-2xl border border-white/[0.10] bg-[#09090B] lg:col-span-8"
        >
          {/* Slim 44px Control Bar */}
          <div className="flex min-h-[48px] shrink-0 items-center justify-between gap-2 border-b border-white/[0.08] px-4 py-1.5">
            {stageToggleTabs}

            <div className="flex items-center gap-3">
              <span className="hidden font-mono text-[11px] uppercase tracking-[0.12em] text-zinc-500 tabular-nums md:inline">
                L ≈ 291.5 µH · TP1 ×10 · TP3 DC
              </span>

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
          </div>

          {/* Locked-height Interactive Hardware Stage (0px shift across views, 200ms crossfade + micro-scale) */}
          <div className="relative h-[340px] w-full overflow-hidden bg-[#09090B] sm:h-[400px] lg:h-[450px]">
            <ShowcaseCrosshairs />
            <div key={stageView} className="stage-view-enter h-full w-full">
              {isExpanded ? (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#09090B] font-mono text-xs text-zinc-500">
                  <span>
                    {stageView === 'breadboard'
                      ? 'Inspecting M1 Breadboard in Fullscreen'
                      : 'Inspecting M1 Schematic in Fullscreen'}
                  </span>
                </div>
              ) : stageView === 'breadboard' ? (
                <BreadboardVisual stage="m1" />
              ) : (
                <InteractiveSchematic milestone="m1" />
              )}
            </div>
          </div>
        </div>

        {/* Right (4 cols): Top-aligned 3 Precision Numbered Spec Cards */}
        <div className="flex flex-col gap-3.5 lg:col-span-4">
          <LabSpecCard
            index="01"
            eyebrow="531–1602 kHz Tuning"
            title="LC Tank · 75T + 20–280 pF"
            description="75-turn 0.3 mm copper coil on Ø50 mm PVC paired with VC1 covers the full medium-wave AM broadcast spectrum."
          />

          <LabSpecCard
            index="02"
            eyebrow="15 kΩ ∥ 3.3 nF · TP3"
            title="Peak Detector · 1N60P"
            description="Low-threshold germanium rectifier with τ = 49.5 µs envelope time constant converting RF carriers to clean DC and audio."
          />

          <LabSpecCard
            index="03"
            eyebrow="Automated RF Sweep"
            title="ESP32 Web App · 192.168.4.1"
            description="Local Wi-Fi UI drives the 5-turn excitation loop and logs live TP3 DC voltage over GPIO34 for rapid resonance peaking."
          />
        </div>
      </ScrollReveal>

      {/* Milestone Gallery */}
      <div className="mt-14">
        <BentoGallery
          items={MEDIA_MANIFEST.m1}
          variant="milestone"
          eyebrow="BENCH EVIDENCE"
          heading="M1 Hardware & ESP32 Sweeps"
        />
      </div>

      {/* On-Demand Modal: Official LAB2 Measurement Tables */}
      <InspectorModal
        open={activeModal === 'measurements'}
        onClose={() => setActiveModal(null)}
        size="xl"
        title="M1 Official Lab Measurements"
        eyebrow="LAB2 · PART B"
        subtitle="Official Part B bench schemas (Tables 4, 5, and 6). Unrecorded experimental slots render cleanly as — awaiting final lab verification."
      >
        <div className="space-y-6">
          {measurements.tables.map((table) => (
            <MeasurementTable key={table.id} table={table} />
          ))}
        </div>
      </InspectorModal>

      {/* On-Demand Modal: LC Simulator, Governing Equations & Bench Fixes */}
      <InspectorModal
        open={activeModal === 'notes'}
        onClose={() => setActiveModal(null)}
        size="xl"
        title="M1 Theory, Tuner Simulator & Fixes"
        eyebrow="LC RESONANCE & ESP32"
        subtitle="Interactive LC tank resonance calculator, governing Wheeler & detector equations, and bench instrumentation fixes."
      >
        <div className="space-y-8">
          <TankTunerWidget />

          <section aria-label="Governing Equations" className="space-y-4">
            <h3 className="font-display text-lg font-semibold text-[#FAFAFA]">
              Governing Equations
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

          <section aria-label="Challenges and Bench Fixes" className="space-y-4">
            <h3 className="font-display text-lg font-semibold text-[#FAFAFA]">
              Bench Challenges &amp; Engineering Fixes
            </h3>
            <div className="divide-y divide-white/[0.08] border-t border-white/[0.08]">
              {milestone.challengesAndFixes.map((item) => (
                <div
                  key={item.id}
                  className="grid grid-cols-1 gap-4 py-5 lg:grid-cols-12"
                >
                  <div className="space-y-1 lg:col-span-4">
                    <span className="font-mono text-xs font-medium text-zinc-500">
                      {item.category}
                    </span>
                    <h4 className="font-display text-base font-semibold text-[#FAFAFA]">
                      {item.title}
                    </h4>
                    <p className="text-base text-zinc-400">{item.symptom}</p>
                  </div>
                  <div className="space-y-1.5 lg:col-span-4">
                    <span className="font-mono text-xs uppercase tracking-[0.06em] text-zinc-500">
                      Root Cause
                    </span>
                    <p className="text-base leading-relaxed text-zinc-400">
                      {item.rootCause}
                    </p>
                  </div>
                  <div className="space-y-1.5 lg:col-span-4">
                    <span
                      className="font-mono text-xs uppercase tracking-[0.06em]"
                      style={{ color: 'var(--accent-led)' }}
                    >
                      Fix &amp; Impact
                    </span>
                    <p className="text-base leading-relaxed text-[#FAFAFA]">
                      {item.fix}
                    </p>
                    <p className="text-sm text-zinc-400">{item.impact}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </InspectorModal>

      {/* Fullscreen Interactive Stage Expand Modal */}
      <StageExpandModal
        open={isExpanded}
        onClose={() => setIsExpanded(false)}
        enableZoomPan={true}
        eyebrow="M1 · LAB2 PART B"
        title={
          stageView === 'breadboard'
            ? 'Tuner & Peak Detector Breadboard'
            : 'M1 Interactive Vector Schematic'
        }
        headerControls={stageToggleTabs}
      >
        <div key={stageView} className="stage-view-enter mx-auto h-[72vh] w-full max-w-[1360px]">
          {stageView === 'breadboard' ? (
            <BreadboardVisual stage="m1" />
          ) : (
            <InteractiveSchematic milestone="m1" />
          )}
        </div>
      </StageExpandModal>
    </div>
  );
}

export default Milestone1Page;
