import { useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Play } from 'lucide-react';
import type { MediaAsset } from '../../data/mediaManifest';
import {
  isAnyModalOpen,
  registerProximityCard,
  subscribeModalOpen,
} from '../../utils/proximityEngine';
import { CinemaLightbox } from './CinemaLightbox';

export interface BentoGalleryProps {
  items: MediaAsset[];
  variant?: 'mosaic' | 'milestone';
  heading?: string;
  eyebrow?: string;
  subtitle?: string;
  className?: string;
}

interface GalleryTileProps {
  item: MediaAsset;
  index: number;
  variant: 'mosaic' | 'milestone';
  isHeroVideo: boolean;
  prefersReduced: boolean;
  onOpen: (index: number) => void;
}

function GalleryTile({
  item,
  index,
  variant,
  isHeroVideo,
  prefersReduced,
  onOpen,
}: GalleryTileProps) {
  const tileRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [revealed, setRevealed] = useState(prefersReduced);
  const isAmbientMosaicVideo = variant === 'mosaic' && item.type === 'video';

  // Zero-leak one-shot scroll reveal replacing Framer Motion whileInView
  useEffect(() => {
    if (revealed) return;
    const el = tileRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setRevealed(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [revealed]);

  // Join shared rAF outside-proximity border spotlight pool
  useEffect(() => {
    return registerProximityCard(tileRef.current);
  }, []);

  // Ambient muted loop for mosaic video tiles: started strictly via IntersectionObserver
  // (no HTML autoPlay race), paused when offscreen or behind any open modal/lightbox.
  useEffect(() => {
    if (!isAmbientMosaicVideo) return;
    const video = videoRef.current;
    const target = tileRef.current;
    if (!video || !target) return;

    if (prefersReduced) {
      video.pause();
      return;
    }

    let isIntersecting = false;

    const tryPlay = () => {
      if (isAnyModalOpen()) return;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
      }
    };

    const syncPlayback = () => {
      if (isIntersecting && !isAnyModalOpen()) {
        tryPlay();
      } else if (!video.paused) {
        video.pause();
      }
    };

    const unsubscribeModal = subscribeModalOpen(() => {
      syncPlayback();
    });

    if (typeof IntersectionObserver === 'undefined') {
      isIntersecting = true;
      syncPlayback();
      return () => {
        unsubscribeModal();
        video.pause();
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        isIntersecting = entries[0]?.isIntersecting ?? false;
        syncPlayback();
      },
      { threshold: 0.15, rootMargin: '80px' },
    );

    observer.observe(target);
    return () => {
      unsubscribeModal();
      observer.disconnect();
      video.pause();
    };
  }, [isAmbientMosaicVideo, prefersReduced]);

  // StrictMode-safe hardware video decoder release on true unmount (all video tiles)
  useEffect(() => {
    if (item.type !== 'video') return;
    const video = videoRef.current;
    if (!video) return;

    return () => {
      if (!video.paused) {
        video.pause();
      }
      queueMicrotask(() => {
        if (!video.isConnected) {
          video.preload = 'none';
          video.removeAttribute('src');
          video.load();
        }
      });
    };
  }, [item.type]);

  const startHoverPreview = () => {
    if (item.type !== 'video' || isAmbientMosaicVideo || prefersReduced) return;
    const video = videoRef.current;
    if (!video) return;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {});
    }
  };

  const stopHoverPreview = () => {
    if (item.type !== 'video' || isAmbientMosaicVideo) return;
    const video = videoRef.current;
    if (!video) return;
    video.pause();
  };

  const tileSpanClass =
    variant === 'mosaic'
      ? (item.mosaicClass ?? 'md:col-span-4 md:row-span-1')
      : isHeroVideo
        ? 'md:col-span-2'
        : 'md:col-span-1';

  const revealDelayMs = Math.min(index * 60, 360);

  return (
    <div
      ref={tileRef}
      style={
        prefersReduced
          ? undefined
          : {
              opacity: revealed ? 1 : 0,
              transform: revealed
                ? 'translate3d(0, 0, 0)'
                : 'translate3d(0, 20px, 0)',
              transition: `opacity 550ms cubic-bezier(0.16, 1, 0.3, 1) ${revealDelayMs}ms, transform 550ms cubic-bezier(0.16, 1, 0.3, 1) ${revealDelayMs}ms`,
            }
      }
      className={`hw-proximity-card group h-full min-h-[220px] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#09090B] transition-colors duration-200 hover:border-white/[0.16] ${tileSpanClass}`}
    >
      <button
        type="button"
        onClick={() => onOpen(index)}
        onMouseEnter={startHoverPreview}
        onMouseLeave={stopHoverPreview}
        onFocus={startHoverPreview}
        onBlur={stopHoverPreview}
        aria-label={`Inspect ${item.title}${item.type === 'video' ? ' (video)' : ''}`}
        className="relative block h-full w-full cursor-pointer text-left focus-visible:outline-none"
      >
        {/* Full-bleed hardware media surface */}
        <div className="absolute inset-0 bg-[#09090B]">
          {item.type === 'video' ? (
            <video
              ref={videoRef}
              src={item.src}
              poster={item.poster}
              muted
              loop
              playsInline
              preload={isAmbientMosaicVideo ? 'metadata' : 'none'}
              className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <img
              src={item.src}
              alt={item.title}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />
          )}

          {/* Gentle bottom-only gradient scrim for crisp 2–4 word title legibility */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/80 via-black/20 to-transparent"
          />
        </div>

        {/* Hover-only subtle expand/play affordance (no tag clutter) */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3.5 top-3.5 z-10 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.14] bg-black/70 text-[#FAFAFA] opacity-0 backdrop-blur-md transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          {item.type === 'video' ? (
            <Play className="ml-0.5 h-3.5 w-3.5 fill-current" strokeWidth={2} />
          ) : (
            <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.75} />
          )}
        </span>

        {/* Bottom-left short 2–4 word title ONLY */}
        <div className="absolute inset-x-0 bottom-0 z-10 px-4 pb-3.5 pt-8">
          <h3 className="truncate font-display text-sm font-semibold tracking-[-0.015em] text-[#F4F1EA] sm:text-[15px]">
            {item.title}
          </h3>
        </div>
      </button>
    </div>
  );
}

export function BentoGallery({
  items,
  variant = 'milestone',
  heading,
  eyebrow,
  subtitle,
  className = '',
}: BentoGalleryProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [prefersReduced, setPrefersReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    );
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setPrefersReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // In milestone mode, only the first hero video spans 2 columns on desktop
  const heroVideoIndex = useMemo(
    () =>
      variant === 'milestone'
        ? items.findIndex(
            (item) => item.bentoSpan === 'hero' && item.type === 'video',
          )
        : -1,
    [items, variant],
  );

  if (items.length === 0) {
    return null;
  }

  const gridClass =
    variant === 'mosaic'
      ? 'grid grid-cols-1 gap-4 md:grid-cols-12 md:auto-rows-[220px]'
      : 'grid grid-cols-1 gap-4 md:grid-cols-3 md:auto-rows-[240px]';

  return (
    <section className={`w-full ${className}`}>
      {heading || eyebrow || subtitle ? (
        <div className="mb-8 flex flex-col gap-2.5">
          {eyebrow ? (
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.15em] text-zinc-500">
              <span
                className="h-1.5 w-1.5 rounded-full transition-colors duration-400"
                style={{ backgroundColor: 'var(--accent-hex)' }}
                aria-hidden="true"
              />
              <span>{eyebrow}</span>
            </div>
          ) : null}

          {heading ? (
            <h2 className="font-display text-3xl font-bold tracking-[-0.025em] text-[#F4F1EA] sm:text-4xl">
              {heading}
            </h2>
          ) : null}

          {subtitle ? (
            <p className="max-w-[66ch] text-base leading-relaxed text-[#A1A1AA] sm:text-[17px]">
              {subtitle}
            </p>
          ) : null}
        </div>
      ) : null}

      <div className={gridClass}>
        {items.map((item, index) => (
          <GalleryTile
            key={item.id}
            item={item}
            index={index}
            variant={variant}
            isHeroVideo={index === heroVideoIndex}
            prefersReduced={prefersReduced}
            onOpen={setLightboxIndex}
          />
        ))}
      </div>

      <CinemaLightbox
        items={items}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onSelectIndex={setLightboxIndex}
      />
    </section>
  );
}

export default BentoGallery;
