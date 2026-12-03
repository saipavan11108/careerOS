import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, CheckCircle2, X } from 'lucide-react';
import { ModuleId, ToastItem } from '../types/careeros';

interface CrossModuleToastProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
  onNavigateModule: (id: ModuleId) => void;
}

export const CrossModuleToast: React.FC<CrossModuleToastProps> = ({
  toasts,
  onDismiss,
  onNavigateModule,
}) => {
  return (
    <div
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2 w-[calc(100%-2rem)] max-w-xl pointer-events-none"
      aria-live="polite"
      aria-atomic="true"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            role="status"
            className="pointer-events-auto w-full bg-[#18181B] dark:bg-[#222226] text-[#FFFFFF] dark:text-[#FAFAFA] border border-[#27272A] dark:border-[#3F3F46] rounded-lg shadow-lg px-4 py-2.5 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-[#F59E0B] shrink-0" aria-hidden="true" />
              <span className="text-xs font-medium leading-snug text-[#FAF9F6] dark:text-[#FAFAFA] truncate sm:whitespace-normal">
                {toast.message}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {toast.targetModule && (
                <button
                  type="button"
                  onClick={() => {
                    onNavigateModule(toast.targetModule!);
                    onDismiss(toast.id);
                  }}
                  className="px-2 py-1 rounded bg-[#27272A] dark:bg-[#18181B] hover:bg-[#B45309] dark:hover:bg-[#B45309] text-[11px] font-medium text-[#FFFFFF] transition-colors inline-flex items-center gap-1 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
                >
                  <span>{toast.targetLabel || 'Open'}</span>
                  <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                </button>
              )}

              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                className="p-1 text-[#A1A1AA] hover:text-[#FFFFFF] transition-colors rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
