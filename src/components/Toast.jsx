import React from 'react';
import { CircleCheck, TriangleAlert, Info, X } from 'lucide-react';

const ICONS = {
  success: CircleCheck,
  error: TriangleAlert,
  info: Info,
};

const STYLES = {
  success: 'border-success-500/40 text-success-400',
  error: 'border-danger-500/40 text-danger-400',
  info: 'border-brand-500/40 text-brand-400',
};

export default function ToastContainer({ toasts, dismiss }) {
  return (
    <div className="fixed bottom-5 right-5 z-[200] flex flex-col gap-2 items-end pointer-events-none">
      {toasts.map((toast) => {
        const Icon = ICONS[toast.kind] || Info;
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center gap-2.5 card-surface !rounded-lg px-3.5 py-2.5 shadow-xl shadow-black/50 border ${
              STYLES[toast.kind] || STYLES.info
            } animate-slide-up`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="text-sm text-slate-200 light-theme:text-slate-700">
              {toast.message}
            </span>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              className="text-slate-500 hover:text-slate-300 transition ml-1"
              aria-label="Đóng"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
