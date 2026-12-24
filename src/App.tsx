import {
  Suspense,
  lazy,
  startTransition,
  useCallback,
  useEffect,
  useState,
} from 'react';
import { PageShell } from './components/layout/PageShell';
import { RadioEnclosureHud } from './components/hud/RadioEnclosureHud';
import { MILESTONE_THEMES, type PageId } from './theme/milestonesTheme';
import { HomePage } from './pages/HomePage';
import { Milestone1Page } from './pages/Milestone1Page';
import { Milestone2Page } from './pages/Milestone2Page';
import { Milestone3Page } from './pages/Milestone3Page';

// Code-split Milestone4Page so Three.js / WebGL never loads on Overview or M1–M3
const Milestone4Page = lazy(() => import('./pages/Milestone4Page'));

const PAGE_TO_HASH: Record<PageId, string> = {
  home: '#overview',
  m1: '#m1',
  m2: '#m2',
  m3: '#m3',
  m4: '#m4',
};

function parseHashToPage(rawHash: string): PageId {
  const normalized = rawHash.replace(/^#/, '').trim().toLowerCase();

  switch (normalized) {
    case '':
    case 'home':
    case 'overview':
      return 'home';
    case 'm1':
    case 'milestone1':
    case 'milestone-1':
      return 'm1';
    case 'm2':
    case 'milestone2':
    case 'milestone-2':
      return 'm2';
    case 'm3':
    case 'milestone3':
    case 'milestone-3':
      return 'm3';
    case 'm4':
    case 'milestone4':
    case 'milestone-4':
      return 'm4';
    default:
      return 'home';
  }
}

function Milestone4Fallback() {
  return (
    <div className="mx-auto w-[94vw] max-w-[1600px] bg-black pt-12 pb-16">
      <div className="flex h-[540px] flex-col items-center justify-center gap-4 rounded-2xl border border-white/[0.09] bg-[#09090B] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
        <div className="flex items-center gap-2.5">
          <span
            className="h-2 w-2 animate-pulse rounded-full bg-[#22C55E]"
            aria-hidden="true"
          />
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#A1A1AA]">
            Initializing Final 3D PCB Workbench…
          </p>
        </div>
        <div className="h-0.5 w-40 overflow-hidden rounded-lg bg-white/[0.08]">
          <div className="h-full w-1/2 animate-pulse bg-[#22C55E]/70" />
        </div>
      </div>
    </div>
  );
}

export function App() {
  const initialPage =
    typeof window !== 'undefined' ? parseHashToPage(window.location.hash) : 'home';

  // Immediate visual route state (Navbar glide, active text tint, LED HUD, top halo start on frame 1)
  const [activePage, setActivePage] = useState<PageId>(initialPage);
  // Concurrent-transitioned page content so heavy M4 3D PCB mounting never freezes the 300ms glide
  const [renderedPage, setRenderedPage] = useState<PageId>(initialPage);

  // Synchronize route state with browser hash changes and back/forward navigation
  useEffect(() => {
    const syncFromHash = () => {
      const next = parseHashToPage(window.location.hash);
      setActivePage((current) => (current === next ? current : next));
      startTransition(() => {
        setRenderedPage((current) => (current === next ? current : next));
      });
    };

    window.addEventListener('hashchange', syncFromHash);
    window.addEventListener('popstate', syncFromHash);
    return () => {
      window.removeEventListener('hashchange', syncFromHash);
      window.removeEventListener('popstate', syncFromHash);
    };
  }, []);

  // Keep document title synchronized with active receiver stage
  useEffect(() => {
    const theme = MILESTONE_THEMES[activePage];
    document.title =
      activePage === 'home'
        ? 'MW-AM Receiver · Team 23 (ELEG103)'
        : `${theme.code} · ${theme.fullTitle} · Team 23`;
  }, [activePage]);

  const handleNavigate = useCallback((nextPage: PageId) => {
    setActivePage(nextPage);
    startTransition(() => {
      setRenderedPage(nextPage);
    });

    if (typeof window !== 'undefined') {
      const targetHash = PAGE_TO_HASH[nextPage];
      if (
        parseHashToPage(window.location.hash) !== nextPage ||
        window.location.hash !== targetHash
      ) {
        window.history.pushState(null, '', targetHash);
      }
    }
  }, []);

  const renderPage = () => {
    switch (renderedPage) {
      case 'home':
        return <HomePage onNavigate={handleNavigate} />;
      case 'm1':
        return <Milestone1Page />;
      case 'm2':
        return <Milestone2Page />;
      case 'm3':
        return <Milestone3Page />;
      case 'm4':
        return (
          <Suspense fallback={<Milestone4Fallback />}>
            <Milestone4Page />
          </Suspense>
        );
    }
  };

  return (
    <PageShell
      activePage={activePage}
      contentKey={renderedPage}
      onNavigate={handleNavigate}
      hudSlot={
        <RadioEnclosureHud
          activePage={activePage}
          onNavigate={handleNavigate}
        />
      }
    >
      {renderPage()}
    </PageShell>
  );
}

export default App;
