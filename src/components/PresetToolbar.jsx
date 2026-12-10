import React, { useRef } from 'react';
import * as Icons from 'lucide-react';
import { PRESET_FILES, SAVED_PRESET_PREFIX } from '../utils/presetManager';

export default function PresetToolbar({
  searchQuery,
  setSearchQuery,
  selectedPreset,
  onSelectPreset,
  onExportPreset,
  onImportPreset,
  savedPresets = [],
  onOpenPresetManager,
  onResetDefaults,
  onOpenAddGroupModal,
  cardViewMode,
  setCardViewMode,
  hideHiddenGroupsEntirely,
  setHideHiddenGroupsEntirely,
  onFetchProxy,
  isFetchingProxy
}) {
  const fileInputRef = useRef(null);

  const DownloadIcon = Icons.Download;
  const UploadIcon = Icons.Upload;
  const RotateCcwIcon = Icons.RotateCcw;
  const PlusIcon = Icons.Plus;
  const FileJsonIcon = Icons.FileJson;
  const SearchIcon = Icons.Search;
  const BookmarkIcon = Icons.Bookmark;
  const RefreshCwIcon = Icons.RefreshCw;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        onImportPreset(event.target.result);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-xl backdrop-blur-md flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-4">
      {/* Search Input */}
      <div className="relative flex-1 min-w-[240px]">
        <SearchIcon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={searchQuery || ''}
          onChange={(e) => setSearchQuery && setSearchQuery(e.target.value)}
          placeholder="Search services by name, URL, or #tag..."
          className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
        />
      </div>

      {/* Action Controls */}
      <div className="flex flex-wrap items-center gap-2.5">
        {/* View Mode Toggle (Triple State) */}
        {setCardViewMode && (
          <div className="flex items-center bg-slate-950 border border-slate-800 rounded-xl p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setCardViewMode('normal')}
              className={`px-2.5 py-1.5 rounded-lg font-medium transition-colors ${
                cardViewMode === 'normal' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Normal view with descriptions and tags"
            >
              Normal
            </button>
            <button
              type="button"
              onClick={() => setCardViewMode('compact')}
              className={`px-2.5 py-1.5 rounded-lg font-medium transition-colors ${
                cardViewMode === 'compact' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Compact view (logo height)"
            >
              Compact
            </button>
            <button
              type="button"
              onClick={() => setCardViewMode('minimal')}
              className={`px-2.5 py-1.5 rounded-lg font-medium transition-colors ${
                cardViewMode === 'minimal' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Minimal view (width of title, stacked horizontally, no address)"
            >
              Minimal
            </button>
          </div>
        )}

        {/* Hide Hidden Groups Toggle */}
        {setHideHiddenGroupsEntirely && (
          <button
            type="button"
            onClick={() => setHideHiddenGroupsEntirely(!hideHiddenGroupsEntirely)}
            className={`px-3 py-2 border rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors ${
              hideHiddenGroupsEntirely
                ? 'bg-amber-950/60 border-amber-800/80 text-amber-300'
                : 'bg-slate-800 border-slate-700/80 text-slate-300 hover:bg-slate-700'
            }`}
            title="Toggle whether hidden groups are shown as placeholders or completely hidden"
          >
            <span>Hide Hidden: {hideHiddenGroupsEntirely ? 'Entirely' : 'Bar'}</span>
          </button>
        )}

        {/* Preset Selector */}
        <div className="flex items-center gap-2">
          <FileJsonIcon className="w-4 h-4 text-sky-400" />
          <select
            value={selectedPreset || 'custom'}
            onChange={(e) => onSelectPreset && onSelectPreset(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-sky-500 cursor-pointer font-medium"
          >
            <option value="custom">-- Current Custom Layout --</option>
            {savedPresets.length > 0 && (
              <optgroup label="My Saved Presets">
                {savedPresets.map((preset) => (
                  <option key={preset.id} value={`${SAVED_PRESET_PREFIX}${preset.id}`}>
                    Saved: {preset.name}
                  </option>
                ))}
              </optgroup>
            )}
            <optgroup label="Built-in Presets">
              {PRESET_FILES.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  Preset: {preset.name}
                </option>
              ))}
            </optgroup>
          </select>
        </div>

        {/* Saved Preset Library */}
        <button
          type="button"
          onClick={onOpenPresetManager}
          className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700/80 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors"
          title="Save the current layout and manage stored presets"
        >
          <BookmarkIcon className="w-4 h-4 text-sky-400" />
          <span>
            Presets{savedPresets.length > 0 ? ` (${savedPresets.length})` : ''}
          </span>
        </button>

        {/* Discover services from the configured NPM Proxy Manager */}
        {onFetchProxy && (
          <button
            type="button"
            onClick={onFetchProxy}
            disabled={isFetchingProxy}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700/80 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            title="Discover services from the configured NPM Proxy Manager"
          >
            <RefreshCwIcon className={`w-4 h-4 text-sky-400 ${isFetchingProxy ? 'animate-spin' : ''}`} />
            <span>{isFetchingProxy ? 'Discovering...' : 'Discover NPM'}</span>
          </button>
        )}

        {/* New Group */}
        <button
          type="button"
          onClick={onOpenAddGroupModal}
          className="px-3.5 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm shadow-sky-600/30 transition-all"
        >
          <PlusIcon className="w-4 h-4" />
          <span>New Group</span>
        </button>

        {/* Export JSON */}
        <button
          type="button"
          onClick={onExportPreset}
          className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700/80 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors"
          title="Export layout as JSON file"
        >
          <DownloadIcon className="w-4 h-4 text-emerald-400" />
          <span>Export</span>
        </button>

        {/* Import JSON */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700/80 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors"
          title="Import JSON preset file"
        >
          <UploadIcon className="w-4 h-4 text-indigo-400" />
          <span>Import</span>
        </button>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept=".json"
          className="hidden"
        />

        {/* Reset Default */}
        <button
          type="button"
          onClick={onResetDefaults}
          className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-amber-300 border border-slate-700/80 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors"
          title="Reset to default infrastructure preset"
        >
          <RotateCcwIcon className="w-4 h-4" />
          <span>Reset</span>
        </button>
      </div>
    </div>
  );
}
