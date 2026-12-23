import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Radio,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { MediaAsset } from '../../data/mediaManifest';

export interface CinemaLightboxProps {
  items: MediaAsset[];
  activeIndex: number | null;
  onClose: () => void;
  onSelectIndex: (idx: number) => void;
}

const EXPO_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

function formatDuration(seconds?: number): string | null {
  if (seconds === undefined || !Number.isFinite(seconds)) return null;
  const total = Math.max(0, Math.round(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function CinemaLightbox({
  items,
  activeIndex,
  onClose,
  onSelectIndex,
}: CinemaLightboxProps) {
  const prefersReducedMotion = useReducedMotion();

  const isOpen =
    activeIndex !== null && activeIndex >= 0 && activeIndex < items.length;
  const activeItem = isOpen ? items[activeIndex] : null;
  const canNavigate = items.length > 1;

  // Lock background scroll & handle keyboard controls while open
  useEffect(() => {
    if (!isOpen || activeIndex === null) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      } else if (event.key === 'ArrowLeft' && items.length > 1) {
        event.preventDefault();
        onSelectIndex((activeIndex - 1 + items.length) % items.length);
      } else if (event.key === 'ArrowRight' && items.length > 1) {
        event.preventDefault();
        onSelectIndex((activeIndex + 1) % items.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, activeIndex, items.length, onClose, onSelectIndex]);

  if (typeof document === 'undefined') {
    return null;
  }

  const goPrev = () => {
    if (activeIndex === null || items.length <= 1) return;
    onSelectIndex((activeIndex - 1 + items.length) % items.length);
  };

  const goNext = () => {
    if (activeIndex === null || items.length <= 1) return;
    onSelectIndex((activeIndex + 1) % items.length);
  };

  const durationLabel = activeItem
    ? formatDuration(activeItem.durationSec)
    : null;

  return createPortal(
    <AnimatePresence>
      {isOpen && activeItem && activeIndex !== null ? (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={
            prefersReducedMotion
              ? { duration: 0.1 }
              : { duration: 0.24, ease: EXPO_OUT }
          }
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              onClose();
            }
          }}
          className="fixed inset-0 z-50 flex flex-col justify-between bg-black/95 p-3 backdrop-blur-xl sm:p-6"
        >
          {/* Top instrument header bar */}
          <div className="mx-auto flex w-full max-w-[1360px] items-center justify-between gap-3 border-b border-white/[0.08] pb-3">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="rounded-lg border border-white/[0.10] bg-[#09090B] px-2.5 py-1 font-mono text-xs font-medium text-[#FAFAFA] tabular-nums">
                {String(activeIndex + 1).padStart(2, '0')} /{' '}
                {String(items.length).padStart(2, '0')}
              </span>

              {activeItem.espTestNote ? (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 font-mono text-xs font-medium tracking-[0.04em] text-amber-200">
                  <Radio className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>ESP32 INDOOR TX</span>
                </span>
              ) : activeItem.audioFeatured ? (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#09090B] px-2.5 py-1 font-mono text-xs font-medium tracking-[0.04em] text-[#FAFAFA]">
                  <Volume2
                    className="h-3.5 w-3.5"
                    style={{ color: 'var(--accent-led)' }}
                    strokeWidth={1.75}
                  />
                  <span>FEATURED AUDIO</span>
                </span>
              ) : activeItem.badge ? (
                <span className="inline-flex items-center rounded-lg border border-white/[0.10] bg-[#09090B] px-2.5 py-1 font-mono text-xs text-[#A1A1AA]">
                  {activeItem.badge}
                </span>
              ) : null}

              <span className="hidden items-center gap-1.5 font-mono text-xs text-zinc-500 tabular-nums sm:inline-flex">
                <span>
                  {activeItem.width} × {activeItem.height}
                </span>
                {durationLabel ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{durationLabel}</span>
                  </>
                ) : null}
                {activeItem.type === 'video' ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      {activeItem.hasAudio ? (
                        <Volume2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      ) : (
                        <VolumeX className="h-3.5 w-3.5" strokeWidth={1.75} />
                      )}
                      {activeItem.hasAudio ? 'Audio' : 'Silent'}
                    </span>
                  </>
                ) : null}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close media viewer"
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/[0.12] bg-[#0C0C0E] px-3 py-1.5 font-mono text-xs text-[#E4E4E7] transition-colors hover:border-white/25 hover:bg-[#16161A] hover:text-[#FAFAFA]"
            >
              <span className="hidden text-[11px] text-zinc-500 sm:inline">
                ESC
              </span>
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>

          {/* Center Cinema Stage */}
          <div className="relative mx-auto my-3 flex min-h-0 w-full max-w-[1360px] flex-1 items-center justify-center">
            {canNavigate ? (
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous media item"
                className="absolute left-0 z-20 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-white/[0.12] bg-[#0C0C0E]/90 text-[#E4E4E7] backdrop-blur-md transition-colors hover:border-white/25 hover:bg-[#16161A] hover:text-[#FAFAFA] sm:left-2 sm:h-11 sm:w-11"
              >
                <ChevronLeft className="h-5 w-5" strokeWidth={1.75} />
              </button>
            ) : null}

            <motion.div
              key={activeItem.id}
              initial={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, scale: 0.985 }
              }
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.28, ease: EXPO_OUT }}
              className="flex max-h-full w-full items-center justify-center px-12 sm:px-16"
            >
              {activeItem.type === 'video' ? (
                <video
                  key={activeItem.id}
                  src={activeItem.src}
                  poster={activeItem.poster}
                  controls
                  autoPlay
                  playsInline
                  className="max-h-[64vh] w-auto max-w-full rounded-2xl border border-white/[0.10] bg-black object-contain sm:max-h-[68vh]"
                />
              ) : (
                <img
                  key={activeItem.id}
                  src={activeItem.src}
                  alt={activeItem.title}
                  className="max-h-[64vh] w-auto max-w-full rounded-2xl border border-white/[0.10] bg-[#09090B] object-contain sm:max-h-[68vh]"
                />
              )}
            </motion.div>

            {canNavigate ? (
              <button
                type="button"
                onClick={goNext}
                aria-label="Next media item"
                className="absolute right-0 z-20 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-white/[0.12] bg-[#0C0C0E]/90 text-[#E4E4E7] backdrop-blur-md transition-colors hover:border-white/25 hover:bg-[#16161A] hover:text-[#FAFAFA] sm:right-2 sm:h-11 sm:w-11"
              >
                <ChevronRight className="h-5 w-5" strokeWidth={1.75} />
              </button>
            ) : null}
          </div>

          {/* Bottom engineering metadata & item switcher */}
          <div className="mx-auto w-full max-w-[1360px] rounded-2xl border border-white/[0.08] bg-[#09090B]/95 px-4 py-3.5 sm:px-5 sm:py-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div className="min-w-0 max-w-3xl space-y-1">
                <h3 className="font-display text-base font-semibold text-[#FAFAFA] sm:text-lg">
                  {activeItem.title}
                </h3>
                <p className="text-sm leading-relaxed text-[#A1A1AA] sm:text-[15px]">
                  {activeItem.caption}
                </p>
                <p className="truncate pt-0.5 font-mono text-xs text-zinc-500">
                  Source: {activeItem.sourceOrigin}
                </p>
              </div>

              {canNavigate ? (
                <div
                  className="flex shrink-0 items-center gap-1.5 overflow-x-auto pb-0.5"
                  role="tablist"
                  aria-label="Gallery items"
                >
                  {items.map((item, idx) => {
                    const selected = idx === activeIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        aria-label={`View item ${idx + 1}: ${item.title}`}
                        onClick={() => onSelectIndex(idx)}
                        className="h-1.5 cursor-pointer rounded-sm transition-all duration-200"
                        style={{
                          width: selected ? '24px' : '8px',
                          backgroundColor: selected
                            ? 'var(--accent-led)'
                            : 'rgba(255, 255, 255, 0.22)',
                        }}
                      />
                    );
                  })}
                </div>
              ) : null}
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}

export default CinemaLightbox;
