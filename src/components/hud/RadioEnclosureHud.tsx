import { useState, type JSX } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export type NavPageId = 'home' | 'm1' | 'm2' | 'm3' | 'm4';

export interface RadioEnclosureHudProps {
  activePage: NavPageId;
  onNavigate: (page: NavPageId) => void;
  className?: string;
}

interface HudLedSpec {
  page: NavPageId;
  designator: 'D5' | 'D6' | 'D7' | 'D8' | 'D9';
  tooltip: string;
  color: string;
  dimColor: string;
  glowRgba: string;
  order: number;
}

const PAGE_INDEX: Record<NavPageId, number> = {
  home: 0,
  m1: 1,
  m2: 2,
  m3: 3,
  m4: 4,
};

const REF_LED: HudLedSpec = {
  page: 'home',
  designator: 'D5',
  tooltip: 'Overview · D5 Blue',
  color: '#38BDF8',
  dimColor: '#122836',
  glowRgba: 'rgba(56, 189, 248, 0.85)',
  order: 0,
};

const METER_LEDS: readonly HudLedSpec[] = [
  {
    page: 'm1',
    designator: 'D6',
    tooltip: 'M1 · D6 Red',
    color: '#EF4444',
    dimColor: '#331214',
    glowRgba: 'rgba(239, 68, 68, 0.85)',
    order: 1,
  },
  {
    page: 'm2',
    designator: 'D7',
    tooltip: 'M2 · D7 Orange',
    color: '#F97316',
    dimColor: '#361B0B',
    glowRgba: 'rgba(249, 115, 22, 0.85)',
    order: 2,
  },
  {
    page: 'm3',
    designator: 'D8',
    tooltip: 'M3 · D8 Amber',
    color: '#EAB308',
    dimColor: '#332809',
    glowRgba: 'rgba(234, 179, 8, 0.85)',
    order: 3,
  },
  {
    page: 'm4',
    designator: 'D9',
    tooltip: 'M4 · D9 Green',
    color: '#22C55E',
    dimColor: '#0E2B19',
    glowRgba: 'rgba(34, 197, 94, 0.92)',
    order: 4,
  },
] as const;

export function RadioEnclosureHud({
  activePage,
  onNavigate,
  className = '',
}: RadioEnclosureHudProps): JSX.Element {
  const [hoveredLed, setHoveredLed] = useState<HudLedSpec | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const activeIdx = PAGE_INDEX[activePage];
  const isPeakLock = activePage === 'm4';

  const renderLedButton = (led: HudLedSpec) => {
    const isLit = activeIdx >= led.order;
    const isCurrent = activePage === led.page;
    const isHovered = hoveredLed?.page === led.page;

    return (
      <button
        key={led.designator}
        type="button"
        onClick={() => onNavigate(led.page)}
        onMouseEnter={() => setHoveredLed(led)}
        onMouseLeave={() =>
          setHoveredLed((cur) => (cur?.page === led.page ? null : cur))
        }
        onFocus={() => setHoveredLed(led)}
        onBlur={() =>
          setHoveredLed((cur) => (cur?.page === led.page ? null : cur))
        }
        aria-label={`Navigate to ${led.tooltip}`}
        aria-current={isCurrent ? 'page' : undefined}
        title={led.tooltip}
        className="group relative flex h-6 w-4 cursor-pointer items-center justify-center rounded-md transition-transform duration-150 hover:scale-110"
      >
        {/* Emerald peak-lock pulse ring on D9 when all 5 LEDs are illuminated */}
        {isPeakLock && led.designator === 'D9' && !prefersReducedMotion && (
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute h-2.5 w-2.5 rounded-full border border-[#22C55E]"
            initial={{ scale: 1, opacity: 0.7 }}
            animate={{ scale: [1, 1.9, 1], opacity: [0.7, 0, 0.7] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          />
        )}

        {/* Physical circular LED glass dome */}
        <span
          aria-hidden="true"
          className="relative flex h-2 w-2 items-center justify-center rounded-full transition-all duration-500"
          style={{
            backgroundColor: isLit ? led.color : led.dimColor,
            boxShadow: isLit
              ? `0 0 ${isCurrent ? '9px' : '6px'} ${led.glowRgba}, inset 0 0 0 1px rgba(255,255,255,0.28)`
              : isHovered
                ? `inset 0 0 0 1px ${led.color}`
                : 'inset 0 0 0 1px rgba(255,255,255,0.12)',
          }}
        >
          {/* Specular filament highlight dot */}
          <span
            className="h-[2.5px] w-[2.5px] -translate-x-[0.5px] -translate-y-[0.5px] rounded-full bg-white transition-opacity duration-500"
            style={{ opacity: isLit ? 0.85 : 0.14 }}
          />
        </span>
      </button>
    );
  };

  return (
    <div
      className={`relative inline-flex select-none items-center ${className}`}
      role="group"
      aria-label="AM Radio 5-LED Signal Meter Navigation"
    >
      {/* Crisp industrial carbon HUD housing (rounded-lg, 5 circular LED dots) */}
      <div
        className="relative inline-flex h-8 items-center gap-1 rounded-lg border border-white/[0.10] bg-[#09090B] px-2.5 transition-all duration-500"
        style={
          isPeakLock
            ? {
                borderColor: 'rgba(34, 197, 94, 0.32)',
                boxShadow: '0 0 12px rgba(34, 197, 94, 0.14)',
              }
            : undefined
        }
      >
        {/* Reference LED: D5 Blue (always lit) */}
        {renderLedButton(REF_LED)}

        {/* Razor-thin 1px vertical divider separating D5 Reference from D6-D9 Signal Meter */}
        <span
          aria-hidden="true"
          className="mx-0.5 h-3.5 w-px shrink-0 bg-white/[0.12]"
        />

        {/* 4-LED Cumulative Signal Meter: D6 Red -> D7 Orange -> D8 Amber -> D9 Green */}
        <div className="flex items-center gap-0.5">
          {METER_LEDS.map((led) => renderLedButton(led))}
        </div>
      </div>

      {/* Hover / keyboard-focus telemetry tooltip */}
      {hoveredLed && (
        <div
          role="tooltip"
          className="pointer-events-none absolute right-0 top-[calc(100%+8px)] z-50 flex items-center gap-2 whitespace-nowrap rounded-lg border border-white/[0.12] bg-[#121215]/95 px-2.5 py-1 font-mono text-xs font-medium text-[#FAFAFA] shadow-xl backdrop-blur-md"
        >
          <span
            className="h-2 w-2 rounded-full"
            style={{
              backgroundColor: hoveredLed.color,
              boxShadow: `0 0 8px ${hoveredLed.glowRgba}`,
            }}
          />
          <span>{hoveredLed.tooltip}</span>
        </div>
      )}
    </div>
  );
}

export default RadioEnclosureHud;
