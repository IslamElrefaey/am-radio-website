import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import {
  getAdjacentPages,
  MILESTONE_THEMES,
  PAGE_ORDER,
  type PageId,
} from '../../theme/milestonesTheme';
import {
  registerProximityGrid,
  startHardwareInteractionEngine,
} from '../../utils/proximityEngine';
import { Navbar } from './Navbar';

export interface PageShellProps {
  activePage: PageId;
  contentKey?: PageId;
  onNavigate: (page: PageId) => void;
  hudSlot?: ReactNode;
  hideFooter?: boolean;
  children: ReactNode;
}

export function PageShell({
  activePage,
  contentKey,
  onNavigate,
  hudSlot,
  hideFooter = false,
  children,
}: PageShellProps) {
  const effectiveContentKey = contentKey ?? activePage;
  const proximityGridRef = useRef<HTMLDivElement | null>(null);
  const theme = MILESTONE_THEMES[activePage];
  const { prev, next } = getAdjacentPages(activePage);
  const prevTheme = prev ? MILESTONE_THEMES[prev] : null;
  const nextTheme = next ? MILESTONE_THEMES[next] : null;

  // Apply centralized dynamic LED semantic tokens (only on route change, never on mousemove)
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.page = activePage;
    root.style.setProperty('--accent-hex', theme.ledColor);
    root.style.setProperty('--accent-led', theme.ledColor);
    root.style.setProperty('--accent-tint', theme.activeTint);
    root.style.setProperty('--accent-glow', `rgba(${theme.ledRgb}, 0.42)`);
    root.style.setProperty('--accent-soft', `rgba(${theme.ledRgb}, 0.18)`);
    root.style.setProperty('--accent-border', `rgba(${theme.ledRgb}, 0.45)`);
    root.style.setProperty('--accent-rgb', theme.ledRgb);
  }, [activePage, theme]);

  // Native instant scroll reset to top on every route switch
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [activePage]);

  // Mount single shared rAF pointer engine + delegated 130ms mechanical switch detent
  useEffect(() => {
    registerProximityGrid(proximityGridRef.current);
    const stop = startHardwareInteractionEngine();
    return () => {
      stop();
      registerProximityGrid(null);
    };
  }, []);

  const shellAccentStyle = {
    '--accent-hex': theme.ledColor,
    '--accent-led': theme.ledColor,
    '--accent-tint': theme.activeTint,
    '--accent-glow': `rgba(${theme.ledRgb}, 0.42)`,
    '--accent-soft': `rgba(${theme.ledRgb}, 0.18)`,
    '--accent-border': `rgba(${theme.ledRgb}, 0.45)`,
    '--accent-rgb': theme.ledRgb,
  } as CSSProperties;

  return (
    <div
      data-page={activePage}
      style={shellAccentStyle}
      className="relative flex min-h-dvh flex-col bg-black text-[#F4F1EA]"
    >
      {/* Crisp 1px illuminated milestone hairline along very top viewport edge (GPU opacity crossfade) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[1px]"
      >
        {PAGE_ORDER.map((id) => {
          const t = MILESTONE_THEMES[id];
          const isCurrent = id === activePage;
          return (
            <div
              key={`rim-${id}`}
              className="absolute inset-0 transition-opacity duration-350 ease-out"
              style={{
                opacity: isCurrent ? 1 : 0,
                background: `linear-gradient(90deg, transparent 0%, rgba(${t.ledRgb}, 0.72) 18%, ${t.ledColor} 50%, rgba(${t.ledRgb}, 0.72) 82%, transparent 100%)`,
                boxShadow: `0 1px 12px rgba(${t.ledRgb}, 0.65)`,
              }}
            />
          );
        })}
      </div>

      {/* Full-Page Fine Engineering Square Grid (38px, ~3.6% opacity) */}
      <div
        aria-hidden="true"
        className="lab-grid-base pointer-events-none fixed inset-0 z-0"
      />

      {/* Desktop-Only Cursor Proximity Grid Glow (bounded 570x570 layer snapped to exact 38px base grid) */}
      <div
        ref={proximityGridRef}
        aria-hidden="true"
        className="lab-grid-proximity pointer-events-none fixed top-0 left-0 z-0 h-[570px] w-[570px]"
        style={{ opacity: 0 }}
      />

      {/* Boosted Dual-Layer Top Ambient LED Halo (pure CSS radial-gradients, ZERO filter:blur, GPU opacity crossfade) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[520px] overflow-hidden"
      >
        {PAGE_ORDER.map((id) => {
          const t = MILESTONE_THEMES[id];
          const isCurrent = id === activePage;
          return (
            <div
              key={`halo-${id}`}
              className="absolute inset-0 transition-opacity duration-350 ease-out"
              style={{
                opacity: isCurrent ? 1 : 0,
                backgroundImage: `
                  radial-gradient(ellipse 46% 220px at 50% 0%, rgba(${t.ledRgb}, 0.42) 0%, rgba(${t.ledRgb}, 0.14) 48%, transparent 78%),
                  radial-gradient(ellipse 80% 500px at 50% 0%, rgba(${t.ledRgb}, 0.18) 0%, rgba(${t.ledRgb}, 0.06) 52%, transparent 78%)
                `,
              }}
            />
          );
        })}
      </div>

      {/* Single sticky monochrome navbar (AM Tuning Dial completely removed) */}
      <Navbar
        activePage={activePage}
        onNavigate={onNavigate}
        hudSlot={hudSlot}
      />

      {/* Instant, snappy non-blocking keyed CSS entrance (zero Framer Motion DOM retainers) */}
      <main className="relative z-10 flex-1">
        <div key={effectiveContentKey} className="route-view-enter w-full">
          {children}
        </div>
      </main>

      {/* Clean minimal borderless bottom pagination footer */}
      {!hideFooter ? (
        <footer className="relative z-10 mt-20 bg-transparent">
          <div className="mx-auto w-[94vw] max-w-[1600px] border-t border-white/[0.08] py-8">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-6">
                {prevTheme ? (
                  <button
                    type="button"
                    onClick={() => onNavigate(prevTheme.id)}
                    className="hw-nav-switch group inline-flex cursor-pointer items-center gap-2 px-2.5 py-1.5 text-left transition-colors hover:text-[#F4F1EA]"
                  >
                    <ArrowLeft
                      className="h-4 w-4 text-zinc-500 transition-transform duration-150 group-hover:-translate-x-0.5 group-hover:text-[#F4F1EA]"
                      strokeWidth={1.75}
                    />
                    <span className="font-mono text-xs uppercase tracking-[0.14em] text-zinc-500">
                      Prev:
                    </span>
                    <span className="font-display text-sm font-medium text-[#A1A1AA] transition-colors group-hover:text-[#F4F1EA]">
                      {prevTheme.code === 'OVW'
                        ? 'Overview'
                        : `${prevTheme.code} · ${prevTheme.fullTitle}`}
                    </span>
                  </button>
                ) : null}
              </div>

              <div className="flex items-center sm:justify-end">
                {nextTheme ? (
                  <button
                    type="button"
                    onClick={() => onNavigate(nextTheme.id)}
                    className="hw-nav-switch group inline-flex cursor-pointer items-center gap-2.5 px-3 py-1.5 text-right transition-colors"
                  >
                    <span className="font-mono text-xs uppercase tracking-[0.14em] text-zinc-500">
                      Next:
                    </span>
                    <span className="font-display text-base font-semibold text-[#F4F1EA] transition-opacity group-hover:opacity-85">
                      {nextTheme.code} · {nextTheme.fullTitle}
                    </span>
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: nextTheme.ledColor }}
                      aria-hidden="true"
                    />
                    <ArrowRight
                      className="h-4 w-4 text-[#A1A1AA] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#F4F1EA]"
                      strokeWidth={1.75}
                    />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigate('home')}
                    className="hw-nav-switch group inline-flex cursor-pointer items-center gap-2.5 px-3 py-1.5 text-right transition-colors"
                  >
                    <span className="font-mono text-xs uppercase tracking-[0.14em] text-zinc-500">
                      Back to:
                    </span>
                    <span className="font-display text-base font-semibold text-[#F4F1EA] transition-opacity group-hover:opacity-85">
                      Overview
                    </span>
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{
                        backgroundColor: MILESTONE_THEMES.home.ledColor,
                      }}
                      aria-hidden="true"
                    />
                    <ArrowRight
                      className="h-4 w-4 text-[#A1A1AA] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#F4F1EA]"
                      strokeWidth={1.75}
                    />
                  </button>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2 border-t border-white/[0.06] pt-5 font-mono text-xs uppercase tracking-[0.12em] text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
              <span>TEAM 23 · ELEG103 · Medium-Wave AM Receiver (531–1602 kHz)</span>
              <span className="inline-flex items-center gap-2 tabular-nums">
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: 'var(--accent-hex)' }}
                  aria-hidden="true"
                />
                <span>{theme.ledName}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#A1A1AA]">{theme.freqHint}</span>
              </span>
            </div>
          </div>
        </footer>
      ) : null}
    </div>
  );
}

export default PageShell;
