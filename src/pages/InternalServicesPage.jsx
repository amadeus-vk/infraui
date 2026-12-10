import React, { useState, useEffect } from 'react';
import ServiceGroup from '../components/ServiceGroup';
import PresetToolbar from '../components/PresetToolbar';
import PresetManagerModal from '../components/PresetManagerModal';
import AddServiceModal from '../components/AddServiceModal';
import AddGroupModal from '../components/AddGroupModal';
import ToastNotification from '../components/ToastNotification';
import {
  loadConfig,
  saveConfig,
  exportPresetAsJSON,
  validateAndParseImportedJSON,
  resetConfigToDefault,
  loadPresetFromFile,
  loadSavedPresets,
  saveNamedPreset,
  deleteSavedPreset,
  getSavedPreset,
  SAVED_PRESET_PREFIX
} from '../utils/presetManager';
import { addLogEntry } from '../utils/loggingManager';
import { fetchProxyServices } from '../utils/proxyFetcher';
import versionData from '../version.js';
import { ShieldCheck, GitCommit } from 'lucide-react';

export default function InternalServicesPage({ settings }) {
  const [config, setConfig] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPreset, setSelectedPreset] = useState('custom');
  const [savedPresets, setSavedPresets] = useState(() => loadSavedPresets());
  const [isPresetManagerOpen, setIsPresetManagerOpen] = useState(false);
  const [notification, setNotification] = useState(null);
  const [isFetchingProxy, setIsFetchingProxy] = useState(false);

  // View modes & toggles
  const [cardViewMode, setCardViewMode] = useState('normal'); // 'normal' | 'compact' | 'minimal'
  const [hideHiddenGroupsEntirely, setHideHiddenGroupsEntirely] = useState(false);

  // Modals state
  const [isAddGroupOpen, setIsAddGroupOpen] = useState(false);
  const [isAddServiceOpen, setIsAddServiceOpen] = useState(false);
  const [targetGroupIdForService, setTargetGroupIdForService] = useState(null);

  // Edit Service state
  const [isEditServiceOpen, setIsEditServiceOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [editingServiceGroupId, setEditingServiceGroupId] = useState(null);

  // Show temporary toast notification
  const showToast = (message, type = 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  // Initial load
  useEffect(() => {
    async function init() {
      const initialConfig = await loadConfig();
      setConfig(initialConfig);
    }
    init();
  }, []);

  // Save config to localStorage whenever modified
  const updateConfig = (newConfig) => {
    setConfig(newConfig);
    saveConfig(newConfig);
  };

  if (!config) {
    return (
      <div className="p-12 text-center text-slate-400">
        <div className="inline-block animate-spin w-6 h-6 border-2 border-sky-500 border-t-transparent rounded-full mb-2"></div>
        <p>Loading Internal Services layout...</p>
      </div>
    );
  }

  // --- Handlers ---

  const handleLoadSavedPreset = (presetId) => {
    const preset = savedPresets.find((item) => item.id === presetId) || getSavedPreset(presetId);
    if (!preset) {
      showToast('Saved preset not found', 'error');
      return;
    }
    updateConfig(preset.config);
    setSelectedPreset(`${SAVED_PRESET_PREFIX}${preset.id}`);
    showToast(`Loaded preset "${preset.name}"`, 'success');
  };

  const handleSavePreset = (name) => {
    try {
      const trimmedName = String(name || '').trim();
      const existing = savedPresets.find(
        (item) => item.name.toLowerCase() === trimmedName.toLowerCase()
      );
      if (
        existing &&
        !window.confirm(`Replace the saved preset "${existing.name}" with the current layout?`)
      ) {
        return null;
      }

      const saved = saveNamedPreset(config, trimmedName, { overwrite: true });
      setSavedPresets(loadSavedPresets());
      setSelectedPreset(`${SAVED_PRESET_PREFIX}${saved.id}`);
      showToast(`Saved preset "${saved.name}"`, 'success');
      return true;
    } catch (error) {
      showToast(error.message || 'Failed to save preset', 'error');
      return false;
    }
  };

  const handleDeleteSavedPreset = (presetId) => {
    const preset = savedPresets.find((item) => item.id === presetId) || getSavedPreset(presetId);
    if (!preset) {
      showToast('Saved preset not found', 'error');
      return;
    }
    if (!window.confirm(`Delete saved preset "${preset.name}"? This cannot be undone.`)) {
      return;
    }

    try {
      const deleted = deleteSavedPreset(presetId);
      if (!deleted) {
        showToast('Saved preset not found', 'error');
        return;
      }
      setSavedPresets(loadSavedPresets());
      if (selectedPreset === `${SAVED_PRESET_PREFIX}${presetId}`) {
        setSelectedPreset('custom');
      }
      showToast(`Deleted preset "${preset.name}"`, 'info');
    } catch (error) {
      showToast(error.message || 'Failed to delete preset', 'error');
    }
  };

  const handleSelectPreset = async (presetId) => {
    if (presetId === 'custom') {
      setSelectedPreset('custom');
      return;
    }

    if (presetId.startsWith(SAVED_PRESET_PREFIX)) {
      handleLoadSavedPreset(presetId.slice(SAVED_PRESET_PREFIX.length));
      return;
    }

    setSelectedPreset(presetId);
    const presetPath = `presets/${presetId}.json`;
    const newPreset = await loadPresetFromFile(presetPath);
    updateConfig(newPreset);
    showToast(`Loaded preset "${newPreset.name}"`, 'success');
  };

  const handleExportPreset = () => {
    exportPresetAsJSON(config, `infraui-services-${config.id || 'export'}.json`);
    showToast('Exported preset JSON to downloads', 'success');
  };

  const handleImportPreset = (jsonString) => {
    try {
      const imported = validateAndParseImportedJSON(jsonString);
      updateConfig(imported);
      setSelectedPreset('custom');
      showToast(
        `Imported "${imported.name || 'Custom'}" — use Presets to store it in your library`,
        'success'
      );
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleResetDefaults = async () => {
    const defaultConfig = await resetConfigToDefault();
    updateConfig(defaultConfig);
    setSelectedPreset('default-services');
    showToast('Reset configuration to default presets', 'info');
  };

  const handleFetchProxy = async () => {
    setIsFetchingProxy(true);
    try {
      const discoveredGroup = await fetchProxyServices(config.groups);
      if (!discoveredGroup.services.length) {
        showToast('No new proxy services were found', 'info');
        return;
      }

      const existingGroupIndex = config.groups.findIndex(
        (group) => group.id === discoveredGroup.id
      );
      const groups = [...config.groups];
      if (existingGroupIndex >= 0) {
        groups[existingGroupIndex] = discoveredGroup;
      } else {
        groups.push(discoveredGroup);
      }

      updateConfig({ ...config, groups });
      setSelectedPreset('custom');
      showToast(`Discovered ${discoveredGroup.services.length} proxy services`, 'success');
    } catch (error) {
      const message = error.status === 401
        ? 'Verify the DB admin password in Settings before discovering proxy services'
        : error.message;
      showToast(message, 'error');
    } finally {
      setIsFetchingProxy(false);
    }
  };

  // Drag and drop service move
  const handleDropService = (serviceId, sourceGroupId, targetGroupId) => {
    if (!serviceId || !sourceGroupId || !targetGroupId) return;

    let movedService = null;

    // Find and remove from source group
    const updatedGroups = config.groups.map((group) => {
      if (group.id === sourceGroupId) {
        const remainingServices = (group.services || []).filter((s) => {
          if (s.id === serviceId) {
            movedService = s;
            return false;
          }
          return true;
        });
        return { ...group, services: remainingServices };
      }
      return group;
    });

    if (!movedService) return;

    // Add to target group
    const finalGroups = updatedGroups.map((group) => {
      if (group.id === targetGroupId) {
        const currentServices = group.services || [];
        const exists = currentServices.some(s => s.id === movedService.id);
        if (exists) return group;
        return { ...group, services: [...currentServices, movedService] };
      }
      return group;
    });

    updateConfig({ ...config, groups: finalGroups });
    setSelectedPreset('custom');
  };

  // Group Operations
  const handleAddGroup = (newGroup) => {
    const updatedGroups = [newGroup, ...config.groups];
    updateConfig({ ...config, groups: updatedGroups });
    setSelectedPreset('custom');

    addLogEntry(
      'SUCCESS',
      'Create Service Group',
      `Created group "${newGroup.title}" (Shared: ${newGroup.is_shared !== false}) [Commit: ${versionData.gitCommit}]`,
      settings?.profile?.email || 'local-user'
    );

    showToast(`Created group "${newGroup.title}" (${newGroup.is_shared !== false ? 'Shared' : 'Private'})`, 'success');
  };

  const handleDeleteGroup = (groupId) => {
    const updatedGroups = config.groups.filter(g => g.id !== groupId);
    updateConfig({ ...config, groups: updatedGroups });
    setSelectedPreset('custom');
    showToast('Deleted group', 'info');
  };

  const handleToggleHideGroup = (groupId) => {
    const updatedGroups = config.groups.map(g => {
      if (g.id === groupId) return { ...g, hidden: !g.hidden };
      return g;
    });
    updateConfig({ ...config, groups: updatedGroups });
  };

  const handleToggleSharedGroup = (groupId) => {
    const updatedGroups = config.groups.map(g => {
      if (g.id === groupId) {
        const nextShared = g.is_shared === false;
        showToast(`Group "${g.title}" is now ${nextShared ? 'Shared with all users' : 'Private'}`, 'info');
        return { ...g, is_shared: nextShared };
      }
      return g;
    });
    updateConfig({ ...config, groups: updatedGroups });
    setSelectedPreset('custom');
  };

  const handleRenameGroup = (groupId, newTitle, newDescription) => {
    const updatedGroups = config.groups.map(g => {
      if (g.id === groupId) return { ...g, title: newTitle, description: newDescription };
      return g;
    });
    updateConfig({ ...config, groups: updatedGroups });
    setSelectedPreset('custom');
    showToast('Updated group details', 'success');
  };

  // Service Operations
  const handleAddService = (payload) => {
    const service = payload.service || payload;
    const groupId = payload.groupId || targetGroupIdForService || config.groups[0]?.id;

    if (!groupId || !service) return;

    const updatedGroups = config.groups.map(g => {
      if (g.id === groupId) {
        return { ...g, services: [...(g.services || []), service] };
      }
      return g;
    });

    updateConfig({ ...config, groups: updatedGroups });
    setSelectedPreset('custom');

    addLogEntry(
      'SUCCESS',
      'Add Service Link',
      `Added link "${service.name}" (${service.url}) to group "${groupId}" [Commit: ${versionData.gitCommit}]`,
      settings?.profile?.email || 'local-user'
    );

    showToast(`Added service link "${service.name}"`, 'success');
  };

  const handleDeleteService = (groupId, serviceId) => {
    const updatedGroups = config.groups.map(g => {
      if (g.id === groupId) {
        return { ...g, services: (g.services || []).filter(s => s.id !== serviceId) };
      }
      return g;
    });
    updateConfig({ ...config, groups: updatedGroups });
    setSelectedPreset('custom');
    showToast('Removed service link', 'info');
  };

  const handleOpenEditService = (service, groupId) => {
    setEditingService(service);
    setEditingServiceGroupId(groupId);
    setIsEditServiceOpen(true);
  };

  const handleUpdateService = (updatedService, targetGroupId) => {
    const updatedGroups = config.groups.map(g => {
      const withoutService = (g.services || []).filter(s => s.id !== updatedService.id);
      if (g.id === targetGroupId) {
        return { ...g, services: [...withoutService, updatedService] };
      }
      return { ...g, services: withoutService };
    });

    updateConfig({ ...config, groups: updatedGroups });
    setSelectedPreset('custom');

    addLogEntry(
      'SUCCESS',
      'Edit Service Link',
      `Updated link "${updatedService.name}" (${updatedService.url}) [Commit: ${versionData.gitCommit}]`,
      settings?.profile?.email || 'local-user'
    );

    showToast(`Updated service link "${updatedService.name}"`, 'success');
  };

  const openAddServiceModalForGroup = (groupId) => {
    setTargetGroupIdForService(groupId);
    setIsAddServiceOpen(true);
  };

  return (
    <>
      <ToastNotification notification={notification} />

      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/40 p-6 rounded-2xl border border-slate-800/80">
          <div>
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-sky-950 text-sky-400 border border-sky-800/60 text-xs font-mono font-medium flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> Local-first configuration
              </span>

              <span className="px-2.5 py-0.5 rounded-full bg-slate-900 text-slate-400 border border-slate-800 text-xs font-mono flex items-center gap-1">
                <GitCommit className="w-3 h-3 text-sky-400" /> Commit: {versionData.gitCommit}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-slate-100">Infrastructure Services</h1>
            <p className="text-sm text-slate-400 mt-1">
              Organize service links into groups and keep the layout in this browser.
            </p>
          </div>
        </div>

        {/* Preset Toolbar */}
        <PresetToolbar
          savedPresets={savedPresets}
          onOpenPresetManager={() => setIsPresetManagerOpen(true)}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          selectedPreset={selectedPreset}
          onSelectPreset={handleSelectPreset}
          onExportPreset={handleExportPreset}
          onImportPreset={handleImportPreset}
          onResetDefaults={handleResetDefaults}
          onOpenAddGroupModal={() => setIsAddGroupOpen(true)}
          cardViewMode={cardViewMode}
          setCardViewMode={setCardViewMode}
          hideHiddenGroupsEntirely={hideHiddenGroupsEntirely}
          setHideHiddenGroupsEntirely={setHideHiddenGroupsEntirely}
          onFetchProxy={handleFetchProxy}
          isFetchingProxy={isFetchingProxy}
        />

        {/* Groups List */}
        <div className="space-y-6">
          {config.groups.map((group) => (
            <ServiceGroup
              key={group.id}
              group={group}
              onDropService={handleDropService}
              onDeleteGroup={handleDeleteGroup}
              onToggleHide={handleToggleHideGroup}
              onToggleShared={handleToggleSharedGroup}
              onRenameGroup={handleRenameGroup}
              onDeleteService={handleDeleteService}
              onEditService={handleOpenEditService}
              onOpenAddServiceModal={openAddServiceModalForGroup}
              searchQuery={searchQuery}
              cardViewMode={cardViewMode}
              hideHiddenGroupsEntirely={hideHiddenGroupsEntirely}
            />
          ))}

          {config.groups.length === 0 && (
            <div className="text-center py-12 border-2 border-dashed border-slate-800 rounded-2xl bg-slate-900/30">
              <p className="text-slate-400 text-sm mb-3">No groups available in dashboard.</p>
              <button
                type="button"
                onClick={() => setIsAddGroupOpen(true)}
                className="px-4 py-2 bg-sky-600 text-white text-xs font-medium rounded-xl hover:bg-sky-500"
              >
                Add First Group
              </button>
            </div>
          )}
        </div>

        {/* Modals */}
        <PresetManagerModal
          isOpen={isPresetManagerOpen}
          onClose={() => setIsPresetManagerOpen(false)}
          savedPresets={savedPresets}
          onSavePreset={handleSavePreset}
          onLoadPreset={handleLoadSavedPreset}
          onDeletePreset={handleDeleteSavedPreset}
        />

        <AddGroupModal
          isOpen={isAddGroupOpen}
          onClose={() => setIsAddGroupOpen(false)}
          onAdd={handleAddGroup}
        />

        <AddServiceModal
          isOpen={isAddServiceOpen}
          onClose={() => setIsAddServiceOpen(false)}
          onAdd={handleAddService}
          targetGroupId={targetGroupIdForService}
          groups={config.groups}
        />

        <AddServiceModal
          isOpen={isEditServiceOpen}
          onClose={() => { setIsEditServiceOpen(false); setEditingService(null); }}
          onSave={handleUpdateService}
          initialService={editingService}
          targetGroupId={editingServiceGroupId}
          groups={config.groups}
        />
      </div>
    </>
  );
}
