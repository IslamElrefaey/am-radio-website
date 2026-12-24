import { useEffect, useState, type ReactNode } from 'react';
import { Menu, X } from 'lucide-react';
import {
  MILESTONE_THEMES,
  NAV_ITEMS,
  type PageId,
} from '../../theme/milestonesTheme';
import { useSlidingIndicator } from './SlidingRail';

export interface NavbarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  hudSlot?: ReactNode;
}

export function Navbar({ activePage, onNavigate, hudSlot }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const activeTheme = MILESTONE_THEMES[activePage];
  const { railRef, setItemRef, rect, animate } = useSlidingIndicator(activePage);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [activePage]);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const handleSelectPage = (page: PageId) => {
    setMobileMenuOpen(false);
    if (page !== activePage) {
      onNavigate(page);
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/[0.08] bg-black/82 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-[94vw] max-w-[1600px] items-center justify-between gap-3">
        {/* Left: Strictly pure text ONLY (zero logo, zero icon, zero dot) */}
        <button
          type="button"
          onClick={() => handleSelectPage('home')}
          className="group flex min-w-0 shrink-0 cursor-pointer items-baseline gap-2.5 py-1.5 text-left transition-opacity hover:opacity-90"
          aria-label="MW-AM Receiver — Return to Overview"
        >
          <span className="font-display text-sm font-semibold tracking-[0.03em] text-[#F4F1EA] sm:text-[15.5px]">
            <span className="sm:hidden">MW-AM</span>
            <span className="hidden sm:inline">MW-AM RECEIVER</span>
          </span>

          <span className="hidden font-mono text-[11px] uppercase tracking-[0.15em] text-zinc-500 sm:inline">
            TEAM 23
          </span>
        </button>

        {/* Center: Scaled-Up Recessed Hardware Switch Rail with Gliding Active Indicator */}
        <nav
          aria-label="Primary milestone navigation"
          className="hidden md:flex md:items-center"
        >
          <div
            ref={railRef}
            className="hw-recessed-rail h-[44px]"
          >
            {/* Single persistent gliding active indicator fill + 2px top inner LED bar (never re-keyed) */}
            <div
              aria-hidden="true"
              className="hw-rail-glide"
              style={{
                opacity: rect.ready ? 1 : 0,
                width: `${rect.width}px`,
                transform: `translate3d(${rect.left}px, 0, 0)`,
                transition: animate
                  ? 'transform 300ms cubic-bezier(0.22, 1, 0.36, 1), width 300ms cubic-bezier(0.22, 1, 0.36, 1)'
                  : 'none',
              }}
            >
              <div
                className="hw-rail-glide-led"
                style={{
                  backgroundColor: activeTheme.ledColor,
                  boxShadow: `0 1px 12px rgba(${activeTheme.ledRgb}, 0.78)`,
                }}
              />
            </div>

            {NAV_ITEMS.map((item, idx) => {
              const isActive = item.id === activePage;
              return (
                <button
                  key={item.id}
                  ref={setItemRef(item.id)}
                  type="button"
                  onClick={() => handleSelectPage(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`hw-rail-segment flex h-full cursor-pointer items-center justify-center bg-transparent px-3.5 text-left lg:px-4 ${
                    idx > 0 ? 'border-l border-white/[0.08]' : ''
                  } ${
                    isActive
                      ? ''
                      : 'text-zinc-400 hover:bg-white/[0.025] hover:text-[#F4F1EA]'
                  }`}
                >
                  <span className="hw-rail-inner flex-col items-start justify-center gap-0.5 leading-none">
                    <span
                      className="font-mono text-[10px] font-medium tracking-[0.14em] tabular-nums transition-colors duration-200"
                      style={{
                        color: isActive ? item.activeTint : '#71717A',
                        opacity: isActive ? 0.92 : 1,
                      }}
                    >
                      {item.railIndex}
                    </span>
                    <span
                      className="font-mono text-[12px] font-medium tracking-[0.04em] whitespace-nowrap transition-colors duration-200"
                      style={isActive ? { color: item.activeTint } : undefined}
                    >
                      {item.railLabel}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Right: Muted band readout + compact 5-LED indicator pill + mobile menu trigger */}
        <div className="flex min-w-0 shrink-0 items-center justify-end gap-3">
          <span className="hidden font-mono text-[11px] tracking-[0.14em] text-zinc-500 tabular-nums xl:inline-block">
            531–1602 kHz
          </span>

          {hudSlot ? (
            <div className="flex min-w-0 shrink-0 items-center">{hudSlot}</div>
          ) : null}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={
              mobileMenuOpen
                ? 'Close milestone navigation menu'
                : 'Open milestone navigation menu'
            }
            className="hw-switch inline-flex h-8 cursor-pointer items-center gap-2 px-2.5 text-[#F4F1EA] md:hidden"
          >
            <span
              className="font-mono text-xs font-medium uppercase tracking-[0.12em]"
              style={{ color: activeTheme.activeTint }}
            >
              {activeTheme.code}
            </span>
            {mobileMenuOpen ? (
              <X className="h-4 w-4 text-[#A1A1AA]" strokeWidth={1.75} />
            ) : (
              <Menu className="h-4 w-4 text-[#A1A1AA]" strokeWidth={1.75} />
            )}
          </button>
        </div>
      </div>

      {/* Collapsible mobile navigation drawer (< md) */}
      {mobileMenuOpen ? (
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile milestone navigation"
          className="border-t border-white/[0.08] bg-[#09090B]/95 py-3 backdrop-blur-xl md:hidden"
        >
          <div className="mx-auto w-[94vw] max-w-[1600px] space-y-1.5">
            <div className="flex items-center justify-between px-1 pb-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
              <span>TEAM 23 · 531–1602 kHz</span>
              <span>{activeTheme.ledName}</span>
            </div>

            {NAV_ITEMS.map((item) => {
              const isActive = item.id === activePage;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectPage(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`hw-nav-switch flex w-full cursor-pointer items-center justify-between px-3.5 py-2.5 text-left ${
                    isActive
                      ? ''
                      : 'border-white/[0.07] bg-[#0C0C0E] text-[#A1A1AA] hover:text-[#F4F1EA]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span
                      className="font-mono text-[11px] font-medium tracking-[0.14em] tabular-nums"
                      style={{
                        color: isActive ? item.activeTint : '#71717A',
                      }}
                    >
                      {item.railIndex}
                    </span>
                    <span
                      className="font-mono text-sm font-medium"
                      style={{
                        color: isActive ? item.activeTint : '#F4F1EA',
                      }}
                    >
                      {item.railLabel}
                    </span>
                    <span className="font-mono text-xs text-zinc-500">
                      {item.stageHint}
                    </span>
                  </span>

                  <span className="font-mono text-xs uppercase tracking-[0.12em] text-zinc-500">
                    {item.ledDesignator}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      ) : null}
    </header>
  );
}

export default Navbar;
