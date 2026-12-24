import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import { ArrowRight, Cpu, Maximize2 } from 'lucide-react';
import { BentoGallery } from '../components/media/BentoGallery';
import { CinemaLightbox } from '../components/media/CinemaLightbox';
import { StageExpandModal } from '../components/layout/StageExpandModal';
import { ScrollReveal, useProximityCard } from '../components/layout/LabPrimitives';
import { ScrambleText } from '../components/layout/ScrambleText';
import type { PcbHotspotId } from '../components/three/FinalPcbScene';
import {
  HERO_PCB_MACRO_SRC,
  MEDIA_MANIFEST,
  TEAM_FACULTY_ASSET,
} from '../data/mediaManifest';
import { PROJECT_METADATA } from '../data/radioData';
import type { PageId } from '../theme/milestonesTheme';

const LazyFinalPcbScene = lazy(
  () => import('../components/three/FinalPcbScene'),
);

export interface HomePageProps {
  onNavigate: (page: PageId) => void;
}

const TEAM_LIGHTBOX_ITEMS = [TEAM_FACULTY_ASSET];

export function HomePage({ onNavigate }: HomePageProps) {
  const heroBgRef = useRef<HTMLImageElement | null>(null);
  const heroSectionRef = useRef<HTMLElement | null>(null);
  const heroParallaxRafRef = useRef<number | null>(null);
  const heroPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const teamCardRef = useProximityCard<HTMLButtonElement>();
  const reducedMotionRef = useRef(false);
  const [teamLightboxOpen, setTeamLightboxOpen] = useState(false);
  const [pcbModalOpen, setPcbModalOpen] = useState(false);
  const [pcbSignalLevel, setPcbSignalLevel] = useState(4);
  const [pcbHotspot, setPcbHotspot] = useState<PcbHotspotId | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      reducedMotionRef.current = mq.matches;
      if (mq.matches && heroBgRef.current) {
        heroBgRef.current.style.transform = 'translate3d(0px, 0px, 0px) scale(1)';
      }
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    return () => {
      if (heroParallaxRafRef.current !== null) {
        window.cancelAnimationFrame(heroParallaxRafRef.current);
        heroParallaxRafRef.current = null;
      }
    };
  }, []);

  const handleHeroPointerMove = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (reducedMotionRef.current || !heroBgRef.current) return;
      heroPointerRef.current.x = event.clientX;
      heroPointerRef.current.y = event.clientY;
      if (heroParallaxRafRef.current !== null) return;

      heroParallaxRafRef.current = window.requestAnimationFrame(() => {
        heroParallaxRafRef.current = null;
        const section = heroSectionRef.current;
        const img = heroBgRef.current;
        if (!section || !img || reducedMotionRef.current) return;
        const rect = section.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;

        const nx = ((heroPointerRef.current.x - rect.left) / rect.width) * 2 - 1;
        const ny = ((heroPointerRef.current.y - rect.top) / rect.height) * 2 - 1;
        const tx = (-nx * 10).toFixed(2);
        const ty = (-ny * 6).toFixed(2);

        img.style.transform = `translate3d(${tx}px, ${ty}px, 0px) scale(1.03)`;
      });
    },
    [],
  );

  const handleHeroPointerLeave = useCallback(() => {
    if (heroParallaxRafRef.current !== null) {
      window.cancelAnimationFrame(heroParallaxRafRef.current);
      heroParallaxRafRef.current = null;
    }
    if (reducedMotionRef.current || !heroBgRef.current) return;
    heroBgRef.current.style.transform = 'translate3d(0px, 0px, 0px) scale(1.03)';
  }, []);

  return (
    <div className="w-full bg-transparent">
      {/* Section 1: Precision Lab Hero (Transparent over Engineering Grid + Full-Bleed Right Macro PCB) */}
      <section
        ref={heroSectionRef}
        aria-labelledby="hero-title"
        onPointerMove={handleHeroPointerMove}
        onPointerLeave={handleHeroPointerLeave}
        className="relative flex min-h-[88vh] items-center overflow-hidden bg-transparent"
      >
        {/* Right ~60% full-bleed hardware macro cleanly alpha-masked on all 4 edges so the dead-center top ambient glow and grid stay unobstructed */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-full overflow-hidden opacity-40 lg:w-[62%] lg:opacity-100"
          style={{
            WebkitMaskImage:
              'linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.25) 22%, rgba(0,0,0,0.92) 55%, rgba(0,0,0,0.88) 92%, transparent 100%)',
            maskImage:
              'linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.25) 22%, rgba(0,0,0,0.92) 55%, rgba(0,0,0,0.88) 92%, transparent 100%)',
          }}
        >
          <div
            className="h-full w-full"
            style={{
              WebkitMaskImage:
                'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.55) 16%, rgba(0,0,0,1) 30%, rgba(0,0,0,1) 76%, transparent 100%)',
              maskImage:
                'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.55) 16%, rgba(0,0,0,1) 30%, rgba(0,0,0,1) 76%, transparent 100%)',
            }}
          >
            <img
              ref={heroBgRef}
              src={HERO_PCB_MACRO_SRC}
              alt="Team 23 Unified 9V AM Radio PCB Macro"
              fetchPriority="high"
              decoding="async"
              className="h-full w-full object-cover object-center transition-transform duration-300 ease-out will-change-transform"
              style={{ transform: 'translate3d(0px, 0px, 0px) scale(1.03)' }}
            />
          </div>
        </div>

        {/* Left Column Editorial Stack (~45% width) */}
        <div className="relative z-10 mx-auto w-[94vw] max-w-[1600px] py-16">
          <div className="max-w-2xl lg:max-w-[48%]">
            <p className="mb-3 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-zinc-500">
              <span
                className="h-1.5 w-1.5 rounded-full transition-colors duration-400"
                style={{
                  backgroundColor: 'var(--accent-hex)',
                  boxShadow: '0 0 8px var(--accent-hex)',
                }}
                aria-hidden="true"
              />
              <ScrambleText text="TEAM 23 · ELEG103 · SBME" />
            </p>

            <h1
              id="hero-title"
              className="font-display font-bold leading-[1.02] tracking-[-0.025em] text-[#F4F1EA]"
              style={{ fontSize: 'clamp(3.2rem, 6vw, 5.25rem)' }}
            >
              MW-AM Receiver
            </h1>

            <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-zinc-400">
              531–1602 kHz medium-wave analog radio built from a hand-wound
              ferrite tank to a unified 9V single-sided PCB.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('m1')}
                className="hw-switch-primary group inline-flex cursor-pointer items-center gap-2.5 px-5 py-2.5 text-[15px] font-medium"
              >
                <span
                  className="h-[5.5px] w-[5.5px] rounded-full transition-colors duration-400"
                  style={{
                    backgroundColor: 'var(--accent-hex)',
                    boxShadow: '0 0 8px var(--accent-hex)',
                  }}
                  aria-hidden="true"
                />
                <span>Start Build Journey</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                  strokeWidth={2}
                />
              </button>

              <button
                type="button"
                onClick={() => setPcbModalOpen(true)}
                className="hw-switch inline-flex cursor-pointer items-center gap-2 px-5 py-2.5 text-[15px] font-medium"
              >
                <Cpu className="h-4 w-4 text-zinc-400" strokeWidth={1.75} />
                <span>Inspect 3D PCB</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Expanded Multi-Video Asymmetric Mosaic Gallery */}
      <div className="mx-auto w-[94vw] max-w-[1600px] py-16">
        <BentoGallery
          items={MEDIA_MANIFEST.home}
          variant="mosaic"
          eyebrow="BUILD ARCHIVE"
          heading="Hardware & Bench Highlights"
        />
      </div>

      {/* Section 3: Dedicated Team 23 & Faculty Editorial Band */}
      <div className="mx-auto w-[94vw] max-w-[1600px]">
        <ScrollReveal
          as="section"
          aria-labelledby="team-faculty-heading"
          className="grid grid-cols-1 items-center gap-10 border-t border-white/[0.08] pt-20 pb-4 lg:grid-cols-12 lg:gap-14"
        >
          {/* Left (7 cols): Full-clarity clickable group photo with border spotlight */}
          <div className="lg:col-span-7">
            <button
              ref={teamCardRef}
              type="button"
              onClick={() => setTeamLightboxOpen(true)}
              aria-label="Inspect Team 23 and Faculty full-resolution photo"
              className="hw-proximity-card group block w-full cursor-pointer overflow-hidden rounded-2xl border border-white/[0.08] bg-[#09090B] text-left transition-colors duration-200 hover:border-white/[0.16]"
            >
              <img
                src={TEAM_FACULTY_ASSET.src}
                alt={TEAM_FACULTY_ASSET.title}
                loading="lazy"
                decoding="async"
                className="aspect-[4/3] w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.02]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/[0.14] bg-black/75 text-[#F4F1EA] opacity-0 backdrop-blur-md transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
              >
                <Maximize2 className="h-4 w-4" strokeWidth={1.75} />
              </span>
            </button>
          </div>

          {/* Right (5 cols): Borderless Editorial Typography */}
          <div className="lg:col-span-5">
            <p className="font-mono text-xs uppercase tracking-[0.15em] text-zinc-500">
              ELEG103 · SBME · FALL 2026
            </p>

            <h2
              id="team-faculty-heading"
              className="mt-3 font-display font-bold leading-[1.08] tracking-[-0.025em] text-[#F4F1EA]"
              style={{ fontSize: 'clamp(2.25rem, 3.8vw, 3.5rem)' }}
            >
              Team 23 &amp; Faculty
            </h2>

            <p className="mt-4 text-[17px] leading-relaxed text-zinc-400">
              Engineered, soldered, and bench-verified from hand-wound coils to
              a unified 9 V single-sided etched PCB for {PROJECT_METADATA.courseTitle}.
            </p>

            <ul className="mt-8 space-y-2.5 text-[16px] font-medium text-[#F4F1EA]">
              {PROJECT_METADATA.members.map((member) => (
                <li key={member} className="leading-snug">
                  {member}
                </li>
              ))}
            </ul>

            <div className="mt-8 space-y-1.5 border-t border-white/[0.08] pt-6 text-[15px] leading-relaxed text-zinc-400">
              <p>
                <span className="font-mono text-xs uppercase tracking-[0.14em] text-zinc-500">
                  Lecturer:{' '}
                </span>
                <span className="text-[#F4F1EA]">{PROJECT_METADATA.lecturer}</span>
              </p>
              <p>
                <span className="font-mono text-xs uppercase tracking-[0.14em] text-zinc-500">
                  Teaching Assistants:{' '}
                </span>
                <span className="text-[#F4F1EA]">
                  Sara Habo &amp; Mikhail Nady Daoud
                </span>
              </p>
            </div>
          </div>
        </ScrollReveal>
      </div>

      <CinemaLightbox
        items={TEAM_LIGHTBOX_ITEMS}
        activeIndex={teamLightboxOpen ? 0 : null}
        onClose={() => setTeamLightboxOpen(false)}
        onSelectIndex={() => setTeamLightboxOpen(true)}
      />

      {/* Direct Fullscreen 3D PCB Pop-up Modal (Lazy-loaded on demand; 0 canvases at rest) */}
      <StageExpandModal
        open={pcbModalOpen}
        onClose={() => setPcbModalOpen(false)}
        eyebrow="FINAL UNIFIED 9 V PCB · INTERACTIVE 3D"
        title="Team 23 AM Radio PCB"
        headerControls={
          <button
            type="button"
            onClick={() => {
              setPcbModalOpen(false);
              onNavigate('m4');
            }}
            className="hw-switch inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 font-mono text-xs font-medium uppercase tracking-[0.1em]"
          >
            <span>Go to M4 Page →</span>
          </button>
        }
      >
        {pcbModalOpen ? (
          <Suspense
            fallback={
              <div className="flex h-full flex-col items-center justify-center gap-3 bg-[#09090B]">
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-2 w-2 animate-pulse rounded-full bg-[#4ADE80]"
                    style={{ boxShadow: '0 0 8px rgba(74, 222, 128, 0.75)' }}
                    aria-hidden="true"
                  />
                  <span className="font-mono text-xs uppercase tracking-[0.16em] text-zinc-400">
                    LOADING 3D PCB...
                  </span>
                </div>
                <div className="h-[1px] w-36 overflow-hidden bg-white/[0.08]">
                  <div className="h-full w-1/2 animate-pulse bg-[#4ADE80]/80" />
                </div>
              </div>
            }
          >
            <LazyFinalPcbScene
              mode="interactive"
              fullscreen={true}
              seamless={true}
              signalLevel={pcbSignalLevel}
              onSignalLevelChange={setPcbSignalLevel}
              activeHotspot={pcbHotspot}
              onSelectHotspot={setPcbHotspot}
            />
          </Suspense>
        ) : null}
      </StageExpandModal>
    </div>
  );
}

export default HomePage;
