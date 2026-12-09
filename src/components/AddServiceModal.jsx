import React, { useState, useEffect } from 'react';
import * as LucideIcons from 'lucide-react';
import { X, Plus, Link } from 'lucide-react';

const COMMON_ICONS = [
  'Globe', 'Network', 'Container', 'KeyRound', 'Lock',
  'AreaChart', 'Activity', 'ServerCog', 'Workflow', 'Database',
  'GitBranch', 'Boxes', 'Cpu', 'FileText', 'Compass',
  'Server', 'Terminal', 'Shield', 'Layers', 'FolderGit2'
];

export default function AddServiceModal({
  isOpen,
  onClose,
  onAdd,
  onSave,
  initialService = null,
  targetGroupId = '',
  groups = []
}) {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [icon, setIcon] = useState('Globe');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState(targetGroupId || (groups[0]?.id || ''));

  useEffect(() => {
    if (initialService) {
      setName(initialService.name || '');
      setUrl(initialService.url || '');
      setIcon(initialService.icon || 'Globe');
      setDescription(initialService.description || '');
      setTags(initialService.tags ? initialService.tags.join(', ') : '');
    } else {
      setName('');
      setUrl('');
      setIcon('Globe');
      setDescription('');
      setTags('');
    }
    if (targetGroupId) {
      setSelectedGroupId(targetGroupId);
    } else if (groups && groups.length > 0) {
      setSelectedGroupId(groups[0].id);
    }
  }, [initialService, isOpen, targetGroupId, groups]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !url.trim()) return;

    const parsedTags = tags
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);

    const serviceObj = {
      id: initialService ? initialService.id : `srv-custom-${Date.now()}`,
      name: name.trim(),
      url: url.trim(),
      icon,
      description: description.trim(),
      tags: parsedTags
    };

    const finalGroupId = selectedGroupId || targetGroupId;

    // Call callback (support both onAdd and onSave)
    if (initialService && onSave) {
      onSave(serviceObj, finalGroupId);
    } else if (onAdd) {
      onAdd({ service: serviceObj, groupId: finalGroupId });
    } else if (onSave) {
      onSave(serviceObj, finalGroupId);
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150 relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
          <Link className="w-5 h-5 text-sky-400" />
          <h3 className="text-lg font-bold text-slate-100">
            {initialService ? 'Edit Service Link' : 'Add New Service Link'}
          </h3>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {groups && groups.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Target Group
              </label>
              <select
                value={selectedGroupId}
                onChange={(e) => setSelectedGroupId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title} {g.is_shared !== false ? '(Shared)' : '(Private)'}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Service Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Reverse Proxy"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Service URL *
            </label>
            <input
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="http://localhost:8080"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Icon
            </label>
            <div className="grid grid-cols-5 gap-2 max-h-32 overflow-y-auto p-2 bg-slate-950 border border-slate-800 rounded-xl">
              {COMMON_ICONS.map((iconName) => {
                const IconComp = LucideIcons[iconName] || LucideIcons.Globe;
                return (
                  <button
                    key={iconName}
                    type="button"
                    onClick={() => setIcon(iconName)}
                    className={`p-2 rounded-lg flex flex-col items-center justify-center text-xs transition-colors ${
                      icon === iconName
                        ? 'bg-sky-500/20 text-sky-400 border border-sky-500/40'
                        : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                    }`}
                  >
                    <IconComp className="w-5 h-5" />
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief summary of service functionality..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Tags (comma separated)
            </label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="proxy, core, monitoring"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-semibold shadow-md hover:shadow-sky-500/20"
            >
              {initialService ? 'Update Link' : 'Add Link'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
