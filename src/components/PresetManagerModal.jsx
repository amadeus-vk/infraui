import React, { useEffect, useState } from 'react';
import { X, Bookmark, Save, Trash2, FolderOpen, Info } from 'lucide-react';

function formatTimestamp(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export default function PresetManagerModal({
  isOpen,
  onClose,
  savedPresets = [],
  onSavePreset,
  onLoadPreset,
  onDeletePreset
}) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return undefined;

    setError('');
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter a name for this preset.');
      return;
    }

    const result = onSavePreset ? onSavePreset(trimmed) : false;
    if (result === false) {
      setError('Could not save the preset. Pick a different name or try again.');
      return;
    }
    if (result === true) {
      setName('');
      setError('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl relative animate-in fade-in zoom-in-95 duration-150">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg"
          title="Close preset manager"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
          <Bookmark className="w-5 h-5 text-sky-400" />
          <h3 className="text-lg font-bold text-slate-100">Saved Presets</h3>
        </div>

        <p className="text-xs text-slate-400 mt-3">
          Store as many layouts as you need. Saved presets live in this browser (localStorage)
          and are private to this device.
        </p>

        {/* Save current layout */}
        <form onSubmit={handleSubmit} className="mt-4 space-y-2">
          <label className="block text-xs font-semibold text-slate-300">Save current layout as</label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (error) setError('');
              }}
              placeholder="e.g. Home Lab - Production"
              maxLength={80}
              className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
              title="Store the current layout as a named preset"
            >
              <Save className="w-4 h-4" />
              <span>Save</span>
            </button>
          </div>
          {error && <p className="text-xs text-rose-400">{error}</p>}
          <p className="text-[10px] text-slate-500">
            Saving with an existing name replaces that preset after confirmation.
          </p>
        </form>

        {/* Preset library */}
        <div className="mt-5 pt-4 border-t border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-semibold text-slate-300 uppercase tracking-wide">
              Stored presets ({savedPresets.length})
            </p>
            <p className="text-[10px] text-slate-500">Newest last</p>
          </div>

          {savedPresets.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-800 bg-slate-950/40 px-4 py-6 text-center">
              <Info className="w-5 h-5 mx-auto text-slate-600 mb-2" />
              <p className="text-xs text-slate-500">
                No saved presets yet. Name the current layout above to store it.
              </p>
            </div>
          ) : (
            <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {savedPresets.map((preset) => {
                const groups = preset.config?.groups || [];
                const serviceCount = groups.reduce(
                  (total, group) => total + (group.services?.length || 0),
                  0
                );
                const updatedAt = formatTimestamp(preset.updatedAt);

                return (
                  <li
                    key={preset.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-100 truncate">{preset.name}</p>
                      <p className="text-[11px] text-slate-500">
                        {groups.length} group{groups.length === 1 ? '' : 's'} · {serviceCount} service
                        {serviceCount === 1 ? '' : 's'}
                        {updatedAt ? ` · ${updatedAt}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onLoadPreset?.(preset.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1.5 transition-colors"
                        title={`Load preset "${preset.name}"`}
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                        <span>Load</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePreset?.(preset.id)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950 text-slate-400 hover:text-rose-300 transition-colors"
                        title={`Delete preset "${preset.name}"`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex justify-end pt-4 mt-4 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-medium"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
