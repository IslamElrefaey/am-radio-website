import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

export interface IndicatorRect {
  left: number;
  width: number;
  ready: boolean;
}

/**
 * Measures the active segment's offsetLeft & offsetWidth inside a recessed rail
 * using useLayoutEffect (zero jump on initial paint) + ResizeObserver +
 * document.fonts.ready for responsive updates.
 *
 * StrictMode-safe: enables CSS glide transition via double-rAF inside a clean
 * mount effect (never gated by a ref that gets orphaned by StrictMode cleanup).
 */
export function useSlidingIndicator(activeKey: string) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [rect, setRect] = useState<IndicatorRect>({
    left: 0,
    width: 0,
    ready: false,
  });
  const [animate, setAnimate] = useState(false);

  const setItemRef = useCallback(
    (key: string) => (el: HTMLButtonElement | null) => {
      if (el) {
        itemRefs.current.set(key, el);
      } else {
        itemRefs.current.delete(key);
      }
    },
    [],
  );

  const measure = useCallback(() => {
    const activeEl = itemRefs.current.get(activeKey);
    if (!activeEl) return;
    const nextLeft = activeEl.offsetLeft;
    const nextWidth = activeEl.offsetWidth;
    setRect((prev) =>
      prev.ready && prev.left === nextLeft && prev.width === nextWidth
        ? prev
        : { left: nextLeft, width: nextWidth, ready: true },
    );
  }, [activeKey]);

  // Synchronous pre-paint measurement whenever active tab changes
  useLayoutEffect(() => {
    measure();
  }, [measure]);

  // Enable smooth glide AFTER first committed paint (100% React 19 StrictMode-safe)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) {
      setAnimate(false);
      return;
    }

    let raf1 = 0;
    let raf2 = 0;
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setAnimate(true);
      });
    });

    const onMotionPrefChange = (e: MediaQueryListEvent) => {
      setAnimate(!e.matches);
    };
    mq.addEventListener('change', onMotionPrefChange);

    return () => {
      if (raf1) window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
      mq.removeEventListener('change', onMotionPrefChange);
    };
  }, []);

  // Keep indicator locked cleanly on resize or late web-font swap
  useEffect(() => {
    const rail = railRef.current;
    if (!rail || typeof ResizeObserver === 'undefined') return;

    let active = true;
    const ro = new ResizeObserver(() => {
      if (active) measure();
    });
    ro.observe(rail);
    itemRefs.current.forEach((btn) => ro.observe(btn));

    const fontsReady = document.fonts?.ready;
    if (fontsReady) {
      fontsReady
        .then(() => {
          if (active) measure();
        })
        .catch(() => {});
    }

    return () => {
      active = false;
      ro.disconnect();
    };
  }, [measure]);

  // Ensure unmounted rail never retains stale button DOM references
  useEffect(() => {
    const refsMap = itemRefs.current;
    return () => {
      refsMap.clear();
    };
  }, []);

  return { railRef, setItemRef, rect, animate };
}

export interface SlidingToggleOption<T extends string> {
  id: T;
  label: string;
  icon?: ReactNode;
}

export interface SlidingSegmentedControlProps<T extends string> {
  ariaLabel: string;
  options: readonly SlidingToggleOption<T>[];
  value: T;
  onChange: (next: T) => void;
  className?: string;
}

/**
 * Recessed precision hardware toggle with ONE persistent GPU-composited
 * gliding active highlight (`translate3d` + `width`) and glowing 2px top inner LED bar.
 */
export function SlidingSegmentedControl<T extends string>({
  ariaLabel,
  options,
  value,
  onChange,
  className = '',
}: SlidingSegmentedControlProps<T>) {
  const { railRef, setItemRef, rect, animate } = useSlidingIndicator(value);

  return (
    <div
      ref={railRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`hw-recessed-rail ${className}`}
    >
      {/* Single persistent sliding indicator layer (never re-keyed) */}
      <div
        aria-hidden="true"
        className="hw-rail-glide"
        style={{
          opacity: rect.ready ? 1 : 0,
          width: `${rect.width}px`,
          transform: `translate3d(${rect.left}px, 0, 0)`,
          transition: animate
            ? 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), width 260ms cubic-bezier(0.22, 1, 0.36, 1)'
            : 'none',
        }}
      >
        <div
          className="hw-rail-glide-led"
          style={{
            backgroundColor: 'var(--accent-hex)',
            boxShadow: '0 1px 10px rgba(var(--accent-rgb), 0.72)',
          }}
        />
      </div>

      {options.map((opt, idx) => {
        const isActive = opt.id === value;
        return (
          <button
            key={opt.id}
            ref={setItemRef(opt.id)}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(opt.id)}
            className={`hw-rail-segment cursor-pointer bg-transparent px-3 py-1.5 font-mono text-[11.5px] font-medium uppercase tracking-[0.11em] whitespace-nowrap ${
              idx > 0 ? 'border-l border-white/[0.08]' : ''
            } ${isActive ? '' : 'text-zinc-400 hover:text-[#F4F1EA]'}`}
            style={isActive ? { color: 'var(--accent-tint)' } : undefined}
          >
            <span className="hw-rail-inner items-center gap-1.5">
              {opt.icon ? (
                <span className="inline-flex shrink-0 opacity-85" aria-hidden="true">
                  {opt.icon}
                </span>
              ) : null}
              <span>{opt.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
