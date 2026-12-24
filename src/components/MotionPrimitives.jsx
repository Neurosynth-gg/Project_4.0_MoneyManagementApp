import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useSpring } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { formatMoney } from '../constants/finance';
import { SPRING_SNAPPY } from '../constants/motion';

export function AnimatedMoney({ value, currency = 'IDR', className = '' }) {
  const spring = useSpring(value || 0, { stiffness: 120, damping: 22, mass: 0.7 });
  const [display, setDisplay] = useState(value || 0);
  const firstRun = useRef(true);

  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      spring.jump(value || 0);
      setDisplay(value || 0);
      return;
    }
    spring.set(value || 0);
  }, [value, spring]);

  useEffect(() => {
    const unsub = spring.on('change', (latest) => {
      setDisplay(latest);
    });
    return () => unsub();
  }, [spring]);

  return <span className={`font-mono-num ${className}`}>{formatMoney(display, currency)}</span>;
}

export function InteractiveCard({ children, className = '', delay = 0, onClick }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, delay, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -2, transition: { duration: 0.18 } }}
      onClick={onClick}
      className={`bg-white dark:bg-[#0A0A0A] border border-gray-200/80 dark:border-neutral-800 rounded-2xl transition-colors duration-200 hover:border-gray-300 dark:hover:border-neutral-700 hover:shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:hover:shadow-[0_8px_30px_rgb(255,255,255,0.03)] ${className}`}
    >
      {children}
    </motion.div>
  );
}

export function SpringButton({
  children,
  onClick,
  type = 'button',
  variant = 'primary',
  className = '',
  disabled = false,
  title,
}) {
  const base =
    variant === 'primary'
      ? 'bg-gray-900 text-white hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200 shadow-xs'
      : variant === 'secondary'
        ? 'bg-white text-gray-800 border border-gray-200 hover:border-gray-300 hover:bg-gray-50 dark:bg-[#0D0D0D] dark:text-neutral-200 dark:border-neutral-800 dark:hover:border-neutral-700 dark:hover:bg-[#141414]'
        : variant === 'danger'
          ? 'bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-400 dark:border-rose-900'
          : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-900';

  return (
    <motion.button
      type={type}
      title={title}
      disabled={disabled}
      onClick={onClick}
      whileHover={disabled ? undefined : { scale: 1.015 }}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      transition={SPRING_SNAPPY}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${base} ${className}`}
    >
      {children}
    </motion.button>
  );
}

export function ModalShell({ open, onClose, title, subtitle, maxWidth = 'max-w-lg', children }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-gray-950/35 dark:bg-black/75 backdrop-blur-[3px]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={SPRING_SNAPPY}
            className={`relative w-full ${maxWidth} bg-white dark:bg-[#0A0A0A] border border-gray-200 dark:border-neutral-800 rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col`}
          >
            <div className="flex items-start justify-between px-6 py-5 border-b border-gray-100 dark:border-neutral-800">
              <div>
                <h3 className="text-base font-semibold text-gray-900 dark:text-neutral-100 tracking-tight">
                  {title}
                </h3>
                {subtitle && (
                  <p className="text-xs text-gray-500 dark:text-neutral-400 mt-0.5">{subtitle}</p>
                )}
              </div>
              <motion.button
                type="button"
                whileHover={{ rotate: 90, scale: 1.05 }}
                whileTap={{ scale: 0.9 }}
                transition={{ duration: 0.18 }}
                onClick={onClose}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 dark:text-neutral-500 dark:hover:text-white dark:hover:bg-neutral-900 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </motion.button>
            </div>
            <div className="overflow-y-auto px-6 py-5">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function ToastStack({ toasts, onDismiss }) {
  return (
    <div className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => {
          const Icon =
            toast.type === 'error'
              ? AlertCircle
              : toast.type === 'info'
                ? Info
                : CheckCircle2;
          const accent =
            toast.type === 'error'
              ? 'border-rose-200 bg-rose-50/95 text-rose-900 dark:border-rose-900 dark:bg-rose-950/95 dark:text-rose-200'
              : toast.type === 'info'
                ? 'border-gray-200 bg-white/95 text-gray-900 dark:border-neutral-800 dark:bg-[#0D0D0D]/95 dark:text-neutral-100'
                : 'border-emerald-200 bg-emerald-50/95 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/95 dark:text-emerald-200';
          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 18, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.95 }}
              transition={SPRING_SNAPPY}
              className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-xl border shadow-lg backdrop-blur-md ${accent}`}
            >
              <Icon className="w-4 h-4 mt-0.5 shrink-0" />
              <div className="flex-1 text-xs font-medium leading-relaxed">{toast.message}</div>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                className="opacity-60 hover:opacity-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
