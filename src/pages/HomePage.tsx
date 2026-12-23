import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Cpu, Maximize2 } from 'lucide-react';
import { BentoGallery } from '../components/media/BentoGallery';
import { CinemaLightbox } from '../components/media/CinemaLightbox';
import { StageExpandModal } from '../components/layout/StageExpandModal';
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

const REVEAL_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const TEAM_LIGHTBOX_ITEMS = [TEAM_FACULTY_ASSET];

export function HomePage({ onNavigate }: HomePageProps) {
  const heroBgRef = useRef<HTMLImageElement | null>(null);
  const reducedMotionRef = useRef(false);
  const prefersReduced = Boolean(useReducedMotion());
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

  const handleHeroPointerMove = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (reducedMotionRef.current || !heroBgRef.current) return;
      const rect = event.currentTarget.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      const tx = (-nx * 10).toFixed(2);
      const ty = (-ny * 6).toFixed(2);

      heroBgRef.current.style.transform = `translate3d(${tx}px, ${ty}px, 0px) scale(1.03)`;
    },
    [],
  );

  const handleHeroPointerLeave = useCallback(() => {
    if (reducedMotionRef.current || !heroBgRef.current) return;
    heroBgRef.current.style.transform = 'translate3d(0px, 0px, 0px) scale(1.03)';
  }, []);

  return (
    <div className="w-full bg-black">
      {/* Section 1: Resend Top Hero (Pure OLED Black + Full-Bleed Right Macro PCB) */}
      <section
        aria-labelledby="hero-title"
        onPointerMove={handleHeroPointerMove}
        onPointerLeave={handleHeroPointerLeave}
        className="relative flex min-h-[88vh] items-center overflow-hidden bg-black"
      >
        {/* Right ~55% full-bleed hardware macro dissolving seamlessly into #000000 */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-full overflow-hidden lg:w-[60%]"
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

          {/* Smooth left-to-right fade into #000000 so zero rectangular edge is visible */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, #000000 0%, rgba(0,0,0,0.92) 20%, rgba(0,0,0,0.46) 46%, rgba(0,0,0,0.08) 78%, rgba(0,0,0,0.32) 100%)',
            }}
          />
          {/* Mobile legibility scrim */}
          <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/70 to-black/25 lg:hidden" />
          {/* Top and bottom dissolves into #000000 */}
          <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black via-black/50 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black via-black/75 to-transparent" />
          <div className="absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-black/75 to-transparent" />
        </div>

        {/* Left Column Editorial Stack (~45% width) */}
        <div className="relative z-10 mx-auto w-[94vw] max-w-[1600px] py-16">
          <div className="max-w-2xl lg:max-w-[48%]">
            <h1
              id="hero-title"
              className="font-display font-bold leading-[1.02] tracking-[-0.03em] text-[#FAFAFA]"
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
                className="group inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#FAFAFA] px-5 py-2.5 text-[15px] font-medium text-black transition-colors duration-200 hover:bg-white/90"
              >
                <span>Start Build Journey</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                  strokeWidth={2}
                />
              </button>

              <button
                type="button"
                onClick={() => setPcbModalOpen(true)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/[0.12] bg-[#0C0C0E] px-5 py-2.5 text-[15px] font-medium text-[#E4E4E7] transition-colors duration-200 hover:border-white/25 hover:bg-[#16161A]"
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
        <motion.section
          aria-labelledby="team-faculty-heading"
          initial={prefersReduced ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={
            prefersReduced
              ? { duration: 0 }
              : { duration: 0.55, ease: REVEAL_EASE }
          }
          className="grid grid-cols-1 items-center gap-10 border-t border-white/[0.08] py-20 lg:grid-cols-12 lg:gap-14"
        >
          {/* Left (7 cols): Full-clarity clickable group photo (aspect-[4/3] + object-top) */}
          <div className="lg:col-span-7">
            <button
              type="button"
              onClick={() => setTeamLightboxOpen(true)}
              aria-label="Inspect Team 23 and Faculty full-resolution photo"
              className="group relative block w-full cursor-pointer overflow-hidden rounded-2xl border border-white/[0.08] bg-[#09090B] text-left transition-colors duration-300 hover:border-white/[0.16]"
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
                className="pointer-events-none absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.14] bg-black/75 text-[#FAFAFA] opacity-0 backdrop-blur-md transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
              >
                <Maximize2 className="h-4 w-4" strokeWidth={1.75} />
              </span>
            </button>
          </div>

          {/* Right (5 cols): Borderless Editorial Typography */}
          <div className="lg:col-span-5">
            <p className="font-mono text-xs uppercase tracking-[0.1em] text-zinc-500">
              ELEG103 · SBME · FALL 2026
            </p>

            <h2
              id="team-faculty-heading"
              className="mt-3 font-display font-bold leading-[1.08] tracking-[-0.03em] text-[#FAFAFA]"
              style={{ fontSize: 'clamp(2.25rem, 3.8vw, 3.5rem)' }}
            >
              Team 23 &amp; Faculty
            </h2>

            <p className="mt-4 text-[17px] leading-relaxed text-zinc-400">
              Engineered, soldered, and bench-verified from hand-wound coils to
              a unified 9 V single-sided etched PCB for {PROJECT_METADATA.courseTitle}.
            </p>

            <ul className="mt-8 space-y-2.5 text-[16px] font-medium text-[#FAFAFA]">
              {PROJECT_METADATA.members.map((member) => (
                <li key={member} className="leading-snug">
                  {member}
                </li>
              ))}
            </ul>

            <div className="mt-8 space-y-1.5 border-t border-white/[0.08] pt-6 text-[15px] leading-relaxed text-zinc-400">
              <p>
                <span className="font-mono text-xs uppercase tracking-[0.06em] text-zinc-500">
                  Lecturer:{' '}
                </span>
                <span className="text-[#FAFAFA]">{PROJECT_METADATA.lecturer}</span>
              </p>
              <p>
                <span className="font-mono text-xs uppercase tracking-[0.06em] text-zinc-500">
                  Teaching Assistants:{' '}
                </span>
                <span className="text-[#FAFAFA]">
                  Sara Habo &amp; Mikhail Nady Daoud
                </span>
              </p>
            </div>
          </div>
        </motion.section>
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
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#0C0C0E] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-white/25 hover:bg-[#16161A] hover:text-white"
          >
            <span>Go to M4 Page →</span>
          </button>
        }
      >
        {pcbModalOpen ? (
          <Suspense
            fallback={
              <div className="flex h-full items-center justify-center bg-[#09090B] font-mono text-sm text-zinc-500">
                Loading 3D PCB model…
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
