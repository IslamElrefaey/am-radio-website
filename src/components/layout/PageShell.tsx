import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import {
  getAdjacentPages,
  MILESTONE_THEMES,
  type PageId,
} from '../../theme/milestonesTheme';
import { Navbar } from './Navbar';

export interface PageShellProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  hudSlot?: ReactNode;
  hideFooter?: boolean;
  children: ReactNode;
}

const ROUTE_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function PageShell({
  activePage,
  onNavigate,
  hudSlot,
  hideFooter = false,
  children,
}: PageShellProps) {
  const prefersReduced = useReducedMotion();
  const theme = MILESTONE_THEMES[activePage];
  const { prev, next } = getAdjacentPages(activePage);
  const prevTheme = prev ? MILESTONE_THEMES[prev] : null;
  const nextTheme = next ? MILESTONE_THEMES[next] : null;

  // Apply dynamic 5% LED semantic tokens to document root (500ms CSS @property crossfade)
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.page = activePage;
    root.style.setProperty('--accent-led', theme.ledColor);
    root.style.setProperty('--accent-glow', `rgba(${theme.ledRgb}, 0.14)`);
    root.style.setProperty('--accent-soft', `rgba(${theme.ledRgb}, 0.08)`);
    root.style.setProperty('--accent-border', `rgba(${theme.ledRgb}, 0.3)`);
    root.style.setProperty('--accent-rgb', theme.ledRgb);
  }, [activePage, theme]);

  // Native instant scroll reset to top on every route switch (NO Lenis)
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [activePage]);

  const shellAccentStyle = {
    '--accent-led': theme.ledColor,
    '--accent-glow': `rgba(${theme.ledRgb}, 0.14)`,
    '--accent-soft': `rgba(${theme.ledRgb}, 0.08)`,
    '--accent-border': `rgba(${theme.ledRgb}, 0.3)`,
    '--accent-rgb': theme.ledRgb,
  } as CSSProperties;

  return (
    <div
      data-page={activePage}
      style={shellAccentStyle}
      className="relative flex min-h-dvh flex-col bg-black text-[#FAFAFA]"
    >
      {/* Whisper-soft radial ambient LED halo at top (opacity <= 0.14, 500ms smooth transition) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-16 z-0 h-[360px] overflow-hidden"
      >
        <div
          className="h-full w-full transition-opacity duration-500"
          style={{
            opacity: activePage === 'm4' ? 0.14 : 0.11,
            background:
              'radial-gradient(ellipse 64% 90% at 50% 0%, var(--accent-led), transparent 72%)',
          }}
        />
      </div>

      {/* Single sticky monochrome navbar */}
      <Navbar
        activePage={activePage}
        onNavigate={onNavigate}
        hudSlot={hudSlot}
      />

      {/* Calm, silky non-blocking keyed Framer Motion entrance (NEVER AnimatePresence mode="wait") */}
      <main className="relative z-10 flex-1">
        <motion.div
          key={activePage}
          initial={prefersReduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            prefersReduced
              ? { duration: 0 }
              : { duration: 0.35, ease: ROUTE_EASE }
          }
          className="w-full"
        >
          {children}
        </motion.div>
      </main>

      {/* Clean minimal borderless bottom pagination footer (no boxed cards) */}
      {!hideFooter ? (
        <footer className="relative z-10 mt-20 bg-black">
          <div className="mx-auto w-[94vw] max-w-[1600px] border-t border-white/[0.08] py-8">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-6">
                {prevTheme ? (
                  <button
                    type="button"
                    onClick={() => onNavigate(prevTheme.id)}
                    className="group inline-flex cursor-pointer items-center gap-2 rounded-lg py-1 text-left transition-colors hover:text-[#FAFAFA]"
                  >
                    <ArrowLeft
                      className="h-4 w-4 text-zinc-500 transition-transform duration-200 group-hover:-translate-x-0.5 group-hover:text-[#FAFAFA]"
                      strokeWidth={1.75}
                    />
                    <span className="font-mono text-xs text-zinc-500">
                      Prev:
                    </span>
                    <span className="font-display text-sm font-medium text-[#A1A1AA] transition-colors group-hover:text-[#FAFAFA]">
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
                    className="group inline-flex cursor-pointer items-center gap-2.5 rounded-lg py-1 text-right transition-colors"
                  >
                    <span className="font-mono text-xs text-zinc-500">
                      Next:
                    </span>
                    <span className="font-display text-base font-semibold text-[#FAFAFA] transition-opacity group-hover:opacity-85">
                      {nextTheme.code} · {nextTheme.fullTitle}
                    </span>
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: nextTheme.ledColor }}
                      aria-hidden="true"
                    />
                    <ArrowRight
                      className="h-4 w-4 text-[#A1A1AA] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#FAFAFA]"
                      strokeWidth={1.75}
                    />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigate('home')}
                    className="group inline-flex cursor-pointer items-center gap-2.5 rounded-lg py-1 text-right transition-colors"
                  >
                    <span className="font-mono text-xs text-zinc-500">
                      Back to:
                    </span>
                    <span className="font-display text-base font-semibold text-[#FAFAFA] transition-opacity group-hover:opacity-85">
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
                      className="h-4 w-4 text-[#A1A1AA] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#FAFAFA]"
                      strokeWidth={1.75}
                    />
                  </button>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2 border-t border-white/[0.06] pt-5 font-mono text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
              <span>TEAM 23 · ELEG103 · Medium-Wave AM Receiver (531–1602 kHz)</span>
              <span className="inline-flex items-center gap-2 tabular-nums">
                <span
                  className="h-1.5 w-1.5 rounded-full transition-colors duration-500"
                  style={{ backgroundColor: 'var(--accent-led)' }}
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
