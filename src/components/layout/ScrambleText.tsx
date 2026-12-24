import { useEffect, useRef, useState } from 'react';

const SCRAMBLE_GLYPHS = '0123456789ABCDEF·/-';
const DEFAULT_DURATION_MS = 180;

export interface ScrambleTextProps {
  text: string;
  durationMs?: number;
  className?: string;
}

/**
 * Lightweight precision test-instrument monospace character decode (~180ms).
 * - Preserves exact character count and whitespace/separators so monospace width
 *   never shifts by even 1px.
 * - Runs on mount (route switch) using requestAnimationFrame and cancels cleanly
 *   on unmount or rapid route switching.
 * - Renders final text immediately under `prefers-reduced-motion: reduce`.
 */
export function ScrambleText({
  text,
  durationMs = DEFAULT_DURATION_MS,
  className = '',
}: ScrambleTextProps) {
  const [display, setDisplay] = useState(text);
  const latestTextRef = useRef(text);
  latestTextRef.current = text;
  const hasPlayedRef = useRef(false);

  // Sync live updates (e.g., M4 active LED count) cleanly after initial mount decode
  useEffect(() => {
    if (hasPlayedRef.current) {
      setDisplay(text);
    }
  }, [text]);

  // Run one crisp 180ms decode on mount (each route transition remounts page content)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    if (reduced) {
      hasPlayedRef.current = true;
      setDisplay(latestTextRef.current);
      return;
    }

    const target = latestTextRef.current;
    const len = target.length;
    if (len === 0) {
      hasPlayedRef.current = true;
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);

      if (progress >= 1) {
        hasPlayedRef.current = true;
        setDisplay(latestTextRef.current);
        return;
      }

      const settledCount = Math.floor(progress * len);
      let out = '';

      for (let i = 0; i < len; i++) {
        const ch = target[i];
        if (i < settledCount || ch === ' ' || ch === '·' || ch === '/' || ch === '-') {
          out += ch;
        } else {
          const glyphIdx =
            (Math.floor(elapsed * 0.09) + i * 7) % SCRAMBLE_GLYPHS.length;
          out += SCRAMBLE_GLYPHS[glyphIdx];
        }
      }

      setDisplay(out);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [durationMs]);

  return (
    <span className={`tabular-nums ${className}`} aria-label={text}>
      <span aria-hidden="true">{display}</span>
    </span>
  );
}

export default ScrambleText;
