import { useEffect, useId, type JSX, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { acquireModalPause } from '../../utils/proximityEngine';

export interface InspectorModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  subtitle?: string;
  size?: 'md' | 'lg' | 'xl';
  children: ReactNode;
}

const SIZE_CLASSES: Record<NonNullable<InspectorModalProps['size']>, string> = {
  md: 'max-w-2xl',
  lg: 'max-w-4xl',
  xl: 'max-w-6xl',
};

export function InspectorModal({
  open,
  onClose,
  title,
  eyebrow,
  subtitle,
  size = 'lg',
  children,
}: InspectorModalProps): JSX.Element | null {
  const titleId = useId();
  const subtitleId = useId();

  // Lock background body scroll, pause background animations/proximity, & handle Escape key while open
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

  if (!open || typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={subtitle ? subtitleId : undefined}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      className="modal-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md sm:p-6"
    >
      <div
        className={`modal-panel-enter flex max-h-[85vh] w-full flex-col overflow-hidden rounded-2xl border border-white/[0.10] bg-[#121215] shadow-[0_24px_80px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.06)] ${SIZE_CLASSES[size]}`}
      >
        {/* Sticky pure-monochrome modal header (95% opaque — no nested backdrop-blur during KaTeX scroll) */}
        <header className="sticky top-0 z-10 flex shrink-0 items-start justify-between gap-4 border-b border-white/[0.08] bg-[#121215]/95 px-5 py-4 sm:px-6 sm:py-5">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2
                id={titleId}
                className="font-display text-lg font-semibold tracking-[-0.025em] text-[#FAFAFA] sm:text-xl"
              >
                {title}
              </h2>

              {eyebrow ? (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.10] bg-[#09090B] px-2.5 py-0.5 font-mono text-xs font-medium text-[#A1A1AA]">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: 'var(--accent-led)' }}
                    aria-hidden="true"
                  />
                  <span>{eyebrow}</span>
                </span>
              ) : null}
            </div>

            {subtitle ? (
              <p
                id={subtitleId}
                className="max-w-[68ch] text-base leading-relaxed text-[#A1A1AA]"
              >
                {subtitle}
              </p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-white/[0.12] bg-[#0C0C0E] px-3 py-1.5 font-mono text-xs text-[#E4E4E7] transition-colors hover:border-white/25 hover:bg-[#16161A] hover:text-[#FAFAFA]"
          >
            <span className="hidden text-[11px] text-zinc-500 sm:inline">
              ESC
            </span>
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </header>

        {/* Scrollable modal body */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 text-base leading-relaxed text-[#A1A1AA] sm:px-6 sm:py-6">
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default InspectorModal;
