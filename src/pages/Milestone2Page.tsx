import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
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
import { MeasurementTable } from '../components/data/MeasurementTable';
import { InspectorModal } from '../components/layout/InspectorModal';
import { StageExpandModal } from '../components/layout/StageExpandModal';
import { BentoGallery } from '../components/media/BentoGallery';
import { getMilestoneById } from '../data/radioData';
import { getMeasurementsForMilestone } from '../data/measurements';
import { MEDIA_MANIFEST } from '../data/mediaManifest';

type StageView = 'breadboard' | 'schematic';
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

export function Milestone2Page() {
  const [stageView, setStageView] = useState<StageView>('breadboard');
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const prefersReduced = Boolean(useReducedMotion());

  const milestone = getMilestoneById('m2');
  const measurements = getMeasurementsForMilestone('m2');

  const stageToggleTabs = (
    <div
      role="tablist"
      aria-label="Milestone 2 hardware view"
      className="inline-flex items-center gap-1"
    >
      <button
        type="button"
        role="tab"
        aria-selected={stageView === 'breadboard'}
        onClick={() => setStageView('breadboard')}
        className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
          stageView === 'breadboard'
            ? 'border border-white/[0.14] bg-[#16161A] text-[#FAFAFA]'
            : 'border border-transparent text-zinc-400 hover:text-[#FAFAFA]'
        }`}
      >
        <Cpu className="h-3.5 w-3.5" strokeWidth={1.75} />
        <span>Breadboard</span>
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
            <span>M2 · LAB3 PART B</span>
          </p>

          <h1
            className="mt-3 font-display font-bold leading-[1.08] tracking-[-0.03em] text-[#FAFAFA]"
            style={{ fontSize: 'clamp(2.25rem, 3.8vw, 3.5rem)' }}
          >
            Board 1′ RF Amplifier &amp; Detector
          </h1>

          <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-zinc-400">
            Two self-biased 2N3904 common-emitter RF stages and a forward-biased
            1N4148 detector separating demodulated audio (OUT) from carrier DC
            strength (LEVEL).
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
        aria-label="Milestone 2 Interactive Hardware Showcase"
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

            <div className="flex items-center gap-3">
              <span className="hidden font-mono text-xs text-zinc-500 tabular-nums md:inline">
                1.000 MHz RF · TP2 ×10 Probe · 1000:1 Test Divider
              </span>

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
            {stageView === 'breadboard' ? (
              <BreadboardVisual stage="m2" />
            ) : (
              <InteractiveSchematic milestone="m2" />
            )}
          </div>
        </div>

        {/* Right (4 cols): 3 Ultra-Clean Borderless Key-Value Sections */}
        <div className="flex flex-col justify-center divide-y divide-white/[0.08] lg:col-span-4 lg:pl-2">
          <div className="py-5 first:pt-0">
            <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-zinc-500">
              Linear Q1 → Q2 Separation
            </p>
            <h2 className="mt-1.5 font-display text-lg font-semibold tracking-[-0.02em] text-[#FAFAFA]">
              Anti-Oscillation · ≥10 Empty Rows
            </h2>
            <p className="mt-1.5 text-[15px] leading-relaxed text-zinc-400">
              Straight-line layout and ≥15 cm spacing from L1 isolate input and
              output nodes to prevent parasitic 1 MHz feedback.
            </p>
          </div>

          <div className="py-5">
            <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-zinc-500">
              Cascaded RF Gain &amp; β ≈ 350
            </p>
            <h2 className="mt-1.5 font-display text-lg font-semibold tracking-[-0.02em] text-[#FAFAFA]">
              2× 2N3904 CE · RV1 1 kΩ
            </h2>
            <p className="mt-1.5 text-[15px] leading-relaxed text-zinc-400">
              Self-biased collector-feedback stages behind the 1 kΩ RF input
              potentiometer lift microvolt carriers across the MW band.
            </p>
          </div>

          <div className="py-5 last:pb-0">
            <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-zinc-500">
              DC Tuning &amp; AC Audio Split
            </p>
            <h2 className="mt-1.5 font-display text-lg font-semibold tracking-[-0.02em] text-[#FAFAFA]">
              Biased 1N4148 · LEVEL &amp; OUT
            </h2>
            <p className="mt-1.5 text-[15px] leading-relaxed text-zinc-400">
              Forward-biased by Q2 DC to remove diode dead zone, feeding LEVEL
              signal strength and AC-coupled OUT audio simultaneously.
            </p>
          </div>
        </div>
      </motion.section>

      {/* Milestone Gallery */}
      <div className="mt-14">
        <BentoGallery
          items={MEDIA_MANIFEST.m2}
          variant="milestone"
          eyebrow="BENCH EVIDENCE"
          heading="M2 Breadboard & 1 MHz Scope"
        />
      </div>

      {/* On-Demand Modal: Official LAB3 Measurement Tables */}
      <InspectorModal
        open={activeModal === 'measurements'}
        onClose={() => setActiveModal(null)}
        size="xl"
        title="M2 Official Lab Measurements"
        eyebrow="LAB3 · PART B"
        subtitle="DC operating point, wideband RF voltage gain, 1 MHz detector linearity, and M1+M2 loop coupling tables (Tables 4–7)."
      >
        <div className="space-y-6">
          {measurements.tables.map((table) => (
            <MeasurementTable key={table.id} table={table} />
          ))}
        </div>
      </InspectorModal>

      {/* On-Demand Modal: Equations, Anti-Oscillation & High-Beta Behavior, Key Parts */}
      <InspectorModal
        open={activeModal === 'notes'}
        onClose={() => setActiveModal(null)}
        size="xl"
        title="M2 RF Theory, Layout & β Behavior"
        eyebrow="2× 2N3904 · BOARD 1′"
        subtitle="Collector-feedback bias equations, ≥10-row anti-oscillation geometry, real-world β ≈ 350 voltage shift on 4.5 V, and key component values."
      >
        <div className="space-y-8">
          <section aria-label="RF Bias Equations" className="space-y-4">
            <h3 className="font-display text-lg font-semibold text-[#FAFAFA]">
              RF Bias &amp; Attenuation Equations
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

          <section aria-label="Stability and Transistor Beta" className="space-y-4">
            <h3 className="font-display text-lg font-semibold text-[#FAFAFA]">
              RF Stability &amp; High Real-World 2N3904 β (≈350) Analysis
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

          <section aria-label="Key Components" className="space-y-4">
            <h3 className="font-display text-lg font-semibold text-[#FAFAFA]">
              Key Stage Components
            </h3>
            <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#09090B]">
              <table className="w-full min-w-[540px] border-collapse text-left text-base">
                <thead>
                  <tr className="border-b border-white/[0.08] bg-[#121215] font-mono text-xs uppercase tracking-[0.06em] text-zinc-500">
                    <th className="px-4 py-3">Designator</th>
                    <th className="px-4 py-3">Value</th>
                    <th className="px-4 py-3">Circuit Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {milestone.components.map((comp) => (
                    <tr key={comp.designator}>
                      <td className="px-4 py-3 font-mono text-sm font-semibold text-[#FAFAFA]">
                        {comp.designator}
                      </td>
                      <td className="px-4 py-3 font-mono text-sm text-zinc-300">
                        {comp.value}
                      </td>
                      <td className="px-4 py-3 text-zinc-400">{comp.role}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </InspectorModal>

      {/* Fullscreen Interactive Stage Expand Modal */}
      <StageExpandModal
        open={isExpanded}
        onClose={() => setIsExpanded(false)}
        enableZoomPan={true}
        eyebrow="M2 · LAB3 PART B"
        title={
          stageView === 'breadboard'
            ? "Board 1′ RF Amplifier Breadboard"
            : 'M2 Interactive Vector Schematic'
        }
        headerControls={stageToggleTabs}
      >
        <div key={stageView} className="mx-auto w-full max-w-[1320px]">
          {stageView === 'breadboard' ? (
            <BreadboardVisual stage="m2" />
          ) : (
            <InteractiveSchematic milestone="m2" />
          )}
        </div>
      </StageExpandModal>
    </div>
  );
}

export default Milestone2Page;
