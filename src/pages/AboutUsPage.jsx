import React from 'react';
import * as Icons from 'lucide-react';

export default function AboutUsPage() {
  return (
    <div className="max-w-4xl mx-auto p-8 space-y-6">
      <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
        <div className="p-3 bg-sky-500/10 text-sky-400 rounded-xl border border-sky-500/20">
          <Icons.Info className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-slate-100">About Infra UI</h2>
          <p className="text-xs text-slate-400">A portable, local-first infrastructure service directory</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3">
          <h3 className="font-semibold text-sky-400 text-sm flex items-center gap-2">
            <Icons.Target className="w-4 h-4" /> Purpose
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Infra UI provides a clean landing page for infrastructure services. Groups, links, presets, and preferences remain in the browser unless a user explicitly exports them.
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3">
          <h3 className="font-semibold text-sky-400 text-sm flex items-center gap-2">
            <Icons.Cpu className="w-4 h-4" /> Technology
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            React, Vite, Tailwind CSS, and Nginx. The production image contains only the compiled static application and its health endpoint.
          </p>
        </div>
      </div>

      <div className="p-4 bg-slate-900/40 border border-dashed border-slate-800 rounded-2xl text-center text-xs text-slate-500">
        This section is intentionally generic so downstream operators can adapt the open-source project to their own organization.
      </div>
    </div>
  );
}
