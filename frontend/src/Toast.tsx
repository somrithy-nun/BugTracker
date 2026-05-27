import { X } from 'lucide-react';
import { useEffect } from 'react';

export interface ToastMessage {
  id: number;
  message: string;
  tone?: 'info' | 'danger';
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  useEffect(() => {
    if (!toast) {
      return;
    }

    const timeout = window.setTimeout(onDismiss, 4500);
    return () => window.clearTimeout(timeout);
  }, [toast, onDismiss]);

  if (!toast) {
    return null;
  }

  return (
    <div className={`toast ${toast.tone ?? 'info'}`} role="alert" aria-live="assertive">
      <span>{toast.message}</span>
      <button className="toast-close" title="Dismiss notification" onClick={onDismiss}>
        <X size={16} />
      </button>
    </div>
  );
}
