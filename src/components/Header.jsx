import React from 'react';
import { Activity, Settings, GitCommit } from 'lucide-react';
import { getTintClasses } from '../utils/userSettingsManager';
import versionData from '../version.js';

function getInitials(displayName = '') {
  const initials = displayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

  return initials || 'IO';
}

export default function Header({ settings, onOpenSettings }) {
  const profile = settings?.profile || {};
  const displayName = profile.displayName || 'Infrastructure Operator';
  const email = profile.email || 'Local session';
  const tint = getTintClasses(settings?.appearance?.tint);

  return (
    <header className="h-16 border-b border-slate-800/80 bg-slate-900/60 backdrop-blur sticky top-0 z-40 px-6 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className={`w-8 h-8 rounded-lg ${tint.bgActive} border ${tint.borderClass} flex items-center justify-center ${tint.textClass} font-bold font-mono`}>
          IU
        </div>
        <div>
          <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            Infra UI
            <span className="inline-flex items-center gap-1 text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800/60">
              <Activity className="w-3 h-3 animate-pulse" /> Live
            </span>
            <span className="hidden md:inline-flex items-center gap-1 text-[10px] font-mono text-slate-400 px-2 py-0.5 rounded-full bg-slate-950 border border-slate-800">
              <GitCommit className="w-3 h-3 text-sky-400" /> {versionData.gitCommit}
            </span>
          </h2>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenSettings}
          className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/60 transition-colors text-left group"
          title="Open Settings"
        >
          {profile.avatar ? (
            <img
              src={profile.avatar}
              alt={displayName}
              className={`w-7 h-7 rounded-lg object-cover border border-slate-700 group-hover:${tint.borderClass} transition-colors`}
            />
          ) : (
            <span className={`w-7 h-7 rounded-lg border ${tint.borderClass} ${tint.bgActive} ${tint.textClass} flex items-center justify-center text-[10px] font-bold`}>
              {getInitials(displayName)}
            </span>
          )}
          <div className="hidden sm:block">
            <p className={`text-xs font-medium text-slate-200 group-hover:${tint.textClass} transition-colors`}>
              {displayName}
            </p>
            <p className="text-[10px] text-slate-400 font-mono">{email}</p>
          </div>
          <Settings className={`w-3.5 h-3.5 text-slate-400 group-hover:${tint.textClass} transition-colors ml-1`} />
        </button>
      </div>
    </header>
  );
}
