import { useEffect, useState, type ReactNode } from 'react';
import { Menu, X } from 'lucide-react';
import {
  MILESTONE_THEMES,
  NAV_ITEMS,
  type PageId,
} from '../../theme/milestonesTheme';

export interface NavbarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  hudSlot?: ReactNode;
}

export function Navbar({ activePage, onNavigate, hudSlot }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const activeTheme = MILESTONE_THEMES[activePage];

  // Close mobile drawer when active page changes
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [activePage]);

  // Close mobile drawer on Escape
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
    <header className="sticky top-0 z-40 w-full border-b border-white/[0.08] bg-black/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-[94vw] max-w-[1600px] items-center justify-between gap-3">
        {/* Left: Clean geometric brand wordmark + muted mono TEAM 23 (no bordered pill) */}
        <button
          type="button"
          onClick={() => handleSelectPage('home')}
          className="group flex min-w-0 shrink-0 cursor-pointer items-center gap-2.5 rounded-lg py-1.5 pr-1 text-left transition-opacity hover:opacity-90"
          aria-label="MW-AM Receiver — Return to Overview"
        >
          <span
            className="h-2 w-2 shrink-0 rounded-full transition-colors duration-500"
            style={{
              backgroundColor: 'var(--accent-led)',
              boxShadow: '0 0 8px var(--accent-led)',
            }}
            aria-hidden="true"
          />

          <span className="flex items-baseline gap-2.5">
            <span className="font-display text-sm font-semibold tracking-[-0.02em] text-[#FAFAFA] sm:text-[15px]">
              <span className="sm:hidden">MW-AM</span>
              <span className="hidden sm:inline">MW-AM RECEIVER</span>
            </span>

            <span className="hidden font-mono text-xs tracking-[0.04em] text-zinc-500 sm:inline">
              TEAM 23
            </span>
          </span>
        </button>

        {/* Center: Minimal horizontal text links (NO pill container, zero layoutId) */}
        <nav
          aria-label="Primary milestone navigation"
          className="hidden items-center gap-1 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = item.id === activePage;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectPage(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors duration-200 ${
                  isActive
                    ? 'bg-white/[0.06] text-[#FAFAFA]'
                    : 'text-[#A1A1AA] hover:bg-white/[0.03] hover:text-[#FAFAFA]'
                }`}
              >
                {isActive ? (
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full transition-colors duration-500"
                    style={{
                      backgroundColor: item.ledColor,
                      boxShadow: `0 0 6px ${item.ledColor}`,
                    }}
                    aria-hidden="true"
                  />
                ) : null}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right: Single mounted HUD slot + crisp rounded-lg mobile drawer trigger */}
        <div className="flex min-w-0 shrink-0 items-center justify-end gap-2">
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
            className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg border border-white/[0.12] bg-[#0C0C0E] px-2.5 text-[#FAFAFA] transition-colors hover:border-white/25 hover:bg-[#16161A] md:hidden"
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: activeTheme.ledColor }}
              aria-hidden="true"
            />
            <span className="font-mono text-xs font-medium text-[#FAFAFA]">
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
            <div className="flex items-center justify-between px-1 pb-1.5 font-mono text-xs text-zinc-500">
              <span>TEAM 23 · ELEG103</span>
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
                  className={`flex w-full cursor-pointer items-center justify-between rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                    isActive
                      ? 'border-white/[0.16] bg-white/[0.06] text-[#FAFAFA]'
                      : 'border-white/[0.06] bg-[#0C0C0E] text-[#A1A1AA] hover:border-white/[0.14] hover:bg-[#16161A] hover:text-[#FAFAFA]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{
                        backgroundColor: item.ledColor,
                        opacity: isActive ? 1 : 0.4,
                      }}
                      aria-hidden="true"
                    />
                    <span className="font-display text-sm font-semibold text-[#FAFAFA]">
                      {item.label}
                    </span>
                    <span className="font-mono text-xs text-[#A1A1AA]">
                      {item.stageHint}
                    </span>
                  </span>

                  <span className="font-mono text-xs text-zinc-500">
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
