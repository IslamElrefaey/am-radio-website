import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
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
import { BentoGallery } from '../components/media/BentoGallery';
import { getMilestoneById } from '../data/radioData';
import { getMeasurementsForMilestone } from '../data/measurements';
import { ESP32_TEST_ASSET, MEDIA_MANIFEST } from '../data/mediaManifest';

type StageView = 'dotboard' | 'schematic';
type ActiveModal = null | 'measurements' | 'notes';

const REVEAL_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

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
  const prefersReduced = Boolean(useReducedMotion());

  const milestone = getMilestoneById('m3');
  const measurements = getMeasurementsForMilestone('m3');

  const stageToggleTabs = (
    <div
      role="tablist"
      aria-label="Milestone 3 hardware view"
      className="inline-flex items-center gap-1"
    >
      <button
        type="button"
        role="tab"
        aria-selected={stageView === 'dotboard'}
        onClick={() => setStageView('dotboard')}
        className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
          stageView === 'dotboard'
            ? 'border border-white/[0.14] bg-[#16161A] text-[#FAFAFA]'
            : 'border border-transparent text-zinc-400 hover:text-[#FAFAFA]'
        }`}
      >
        <Cpu className="h-3.5 w-3.5" strokeWidth={1.75} />
        <span>Dot-Board</span>
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={stageView === 'schematic'}
        onClick={() => setStageView('schematic')}
        className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
          stageView === 'schematic'
            ? 'border border-white/[0.14] bg-[#16161A] text-[#FAFAFA]'
            : 'border border-transparent text-zinc-400 hover:text-[#FAFAFA]'
        }`}
      >
        <CircuitBoard className="h-3.5 w-3.5" strokeWidth={1.75} />
        <span>Schematic</span>
      </button>
    </div>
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
      {/* Pure-Black Editorial Header (Zero Boxed Briefs) */}
      <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 max-w-3xl">
          <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.12em] text-zinc-500">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: 'var(--accent-led)' }}
              aria-hidden="true"
            />
            <span>M3 · LAB4 PART B</span>
          </p>

          <h1
            className="mt-3 font-display font-bold leading-[1.08] tracking-[-0.03em] text-[#FAFAFA]"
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
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/[0.12] bg-[#0C0C0E] px-4 py-2.5 text-[15px] font-medium text-[#E4E4E7] transition-colors hover:border-white/25 hover:bg-[#16161A]"
          >
            <ClipboardList className="h-4 w-4 text-zinc-400" strokeWidth={1.75} />
            <span>Measurements</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('notes')}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/[0.12] bg-[#0C0C0E] px-4 py-2.5 text-[15px] font-medium text-[#E4E4E7] transition-colors hover:border-white/25 hover:bg-[#16161A]"
          >
            <BookOpen className="h-4 w-4 text-zinc-400" strokeWidth={1.75} />
            <span>Engineering Notes</span>
          </button>
        </div>
      </header>

      {/* Balanced 12-Column Split Hardware Stage & Borderless Key-Value Stack */}
      <motion.section
        aria-label="Milestone 3 Interactive Hardware Showcase"
        initial={prefersReduced ? false : { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={
          prefersReduced
            ? { duration: 0 }
            : { duration: 0.55, ease: REVEAL_EASE }
        }
        className="mt-10 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12 lg:gap-8"
      >
        {/* Left (8 cols): Resend Showcase Frame */}
        <div className="flex flex-col overflow-hidden rounded-2xl border border-white/[0.09] bg-[#09090B] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] lg:col-span-8">
          {/* Slim 44px Control Bar */}
          <div className="flex min-h-[44px] items-center justify-between gap-2 border-b border-white/[0.08] px-4 py-1.5">
            {stageToggleTabs}

            <div className="flex items-center gap-2.5">
              {stageView === 'dotboard' && (
                <button
                  type="button"
                  onClick={() => setShowTraces((v) => !v)}
                  aria-pressed={showTraces}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#0C0C0E] px-2.5 py-1 font-mono text-xs text-[#E4E4E7] transition-colors hover:border-white/25 hover:bg-[#16161A] hover:text-[#FAFAFA]"
                >
                  {showTraces ? (
                    <Eye className="h-3.5 w-3.5 text-[#EAB308]" />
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
                className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-white/[0.12] bg-[#0C0C0E] p-1.5 text-zinc-300 transition-colors hover:border-white/25 hover:bg-[#16161A] hover:text-white"
              >
                <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            </div>
          </div>

          {/* Flush Interactive Hardware Stage */}
          <div className="flex min-h-[380px] flex-1 flex-col justify-center">
            {stageView === 'dotboard' ? (
              <DotBoardVisual showTraces={showTraces} />
            ) : (
              <InteractiveSchematic milestone="m3" />
            )}
          </div>
        </div>

        {/* Right (4 cols): 3 Ultra-Clean Borderless Key-Value Sections */}
        <div className="flex flex-col justify-center divide-y divide-white/[0.08] lg:col-span-4 lg:pl-2">
          <div className="py-5 first:pt-0">
            <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-zinc-500">
              100 <span className="normal-case">µH</span> Choke + Zobel · 8 Ω
            </p>
            <h2 className="mt-1.5 font-display text-lg font-semibold tracking-[-0.02em] text-[#FAFAFA]">
              LM386N-1 · Gain 200 (46 dB)
            </h2>
            <p className="mt-1.5 text-[15px] leading-relaxed text-zinc-400">
              Audio power stage with input 7.23 kHz LPF and output choke/Zobel
              stopping speaker-lead RF feedback into L1.
            </p>
          </div>

          <div className="py-5">
            <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-zinc-500">
              Soldered M2 + M3 · C15 220 <span className="normal-case">µF</span>
            </p>
            <h2 className="mt-1.5 font-display text-lg font-semibold tracking-[-0.02em] text-[#FAFAFA]">
              Unified Dot-Board · Added D3
            </h2>
            <p className="mt-1.5 text-[15px] leading-relaxed text-zinc-400">
              Compact hand-soldered perfboard integrating Board 1′ and audio
              drive with D3 reverse-polarity protection.
            </p>
          </div>

          <div className="py-5 last:pb-0">
            <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-zinc-500">
              Local AM Carrier Inside College Walls
            </p>
            <h2 className="mt-1.5 font-display text-lg font-semibold tracking-[-0.02em] text-[#FAFAFA]">
              ESP32 Indoor TX · Bench Test
            </h2>
            <p className="mt-1.5 text-[15px] leading-relaxed text-zinc-400">
              Concrete blocks outdoor MW broadcasts indoors, so Team 23 injected
              a local ESP32 AM signal at the bench.
            </p>
            <button
              type="button"
              onClick={handleJumpToEspVideo}
              className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg font-mono text-xs font-medium text-[#FAFAFA] underline decoration-white/25 underline-offset-4 transition-colors hover:decoration-[#EAB308]"
            >
              <span>Jump to ESP32 Test Video</span>
              <ArrowDown
                className="h-3.5 w-3.5"
                style={{ color: 'var(--accent-led)' }}
                strokeWidth={2}
              />
            </button>
          </div>
        </div>
      </motion.section>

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
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#0C0C0E] px-2.5 py-1.5 font-mono text-xs text-[#E4E4E7] transition-colors hover:border-white/25 hover:bg-[#16161A] hover:text-[#FAFAFA]"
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
        <div key={stageView} className="mx-auto w-full max-w-[1320px]">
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
