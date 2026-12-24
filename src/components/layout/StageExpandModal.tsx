import {
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type JSX,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';
import { acquireModalPause } from '../../utils/proximityEngine';

export interface StageExpandModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  headerControls?: ReactNode;
  enableZoomPan?: boolean;
  children: ReactNode;
}

const MIN_SCALE = 0.75;
const MAX_SCALE = 3.25;
const ZOOM_STEP = 0.25;
const DRAG_THRESHOLD_PX = 4;

function clampScale(value: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, value));
}

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      'button, a, input, select, textarea, [role="button"], [data-no-pan="true"]',
    ),
  );
}

export function StageExpandModal({
  open,
  onClose,
  title,
  eyebrow,
  headerControls,
  enableZoomPan = false,
  children,
}: StageExpandModalProps): JSX.Element | null {
  const titleId = useId();
  const viewportRef = useRef<HTMLDivElement>(null);

  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isSmoothZoom, setIsSmoothZoom] = useState(false);

  const scaleRef = useRef(scale);
  scaleRef.current = scale;
  const panRef = useRef(pan);
  panRef.current = pan;

  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originPanX: number;
    originPanY: number;
    engaged: boolean;
  } | null>(null);

  // Detect children mode switches (e.g. Board <-> Interactive Schematic) without resetting on benign state re-renders
  const childType = isValidElement(children) ? children.type : null;
  const childKey = isValidElement(children) ? children.key : null;

  const resetView = useCallback(() => {
    setIsSmoothZoom(true);
    setScale(1);
    setPan({ x: 0, y: 0 });
  }, []);

  // Reset zoom & pan cleanly whenever open state or child mode changes
  useEffect(() => {
    setIsSmoothZoom(false);
    setScale(1);
    setPan({ x: 0, y: 0 });
    setIsDragging(false);
    dragStateRef.current = null;
  }, [open, enableZoomPan, title, eyebrow, childKey, childType]);

  // Lock body scroll, pause background proximity/animations, & handle Escape key while open
  useEffect(() => {
    if (!open) return;

    const releaseModalPause = acquireModalPause();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      releaseModalPause();
    };
  }, [open, onClose]);

  // Attach native wheel listener with { passive: false } for cursor-anchored smooth zoom
  useEffect(() => {
    if (!open || !enableZoomPan) return;
    const viewportEl = viewportRef.current;
    if (!viewportEl) return;

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = viewportEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const currentScale = scaleRef.current;
      const factor = Math.exp(-event.deltaY * 0.0016);
      const nextScale = clampScale(currentScale * factor);
      if (Math.abs(nextScale - currentScale) < 0.0005) return;

      const ratio = nextScale / currentScale;
      const cursorX = event.clientX - rect.left - rect.width / 2;
      const cursorY = event.clientY - rect.top - rect.height / 2;

      const curPan = panRef.current;
      const nextPanX = cursorX * (1 - ratio) + curPan.x * ratio;
      const nextPanY = cursorY * (1 - ratio) + curPan.y * ratio;

      setIsSmoothZoom(false);
      setScale(nextScale);
      setPan({ x: nextPanX, y: nextPanY });
    };

    viewportEl.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      viewportEl.removeEventListener('wheel', handleWheel);
    };
  }, [open, enableZoomPan]);

  const handleStepZoom = useCallback((delta: number) => {
    setIsSmoothZoom(true);
    setScale((prev) => {
      const next = clampScale(Math.round((prev + delta) * 100) / 100);
      if (next === prev) return prev;
      const ratio = next / prev;
      setPan((p) => ({ x: p.x * ratio, y: p.y * ratio }));
      return next;
    });
  }, []);

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!enableZoomPan || event.button !== 0) return;
      if (isInteractiveTarget(event.target)) return;

      dragStateRef.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        originPanX: panRef.current.x,
        originPanY: panRef.current.y,
        engaged: false,
      };
    },
    [enableZoomPan],
  );

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const drag = dragStateRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;

      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;

      if (!drag.engaged) {
        if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
        drag.engaged = true;
        setIsSmoothZoom(false);
        setIsDragging(true);
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // Ignore pointer capture error on detached targets
        }
      }

      setPan({
        x: drag.originPanX + dx,
        y: drag.originPanY + dy,
      });
    },
    [],
  );

  const handlePointerEnd = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const drag = dragStateRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;

      if (drag.engaged) {
        try {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
          }
        } catch {
          // Ignore pointer capture release errors
        }
      }

      dragStateRef.current = null;
      setIsDragging(false);
    },
    [],
  );

  if (!open || typeof document === 'undefined') {
    return null;
  }

  const zoomPercent = Math.round(scale * 100);
  const canZoomOut = scale > MIN_SCALE + 0.005;
  const canZoomIn = scale < MAX_SCALE - 0.005;
  const isDefaultView =
    Math.abs(scale - 1) < 0.005 &&
    Math.abs(pan.x) < 0.5 &&
    Math.abs(pan.y) < 0.5;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      className="modal-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-2 backdrop-blur-md sm:p-4"
    >
      <div className="modal-panel-enter flex h-[88vh] w-[94vw] max-w-[1680px] flex-col overflow-hidden rounded-2xl border border-white/[0.10] bg-[#09090B] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
        {/* Slim pure-monochrome top header bar */}
        <header className="flex min-h-[56px] shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[#09090B] px-4 py-2.5 sm:px-6">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-0.5">
            {eyebrow ? (
              <span className="font-mono text-[12px] tracking-[0.06em] text-zinc-500 uppercase">
                {eyebrow}
              </span>
            ) : null}
            <h2
              id={titleId}
              className="truncate font-display text-base font-semibold tracking-[-0.025em] text-[#FAFAFA] sm:text-lg"
            >
              {title}
            </h2>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {headerControls ? (
              <div className="flex flex-wrap items-center gap-2">
                {headerControls}
              </div>
            ) : null}

            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${title}`}
              className="hw-switch inline-flex cursor-pointer items-center gap-2 px-3 py-1.5 font-mono text-xs text-zinc-300"
            >
              <span className="hidden text-[11px] text-zinc-500 sm:inline">
                ESC
              </span>
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </header>

        {/* Body Stage Area */}
        <div className="relative min-h-0 flex-1 overflow-hidden bg-[#09090B]">
          {enableZoomPan ? (
            <div
              ref={viewportRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
              className={`relative flex h-full w-full items-center justify-center overflow-hidden touch-none select-none ${
                isDragging ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            >
              <div
                style={{
                  transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${scale})`,
                  transformOrigin: 'center center',
                  willChange: 'transform',
                }}
                className={`flex h-full w-full items-center justify-center p-4 sm:p-6 ${
                  isSmoothZoom
                    ? 'transition-transform duration-200 ease-out'
                    : ''
                }`}
              >
                <div className="w-full max-w-[1440px]">{children}</div>
              </div>

              {/* Subtle bottom-left pan/zoom hint */}
              <div
                data-no-pan="true"
                className="pointer-events-none absolute bottom-4 left-4 hidden rounded-lg border border-white/[0.10] bg-[#121215]/90 px-2.5 py-1 font-mono text-[11px] text-zinc-400 backdrop-blur-md sm:block"
              >
                Scroll to zoom · Drag to pan
              </div>

              {/* Floating bottom-right monochrome zoom/pan toolbar */}
              <div
                data-no-pan="true"
                role="toolbar"
                aria-label="Zoom and pan controls"
                className="absolute right-4 bottom-4 z-20 inline-flex items-center gap-1 rounded-lg border border-white/[0.12] bg-[#121215]/95 p-1 shadow-2xl backdrop-blur-md"
              >
                <button
                  type="button"
                  onClick={() => handleStepZoom(-ZOOM_STEP)}
                  disabled={!canZoomOut}
                  aria-label="Zoom out"
                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-transparent text-zinc-300 transition-colors hover:border-white/[0.12] hover:bg-[#16161A] hover:text-[#FAFAFA] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ZoomOut className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>

                <span className="min-w-[46px] px-1 text-center font-mono text-xs text-[#E4E4E7] tabular-nums">
                  {zoomPercent}%
                </span>

                <button
                  type="button"
                  onClick={() => handleStepZoom(ZOOM_STEP)}
                  disabled={!canZoomIn}
                  aria-label="Zoom in"
                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-transparent text-zinc-300 transition-colors hover:border-white/[0.12] hover:bg-[#16161A] hover:text-[#FAFAFA] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ZoomIn className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>

                <span
                  className="mx-0.5 h-4 w-px bg-white/[0.10]"
                  aria-hidden="true"
                />

                <button
                  type="button"
                  onClick={resetView}
                  disabled={isDefaultView}
                  aria-label="Reset zoom and pan"
                  className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg border border-transparent px-2 font-mono text-xs text-zinc-300 transition-colors hover:border-white/[0.12] hover:bg-[#16161A] hover:text-[#FAFAFA] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Reset</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="h-full w-full">{children}</div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default StageExpandModal;
