import { useMemo, useState } from 'react';
import katex from 'katex';
import {
  ArrowDown,
  BookOpen,
  CircuitBoard,
  ClipboardList,
  Cpu,
  Eye,
  EyeOff,
  Maximize2,
  Radio,
} from 'lucide-react';
import { DotBoardVisual } from '../components/boards/DotBoardVisual';
import { InteractiveSchematic } from '../components/schematics/InteractiveSchematic';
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
import { ESP32_TEST_ASSET, MEDIA_MANIFEST } from '../data/mediaManifest';

type StageView = 'dotboard' | 'schematic';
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

export function Milestone3Page() {
  const [stageView, setStageView] = useState<StageView>('dotboard');
  const [showTraces, setShowTraces] = useState<boolean>(true);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const showcaseRef = useProximityCard<HTMLDivElement>();

  const milestone = getMilestoneById('m3');
  const measurements = getMeasurementsForMilestone('m3');

  const stageOptions = useMemo<readonly SlidingToggleOption<StageView>[]>(
    () => [
      {
        id: 'dotboard',
        label: 'Dot-Board',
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
      ariaLabel="Milestone 3 hardware view"
      options={stageOptions}
      value={stageView}
      onChange={setStageView}
    />
  );

  const handleJumpToEspVideo = () => {
    const target = document.getElementById('m3-gallery');
    if (!target) return;
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  };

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
            <ScrambleText text="M3 · LAB4 PART B" />
          </p>

          <h1
            className="mt-3 font-display font-bold leading-[1.08] tracking-[-0.025em] text-[#F4F1EA]"
            style={{ fontSize: 'clamp(2.25rem, 3.8vw, 3.5rem)' }}
          >
            Soldered Dot-Board &amp; LM386 Audio
          </h1>

          <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-zinc-400">
            Unified hand-soldered dot-board combining Board 1′ with an LM386N-1
            audio power stage (Gain = 200), 100 µH RF choke, Zobel filter, and
            8 Ω speaker drive.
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
        aria-label="Milestone 3 Interactive Hardware Showcase"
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

            <div className="flex items-center gap-2.5">
              {stageView === 'dotboard' && (
                <button
                  type="button"
                  onClick={() => setShowTraces((v) => !v)}
                  aria-pressed={showTraces}
                  className="hw-switch inline-flex cursor-pointer items-center gap-1.5 px-2.5 py-1 font-mono text-xs uppercase tracking-[0.1em]"
                >
                  {showTraces ? (
                    <Eye
                      className="h-3.5 w-3.5 transition-colors duration-400"
                      style={{ color: 'var(--accent-hex)' }}
                    />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5 text-[#71717A]" />
                  )}
                  <span>Tracks: {showTraces ? 'ON' : 'OFF'}</span>
                </button>
              )}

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
                    {stageView === 'dotboard'
                      ? 'Inspecting M3 Dot-Board in Fullscreen'
                      : 'Inspecting M3 Schematic in Fullscreen'}
                  </span>
                </div>
              ) : stageView === 'dotboard' ? (
                <DotBoardVisual showTraces={showTraces} />
              ) : (
                <InteractiveSchematic milestone="m3" />
              )}
            </div>
          </div>
        </div>

        {/* Right (4 cols): Top-aligned 3 Precision Numbered Spec Cards (compact rhythm aligned with Dot-Board bottom) */}
        <div className="flex flex-col gap-2.5 lg:col-span-4">
          <LabSpecCard
            compact
            index="01"
            eyebrow={
              <>
                100 <span className="normal-case">µH</span> Choke + Zobel · 8 Ω
              </>
            }
            title="LM386N-1 · Gain 200 (46 dB)"
            description="Audio power stage with input 7.23 kHz LPF and output choke/Zobel stopping speaker-lead RF feedback into L1."
          />

          <LabSpecCard
            compact
            index="02"
            eyebrow={
              <>
                Soldered M2 + M3 · C15 220 <span className="normal-case">µF</span>
              </>
            }
            title="Unified Dot-Board · Added D3"
            description="Compact hand-soldered perfboard integrating Board 1′ and audio drive with D3 reverse-polarity protection."
          />

          <LabSpecCard
            compact
            index="03"
            eyebrow="Local AM Carrier Indoors"
            title="ESP32 Indoor TX · Bench Test"
            description="Concrete blocks outdoor MW broadcasts indoors, so Team 23 injected a local ESP32 AM signal at the bench."
            footer={
              <button
                type="button"
                onClick={handleJumpToEspVideo}
                className="hw-nav-switch inline-flex cursor-pointer items-center gap-1.5 px-1.5 py-0.5 font-mono text-[11.5px] font-medium uppercase tracking-[0.12em] text-[#F4F1EA] underline decoration-white/25 underline-offset-4 hover:decoration-[#EAB308]"
              >
                <span>Jump to ESP32 Test Video</span>
                <ArrowDown
                  className="h-3.5 w-3.5 transition-colors duration-400"
                  style={{ color: 'var(--accent-hex)' }}
                  strokeWidth={2}
                />
              </button>
            }
          />
        </div>
      </ScrollReveal>

      {/* Milestone Gallery (Leads with Annotated ESP32 TX Video) */}
      <div id="m3-gallery" className="mt-14 scroll-mt-20">
        <BentoGallery
          items={MEDIA_MANIFEST.m3}
          variant="milestone"
          eyebrow="BENCH EVIDENCE"
          heading="M3 Dot-Board & ESP32 Indoor TX"
        />
      </div>

      {/* On-Demand Modal: Official LAB4 Measurement Tables */}
      <InspectorModal
        open={activeModal === 'measurements'}
        onClose={() => setActiveModal(null)}
        size="xl"
        title="M3 Official Lab Measurements"
        eyebrow="LAB4 · PART B"
        subtitle="Soldered vs breadboard DC parity, 1 kHz standalone LM386 gain, and live window / indoor ESP32 reception logs (Tables 4–6)."
      >
        <div className="space-y-6">
          {measurements.tables.map((table) => (
            <MeasurementTable key={table.id} table={table} />
          ))}
        </div>
      </InspectorModal>

      {/* On-Demand Modal: Equations, Filtering, D3 Protection & ESP32 Indoor Test Notes */}
      <InspectorModal
        open={activeModal === 'notes'}
        onClose={() => setActiveModal(null)}
        size="xl"
        title="M3 Audio Theory, Filtering & Mods"
        eyebrow="LM386N-1 · GAIN = 200"
        subtitle="LM386 gain math (200 / 46 dB), 100 µH RF choke + Zobel stability, added D3 reverse-polarity protection, unified soldered dot-board, and indoor ESP32 test."
      >
        <div className="space-y-8">
          <section aria-label="Audio Gain Equations" className="space-y-4">
            <h3 className="font-display text-lg font-semibold text-[#FAFAFA]">
              Audio Gain &amp; RF Rejection Equations
            </h3>
            <div className="grid grid-cols-1 gap-6 border-t border-white/[0.08] pt-4 lg:grid-cols-3">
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

          <section
            aria-label="ESP32 Indoor Signal Generator Note"
            className="rounded-xl border border-white/[0.08] bg-[#09090B] p-5"
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <Radio
                className="h-4 w-4"
                style={{ color: 'var(--accent-led)' }}
                strokeWidth={2}
              />
              <h3 className="font-display text-base font-semibold text-[#FAFAFA]">
                ESP32 Indoor RF/AM Test Transmitter
              </h3>
              <span className="font-mono text-xs text-zinc-400">
                College Concrete Attenuation Workaround
              </span>
            </div>
            <p className="mt-2.5 max-w-[74ch] text-base leading-relaxed text-zinc-400">
              {ESP32_TEST_ASSET.caption}
            </p>
          </section>

          <section aria-label="Challenges and Bench Fixes" className="space-y-4">
            <h3 className="font-display text-lg font-semibold text-[#FAFAFA]">
              Soldering, RF Filtering &amp; Protection Fixes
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
        eyebrow="M3 · LAB4 PART B"
        title={
          stageView === 'dotboard'
            ? 'Soldered Dot-Board & LM386 Audio'
            : 'M3 Interactive Vector Schematic'
        }
        headerControls={
          <div className="flex flex-wrap items-center gap-2">
            {stageToggleTabs}
            {stageView === 'dotboard' && (
              <button
                type="button"
                onClick={() => setShowTraces((v) => !v)}
                aria-pressed={showTraces}
                className="hw-switch inline-flex cursor-pointer items-center gap-1.5 px-2.5 py-1.5 font-mono text-xs uppercase tracking-[0.1em]"
              >
                {showTraces ? (
                  <Eye className="h-3.5 w-3.5 text-[#EAB308]" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5 text-[#71717A]" />
                )}
                <span>Tracks: {showTraces ? 'ON' : 'OFF'}</span>
              </button>
            )}
          </div>
        }
      >
        <div key={stageView} className="stage-view-enter mx-auto h-[72vh] w-full max-w-[1360px]">
          {stageView === 'dotboard' ? (
            <DotBoardVisual showTraces={showTraces} />
          ) : (
            <InteractiveSchematic milestone="m3" />
          )}
        </div>
      </StageExpandModal>
    </div>
  );
}

export default Milestone3Page;
