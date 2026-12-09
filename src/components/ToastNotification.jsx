import React from 'react';
import { Info, CheckCircle2, XCircle } from 'lucide-react';

export default function ToastNotification({ notification }) {
  if (!notification) return null;

  return (
    <div className="fixed top-20 right-6 z-50 pointer-events-none animate-in fade-in slide-in-from-top-2 duration-200">
      <div
        className={`pointer-events-auto px-4 py-3 rounded-xl border shadow-2xl flex items-center gap-2.5 text-xs font-medium backdrop-blur-md ${
          notification.type === 'error'
            ? 'bg-rose-950/95 border-rose-800 text-rose-200 shadow-rose-950/40'
            : notification.type === 'success'
            ? 'bg-emerald-950/95 border-emerald-800 text-emerald-200 shadow-emerald-950/40'
            : 'bg-slate-900/95 border-slate-700 text-slate-200 shadow-slate-950/50'
        }`}
      >
        {notification.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
        {notification.type === 'error' && <XCircle className="w-4 h-4 text-rose-400 shrink-0" />}
        {notification.type !== 'success' && notification.type !== 'error' && (
          <Info className="w-4 h-4 text-sky-400 shrink-0" />
        )}
        <span>{notification.message}</span>
      </div>
    </div>
  );
}
