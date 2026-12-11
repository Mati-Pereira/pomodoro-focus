import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

export type ToastTone = 'success' | 'error' | 'info';

export interface ToastState {
  id: number;
  message: string;
  tone: ToastTone;
}

export function Toast({ toast }: { toast: ToastState | null }) {
  if (!toast) return null;

  const Icon =
    toast.tone === 'success'
      ? CheckCircle2
      : toast.tone === 'error'
        ? AlertCircle
        : Info;
  const iconColor =
    toast.tone === 'success'
      ? 'text-success'
      : toast.tone === 'error'
        ? 'text-danger'
        : 'text-accent';

  return (
    <div
      key={toast.id}
      role="status"
      aria-live="polite"
      className="animate-pop fixed bottom-[calc(5.75rem+env(safe-area-inset-bottom))] left-1/2 z-[60] flex w-[min(calc(100%-2rem),26rem)] -translate-x-1/2 items-center gap-2.5 rounded-2xl border border-line bg-panel px-4 py-3 text-sm text-ink shadow-xl md:bottom-6"
    >
      <Icon className={`size-4 shrink-0 ${iconColor}`} />
      <span className="leading-snug">{toast.message}</span>
    </div>
  );
}
