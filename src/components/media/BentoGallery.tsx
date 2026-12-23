import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Maximize2, Play } from 'lucide-react';
import type { MediaAsset } from '../../data/mediaManifest';
import { CinemaLightbox } from './CinemaLightbox';

export interface BentoGalleryProps {
  items: MediaAsset[];
  variant?: 'mosaic' | 'milestone';
  heading?: string;
  eyebrow?: string;
  subtitle?: string;
  className?: string;
}

const REVEAL_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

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
  const isAmbientMosaicVideo = variant === 'mosaic' && item.type === 'video';

  // Ambient muted loop for mosaic video tiles, automatically paused offscreen to keep CPU cool
  useEffect(() => {
    if (!isAmbientMosaicVideo) return;
    const video = videoRef.current;
    const target = tileRef.current;
    if (!video || !target) return;

    if (prefersReduced) {
      video.pause();
      return;
    }

    const tryPlay = () => {
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
      }
    };

    if (typeof IntersectionObserver === 'undefined') {
      tryPlay();
      return () => {
        video.pause();
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? false;
        if (visible) {
          tryPlay();
        } else if (!video.paused) {
          video.pause();
        }
      },
      { threshold: 0.15, rootMargin: '80px' },
    );

    observer.observe(target);
    return () => {
      observer.disconnect();
      video.pause();
    };
  }, [isAmbientMosaicVideo, prefersReduced]);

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

  return (
    <motion.div
      ref={tileRef}
      initial={prefersReduced ? false : { opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={
        prefersReduced
          ? { duration: 0 }
          : {
              duration: 0.55,
              delay: Math.min(index * 0.06, 0.36),
              ease: REVEAL_EASE,
            }
      }
      className={`group relative h-full min-h-[220px] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#09090B] transition-colors duration-300 hover:border-white/[0.16] ${tileSpanClass}`}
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
              autoPlay={isAmbientMosaicVideo && !prefersReduced}
              muted
              loop
              playsInline
              preload={isAmbientMosaicVideo ? 'metadata' : 'none'}
              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <img
              src={item.src}
              alt={item.title}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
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
          <h3 className="truncate font-display text-sm font-semibold tracking-[-0.02em] text-[#FAFAFA] sm:text-[15px]">
            {item.title}
          </h3>
        </div>
      </button>
    </motion.div>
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
  const prefersReduced = Boolean(useReducedMotion());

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
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.08em] text-zinc-500">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: 'var(--accent-led)' }}
                aria-hidden="true"
              />
              <span>{eyebrow}</span>
            </div>
          ) : null}

          {heading ? (
            <h2 className="font-display text-3xl font-bold tracking-[-0.03em] text-[#FAFAFA] sm:text-4xl">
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
