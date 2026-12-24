/**
 * Lightweight, zero-React-re-render pointer & tactile detent engine:
 * 1. Single rAF-batched `pointermove` loop (desktop fine-pointer only):
 *    - Updates `--mouse-x` / `--mouse-y` strictly on the background grid element
 *      (NEVER on `:root` / `<html>` to avoid full-document style recalc).
 *    - Computes outside-proximity (`<= 200px` from bounding box) for every
 *      registered `.hw-proximity-card` using batched read-then-write passes
 *      (zero layout thrashing).
 * 2. Delegated `pointerdown` listener enforcing a minimum `130ms` `.is-pressed`
 *    mechanical switch detent on all hardware buttons so quick clicks visibly
 *    complete the full 3px travel and spring-back.
 */

const PROXIMITY_RADIUS_PX = 200;
const MIN_DETENT_MS = 130;
const GRID_STEP_PX = 38;
const GRID_SNAP_OFFSET_PX = 266; // 7 * 38px (> 240px radial mask radius -> zero edge clipping on 570x570 layer)
const SWITCH_SELECTOR =
  '.hw-switch, .hw-switch-primary, .hw-switch-audio, .hw-nav-switch, .hw-rail-segment';

const registeredCards = new Set<HTMLElement>();
const activeCardState = new WeakMap<HTMLElement, boolean>();
const lastCardSpot = new WeakMap<HTMLElement, { x: string; y: string }>();
let gridElement: HTMLElement | null = null;

// Shared StrictMode-safe modal overlay counter so background proximity repaints,
// CSS schematic pulses, inline 3D scenes, and ambient Home videos pause under modals.
let openModalCount = 0;
const modalListeners = new Set<(open: boolean) => void>();

export function isAnyModalOpen(): boolean {
  return openModalCount > 0;
}

export function subscribeModalOpen(listener: (open: boolean) => void): () => void {
  modalListeners.add(listener);
  return () => {
    modalListeners.delete(listener);
  };
}

export function acquireModalPause(): () => void {
  openModalCount += 1;
  if (openModalCount === 1) {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.modalOpen = 'true';
    }
    modalListeners.forEach((fn) => fn(true));
  }

  let released = false;
  return () => {
    if (released) return;
    released = true;
    openModalCount = Math.max(0, openModalCount - 1);
    if (openModalCount === 0) {
      if (typeof document !== 'undefined') {
        delete document.documentElement.dataset.modalOpen;
      }
      modalListeners.forEach((fn) => fn(false));
    }
  };
}

export function registerProximityGrid(el: HTMLElement | null): void {
  gridElement = el;
}

export function registerProximityCard(el: HTMLElement | null): () => void {
  if (!el) return () => {};
  registeredCards.add(el);
  return () => {
    registeredCards.delete(el);
    activeCardState.delete(el);
    lastCardSpot.delete(el);
  };
}

export function startHardwareInteractionEngine(): () => void {
  if (typeof window === 'undefined') return () => {};

  const isFinePointer = window.matchMedia(
    '(hover: hover) and (pointer: fine)',
  ).matches;

  let pointerX = -9999;
  let pointerY = -9999;
  let pointerInside = false;
  let pointerDown = false;
  let rafId: number | null = null;
  let gridVisible = false;
  let dirtyPointer = false;
  let dirtyScroll = false;

  // Match `.lab-grid-base` (`fixed inset-0`, `background-size: 38px 38px`, `background-position: center top`)
  let gridOriginX = 0;
  let lastSnapX = Number.NaN;
  let lastSnapY = Number.NaN;
  let lastGridLocalX = '';
  let lastGridLocalY = '';

  const updateGridOrigin = () => {
    const vw = document.documentElement.clientWidth || window.innerWidth || 0;
    const raw = (vw - GRID_STEP_PX) / 2;
    gridOriginX = ((raw % GRID_STEP_PX) + GRID_STEP_PX) % GRID_STEP_PX;
    // Force transform re-sync on next visible flush after resize
    lastSnapX = Number.NaN;
    lastSnapY = Number.NaN;
  };
  updateGridOrigin();

  const flushFrame = () => {
    rafId = null;
    const shouldRunPointer = dirtyPointer;
    const shouldRunScroll = dirtyScroll;
    dirtyPointer = false;
    dirtyScroll = false;

    // Pause background grid & card repaints while dragging (e.g. 3D orbit) or while a modal is open
    if (openModalCount > 0 || pointerDown) {
      return;
    }

    // 1. Update bounded 570x570 38px-snapped proximity grid ONLY when pointer moved/entered/left
    if (gridElement && shouldRunPointer) {
      if (pointerInside) {
        const snapX =
          gridOriginX +
          Math.floor((pointerX - gridOriginX) / GRID_STEP_PX) * GRID_STEP_PX -
          GRID_SNAP_OFFSET_PX;
        const snapY =
          Math.floor(pointerY / GRID_STEP_PX) * GRID_STEP_PX -
          GRID_SNAP_OFFSET_PX;

        if (snapX !== lastSnapX || snapY !== lastSnapY) {
          lastSnapX = snapX;
          lastSnapY = snapY;
          gridElement.style.transform = `translate3d(${snapX}px, ${snapY}px, 0)`;
        }

        const localXStr = `${Math.round(pointerX - snapX)}px`;
        const localYStr = `${Math.round(pointerY - snapY)}px`;
        if (localXStr !== lastGridLocalX) {
          lastGridLocalX = localXStr;
          gridElement.style.setProperty('--mouse-x', localXStr);
        }
        if (localYStr !== lastGridLocalY) {
          lastGridLocalY = localYStr;
          gridElement.style.setProperty('--mouse-y', localYStr);
        }

        if (!gridVisible) {
          gridVisible = true;
          gridElement.style.opacity = '1';
        }
      } else if (gridVisible) {
        gridVisible = false;
        gridElement.style.opacity = '0';
      }
    }

    if (registeredCards.size === 0 || (!shouldRunPointer && !shouldRunScroll)) {
      return;
    }

    if (!pointerInside) {
      registeredCards.forEach((el) => {
        if (activeCardState.get(el)) {
          activeCardState.set(el, false);
          el.style.setProperty('--spot-active', '0');
        }
      });
      return;
    }

    const vh = window.innerHeight || 900;

    // 2. Batched READ pass (all bounding rects before any style writes)
    const snapshots: Array<{
      el: HTMLElement;
      inRange: boolean;
      localX: number;
      localY: number;
    }> = [];

    registeredCards.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;

      // Skip cards far offscreen vertically
      if (
        rect.bottom < -PROXIMITY_RADIUS_PX ||
        rect.top > vh + PROXIMITY_RADIUS_PX
      ) {
        if (activeCardState.get(el)) {
          snapshots.push({ el, inRange: false, localX: 0, localY: 0 });
        }
        return;
      }

      const dx = Math.max(rect.left - pointerX, 0, pointerX - rect.right);
      const dy = Math.max(rect.top - pointerY, 0, pointerY - rect.bottom);
      const inRange = dx <= PROXIMITY_RADIUS_PX && dy <= PROXIMITY_RADIUS_PX;

      if (inRange) {
        snapshots.push({
          el,
          inRange: true,
          localX: pointerX - rect.left,
          localY: pointerY - rect.top,
        });
      } else if (activeCardState.get(el)) {
        snapshots.push({ el, inRange: false, localX: 0, localY: 0 });
      }
    });

    // 3. Batched WRITE pass (skip unchanged values to prevent redundant repaints)
    for (let i = 0; i < snapshots.length; i++) {
      const item = snapshots[i];
      if (item.inRange) {
        const nextX = `${Math.round(item.localX)}px`;
        const nextY = `${Math.round(item.localY)}px`;
        const prev = lastCardSpot.get(item.el);
        if (!prev || prev.x !== nextX) {
          item.el.style.setProperty('--spot-x', nextX);
        }
        if (!prev || prev.y !== nextY) {
          item.el.style.setProperty('--spot-y', nextY);
        }
        if (!prev || prev.x !== nextX || prev.y !== nextY) {
          lastCardSpot.set(item.el, { x: nextX, y: nextY });
        }
        if (!activeCardState.get(item.el)) {
          activeCardState.set(item.el, true);
          item.el.style.setProperty('--spot-active', '1');
        }
      } else {
        activeCardState.set(item.el, false);
        item.el.style.setProperty('--spot-active', '0');
      }
    }
  };

  const scheduleFrame = () => {
    if (rafId === null) {
      rafId = window.requestAnimationFrame(flushFrame);
    }
  };

  const handlePointerMove = (e: PointerEvent) => {
    pointerX = e.clientX;
    pointerY = e.clientY;
    pointerInside = true;
    // Skip repaint work while actively dragging (e.g. 3D PCB orbit or schematic pan)
    if (e.buttons !== 0 || openModalCount > 0) {
      pointerDown = e.buttons !== 0;
      return;
    }
    pointerDown = false;
    dirtyPointer = true;
    scheduleFrame();
  };

  const handlePointerLeave = () => {
    pointerInside = false;
    pointerDown = false;
    dirtyPointer = true;
    scheduleFrame();
  };

  // Re-evaluate card rects on scroll while cursor rests over page (skip when modal open or dragging)
  const handleScroll = () => {
    if (
      pointerInside &&
      !pointerDown &&
      openModalCount === 0 &&
      registeredCards.size > 0
    ) {
      dirtyScroll = true;
      scheduleFrame();
    }
  };

  const handleResize = () => {
    updateGridOrigin();
    if (pointerInside && !pointerDown && openModalCount === 0) {
      dirtyPointer = true;
      scheduleFrame();
    }
  };

  const unsubscribeModal = subscribeModalOpen((open) => {
    if (!open && pointerInside && !pointerDown) {
      dirtyPointer = true;
      scheduleFrame();
    }
  });

  if (isFinePointer) {
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave);
    window.addEventListener('blur', handlePointerLeave);
  }

  // Delegated 130ms minimum mechanical detent for all hardware switches
  const releaseTimers = new WeakMap<HTMLElement, number>();
  const pressedDownAt = new WeakMap<HTMLElement, number>();
  let activePressedEl: HTMLElement | null = null;

  const scheduleRelease = (el: HTMLElement) => {
    const downTime = pressedDownAt.get(el) ?? performance.now();
    const elapsed = performance.now() - downTime;
    const remaining = Math.max(0, MIN_DETENT_MS - elapsed);

    const prevTimer = releaseTimers.get(el);
    if (prevTimer !== undefined) {
      window.clearTimeout(prevTimer);
    }

    const timer = window.setTimeout(() => {
      el.classList.remove('is-pressed');
      releaseTimers.delete(el);
    }, remaining);
    releaseTimers.set(el, timer);
  };

  const handlePointerDown = (e: PointerEvent) => {
    if (e.button === 0) {
      pointerDown = true;
    }
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const target = e.target as Element | null;
    const btn = target?.closest(SWITCH_SELECTOR) as HTMLElement | null;
    if (!btn || btn.hasAttribute('disabled')) return;

    const prevTimer = releaseTimers.get(btn);
    if (prevTimer !== undefined) {
      window.clearTimeout(prevTimer);
      releaseTimers.delete(btn);
    }

    pressedDownAt.set(btn, performance.now());
    btn.classList.add('is-pressed');
    activePressedEl = btn;
  };

  const handlePointerUpOrCancel = (e: PointerEvent) => {
    const wasDown = pointerDown;
    pointerDown = false;
    if (wasDown && isFinePointer && pointerInside && openModalCount === 0) {
      pointerX = e.clientX;
      pointerY = e.clientY;
      dirtyPointer = true;
      scheduleFrame();
    }
    if (!activePressedEl) return;
    const el = activePressedEl;
    activePressedEl = null;
    scheduleRelease(el);
  };

  window.addEventListener('pointerdown', handlePointerDown, { passive: true });
  window.addEventListener('pointerup', handlePointerUpOrCancel, {
    passive: true,
  });
  window.addEventListener('pointercancel', handlePointerUpOrCancel, {
    passive: true,
  });

  return () => {
    if (rafId !== null) window.cancelAnimationFrame(rafId);
    unsubscribeModal();
    if (isFinePointer) {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('mouseleave', handlePointerLeave);
      window.removeEventListener('blur', handlePointerLeave);
    }
    window.removeEventListener('pointerdown', handlePointerDown);
    window.removeEventListener('pointerup', handlePointerUpOrCancel);
    window.removeEventListener('pointercancel', handlePointerUpOrCancel);
  };
}
