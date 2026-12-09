import React, { useState } from 'react';
import {
  Server,
  Info,
  User,
  FileText,
  Settings,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen
} from 'lucide-react';
import { getTintClasses } from '../utils/userSettingsManager';

export const NAV_ITEMS = [
  { id: 'internal-services', label: 'Infrastructure', icon: Server, badge: 'Active', section: 'main' },
  { id: 'about-us', label: 'About', icon: Info, badge: null, section: 'main' },
  { id: 'profile', label: 'Profile', icon: User, badge: 'Local', section: 'workspace' },
  { id: 'logging', label: 'Logging & Audit', icon: FileText, badge: 'Logs', section: 'workspace' },
  { id: 'settings', label: 'Settings', icon: Settings, badge: 'Local', section: 'workspace' }
];

export default function Sidebar({ activeTab, setActiveTab, settings }) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const visibleNav = settings?.navigation || {};
  const tint = getTintClasses(settings?.appearance?.tint);

  const mainItems = NAV_ITEMS.filter((item) => item.section === 'main' && visibleNav[item.id] !== false);
  const workspaceItems = NAV_ITEMS.filter((item) => item.section === 'workspace' && visibleNav[item.id] !== false);

  const renderNavGroup = (items, title) => (
    <div className="mb-5">
      {!isCollapsed && (
        <p className="px-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2">
          {title}
        </p>
      )}
      {isCollapsed && <div className="h-px bg-slate-800 my-2 mx-2" />}

      <nav className="space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              title={isCollapsed ? item.label : undefined}
              className={`w-full flex items-center ${
                isCollapsed ? 'justify-center px-2 py-2.5' : 'justify-between px-3 py-2.5'
              } rounded-xl text-xs font-medium transition-all group ${
                isActive
                  ? `${tint.bgActive} ${tint.textClass} border ${tint.borderClass}`
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? tint.textClass : 'text-slate-500 group-hover:text-slate-300'}`} />
                {!isCollapsed && <span>{item.label}</span>}
              </div>

              {!isCollapsed && (
                <div className="flex items-center gap-1.5">
                  {item.badge && (
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                      isActive ? `${tint.bgActive} ${tint.textClass}` : 'bg-slate-800 text-slate-500'
                    }`}>
                      {item.badge}
                    </span>
                  )}
                  <ChevronRight className={`w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity ${isActive ? `opacity-100 ${tint.textClass}` : 'text-slate-600'}`} />
                </div>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );

  return (
    <aside className={`${isCollapsed ? 'w-16' : 'w-64'} border-r border-slate-800/80 bg-slate-900/40 p-3 flex flex-col justify-between shrink-0 transition-all duration-300 ease-in-out`}>
      <div>
        <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'justify-between'} mb-4 px-1 pb-3 border-b border-slate-800/80`}>
          {!isCollapsed && (
            <span className="text-[11px] font-mono font-medium text-slate-400">Navigation</span>
          )}
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
            title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {isCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        {mainItems.length > 0 && renderNavGroup(mainItems, 'Main Sections')}
        {workspaceItems.length > 0 && renderNavGroup(workspaceItems, 'Workspace')}
      </div>

      <div className={`pt-3 border-t border-slate-800/80 ${isCollapsed ? 'text-center px-0' : 'px-2'}`}>
        {isCollapsed ? (
          <span className="text-[10px] font-mono text-slate-500">v1.0</span>
        ) : (
          <>
            <p className="text-[11px] text-slate-500 font-mono">Infra UI v1.0</p>
            <p className="text-[10px] text-slate-600">Local-first service directory</p>
          </>
        )}
      </div>
    </aside>
  );
}
