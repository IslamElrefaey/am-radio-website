import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { registerProximityCard } from '../../utils/proximityEngine';
import { ScrambleText } from './ScrambleText';

/**
 * Zero-leak IntersectionObserver reveal wrapper replacing Framer Motion's `whileInView`
 * (which retains detached DOM subtrees in framer-motion@12 via `visualElementStore` WeakMap
 * <-> `InViewFeature.stopObserver` closure cycles).
 * Disconnects its observer immediately on first reveal AND on unmount.
 */
export interface ScrollRevealProps {
  as?: 'div' | 'section';
  delayMs?: number;
  className?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  children: ReactNode;
}

export function ScrollReveal({
  as = 'div',
  delayMs = 0,
  className = '',
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  children,
}: ScrollRevealProps) {
  const elRef = useRef<HTMLDivElement & HTMLElement>(null);
  const [revealed, setRevealed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return (
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    );
  });

  useEffect(() => {
    if (revealed) return;
    const el = elRef.current;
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
    return () => {
      observer.disconnect();
    };
  }, [revealed]);

  const style: CSSProperties = {
    opacity: revealed ? 1 : 0,
    transform: revealed ? 'translate3d(0, 0, 0)' : 'translate3d(0, 20px, 0)',
    transition: `opacity 550ms cubic-bezier(0.16, 1, 0.3, 1) ${delayMs}ms, transform 550ms cubic-bezier(0.16, 1, 0.3, 1) ${delayMs}ms`,
  };

  if (as === 'section') {
    return (
      <section
        ref={elRef}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        style={style}
        className={className}
      >
        {children}
      </section>
    );
  }

  return (
    <div
      ref={elRef}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      style={style}
      className={className}
    >
      {children}
    </div>
  );
}

/**
 * Registers any DOM element with the single shared rAF proximity border engine.
 * Zero per-card event listeners, zero React state updates, StrictMode-safe cleanup.
 */
export function useProximityCard<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    return registerProximityCard(ref.current);
  }, []);

  return ref;
}

/**
 * Minimal, subtle `+` engineering crosshair marks placed strictly in the
 * 4 inner corners of the neutral matte `#09090B` hardware showcase viewport.
 */
export function ShowcaseCrosshairs() {
  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-2.5 top-2 z-10 select-none font-mono text-[11px] leading-none text-white/[0.18]"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 top-2 z-10 select-none font-mono text-[11px] leading-none text-white/[0.18]"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2 left-2.5 z-10 select-none font-mono text-[11px] leading-none text-white/[0.18]"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2 right-2.5 z-10 select-none font-mono text-[11px] leading-none text-white/[0.18]"
      >
        +
      </span>
    </>
  );
}

export interface LabSpecCardProps {
  index: string;
  eyebrow: ReactNode;
  title: ReactNode;
  description: ReactNode;
  footer?: ReactNode;
  compact?: boolean;
}

/**
 * Precision Lab right-hand spec item for M1–M4:
 * - Clean IBM Plex Mono index (`01`, `02`, `03`) tinted with `--accent-hex`
 * - Thin 2px vertical left accent bar
 * - True outside-proximity Fluent Reveal border (desktop only, zero per-card listeners)
 */
export function LabSpecCard({
  index,
  eyebrow,
  title,
  description,
  footer,
  compact = false,
}: LabSpecCardProps) {
  const cardRef = useProximityCard<HTMLDivElement>();

  return (
    <div
      ref={cardRef}
      className={`hw-proximity-card rounded-xl border border-white/[0.08] bg-[#09090B]/90 px-5 transition-colors duration-200 hover:border-white/[0.14] ${
        compact ? 'py-3' : 'py-4'
      }`}
    >
      <div className="relative flex items-stretch gap-3.5">
        {/* Thin 2px vertical left milestone accent bar */}
        <span
          aria-hidden="true"
          className="my-0.5 w-[2px] shrink-0 rounded-full transition-colors duration-400"
          style={{
            backgroundColor: 'var(--accent-hex)',
            opacity: 0.88,
          }}
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.15em]">
            <span
              className="font-semibold tabular-nums transition-colors duration-400"
              style={{ color: 'var(--accent-hex)' }}
            >
              <ScrambleText text={index} />
            </span>
            <span className="text-zinc-600" aria-hidden="true">
              /
            </span>
            <span className="truncate text-zinc-500">
              {typeof eyebrow === 'string' ? (
                <ScrambleText text={eyebrow} />
              ) : (
                eyebrow
              )}
            </span>
          </div>

          <h2
            className={`font-display text-lg font-semibold tracking-[-0.02em] text-[#F4F1EA] ${
              compact ? 'mt-1' : 'mt-1.5'
            }`}
          >
            {title}
          </h2>

          <p
            className={`text-[15px] text-zinc-400 ${
              compact ? 'mt-1 leading-[1.48]' : 'mt-1.5 leading-relaxed'
            }`}
          >
            {description}
          </p>

          {footer ? (
            <div className={compact ? 'mt-2' : 'mt-3'}>{footer}</div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
