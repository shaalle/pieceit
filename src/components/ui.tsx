import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';

export function Logo({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const box = size === 'sm' ? 'size-8 rounded-xl gap-[2px] p-[5px]' : 'size-10 rounded-2xl gap-[3px] p-[6px]';
  return (
    <span className="inline-flex items-center gap-2.5 select-none" aria-label="PieceIt">
      <span className={`grid grid-cols-2 bg-brand shadow-[0_4px_0_0_var(--color-brand-700)] ${box}`} aria-hidden>
        <span className="rounded-[4px] bg-white" />
        <span className="rounded-[4px] bg-lavender" />
        <span className="rounded-[4px] bg-lavender" />
        <span className="rounded-[4px] bg-accent" />
      </span>
      <span className={`font-extrabold tracking-tight ${size === 'sm' ? 'text-xl' : 'text-2xl'}`} aria-hidden>
        Piece<span className="text-brand dark:text-violet-400">It</span>
      </span>
    </span>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  wide = false,
  dismissible = true,
  hideTitle = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
  dismissible?: boolean;
  hideTitle?: boolean;
}) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    lastFocus.current = document.activeElement as HTMLElement;
    const t = setTimeout(() => {
      const first = panel.current?.querySelector<HTMLElement>('[data-autofocus], button, [href], input, select, [tabindex]:not([tabindex="-1"])');
      first?.focus();
    }, 50);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && dismissible) {
        e.stopPropagation();
        onClose();
      }
      if (e.key === 'Tab' && panel.current) {
        const els = Array.from(panel.current.querySelectorAll<HTMLElement>('button:not(:disabled), [href], input, select, [tabindex]:not([tabindex="-1"])'));
        if (!els.length) return;
        const first = els[0];
        const last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey, true);
      lastFocus.current?.focus?.();
    };
  }, [open, dismissible, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center p-3 sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-zinc-950/50 backdrop-blur-sm" onClick={dismissible ? onClose : undefined} aria-hidden />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={id}
            className={`card relative max-h-[92dvh] w-full overflow-y-auto p-5 sm:p-7 ${wide ? 'max-w-2xl' : 'max-w-md'}`}
            initial={{ y: 40, scale: 0.96, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 30, scale: 0.97, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
          >
            <div className={`mb-4 flex items-center justify-between gap-3 ${hideTitle ? 'sr-only' : ''}`}>
              <h2 id={id} className="text-xl font-bold">
                {title}
              </h2>
              {dismissible && !hideTitle && (
                <button className="icon-btn size-9 shadow-none" onClick={onClose} aria-label="Close">
                  <X className="size-5" />
                </button>
              )}
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Switch({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl px-1 py-2.5">
      <span>
        <span className="block font-semibold">{label}</span>
        {description && <span className="text-muted-c block text-sm">{description}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${checked ? 'bg-brand' : 'bg-zinc-300 dark:bg-zinc-600'}`}
      >
        <span className={`absolute top-1 left-1 size-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : ''}`} />
        <span className="sr-only">{checked ? 'On' : 'Off'}</span>
      </button>
    </label>
  );
}

export function SectionTitle({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && <p className="mb-1 text-sm font-bold tracking-wide text-brand uppercase dark:text-violet-400">{eyebrow}</p>}
        <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h2>
      </div>
      {children}
    </div>
  );
}
