import React from 'react';
import * as Icons from 'lucide-react';

export default function ProfilePage({ settings }) {
  const profile = settings?.profile || {};
  const displayName = profile.displayName || 'Infrastructure Operator';
  const email = profile.email || 'Not configured';

  return (
    <div className="max-w-4xl mx-auto p-8 space-y-6">
      <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
        <div className="p-3 bg-sky-500/10 text-sky-400 rounded-xl border border-sky-500/20">
          <Icons.UserCircle className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-slate-100">Local Profile</h2>
          <p className="text-xs text-slate-400">Browser-local display preferences</p>
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 max-w-lg">
        <div className="space-y-3 text-xs">
          <div className="flex justify-between py-2 border-b border-slate-800">
            <span className="text-slate-400">Display Name</span>
            <span className="text-slate-100 font-mono font-medium">{displayName}</span>
          </div>
          <div className="flex justify-between py-2 border-b border-slate-800">
            <span className="text-slate-400">Email</span>
            <span className="text-slate-100 font-mono font-medium">{email}</span>
          </div>
          <div className="flex justify-between py-2 border-b border-slate-800">
            <span className="text-slate-400">Session Type</span>
            <span className="text-emerald-400 font-medium flex items-center gap-1">
              <Icons.ShieldCheck className="w-3.5 h-3.5" /> Browser local
            </span>
          </div>
          <div className="flex justify-between py-2">
            <span className="text-slate-400">Storage</span>
            <span className="text-slate-200">Browser LocalStorage</span>
          </div>
        </div>
      </div>

      <div className="p-4 bg-slate-900/40 border border-dashed border-slate-800 rounded-2xl text-center text-xs text-slate-500">
        Profile settings are stored only in this browser and can be changed from Settings.
      </div>
    </div>
  );
}
