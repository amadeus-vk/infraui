import React, { useState } from 'react';
import ServiceCard from './ServiceCard';
import { Plus, Eye, EyeOff, Trash2, Edit2, Check, X, Users, Lock } from 'lucide-react';

export default function ServiceGroup({
  group,
  onDropService,
  onDeleteGroup,
  onToggleHide,
  onToggleShared,
  onRenameGroup,
  onDeleteService,
  onEditService,
  onOpenAddServiceModal,
  searchQuery,
  cardViewMode = 'normal',
  hideHiddenGroupsEntirely = false
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(group.title || 'New Group');
  const [description, setDescription] = useState(group.description || '');
  const [isDragOver, setIsDragOver] = useState(false);

  const servicesList = group.services || [];

  const handleSaveRename = () => {
    onRenameGroup(group.id, title, description);
    setIsEditing(false);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    try {
      const dataStr = e.dataTransfer.getData('text/plain');
      if (dataStr) {
        const { serviceId, sourceGroupId } = JSON.parse(dataStr);
        onDropService(serviceId, sourceGroupId, group.id);
      }
    } catch (err) {
      console.error('Failed to parse drag data:', err);
    }
  };

  // Filter services by search query
  const filteredServices = servicesList.filter((s) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      s.name.toLowerCase().includes(q) ||
      s.url.toLowerCase().includes(q) ||
      (s.description && s.description.toLowerCase().includes(q)) ||
      (s.tags && s.tags.some((t) => t.toLowerCase().includes(q)))
    );
  });

  const isShared = group.is_shared !== false;

  if (group.hidden && !searchQuery) {
    if (hideHiddenGroupsEntirely) {
      return null;
    }
    return (
      <div className="bg-slate-900/40 border border-slate-800/60 rounded-2xl p-4 flex items-center justify-between opacity-60">
        <div className="flex items-center gap-3">
          <EyeOff className="w-4 h-4 text-slate-500" />
          <span className="text-sm font-medium text-slate-400">{group.title} (Hidden)</span>
        </div>
        <button
          type="button"
          onClick={() => onToggleHide(group.id)}
          className="text-xs text-sky-400 hover:underline flex items-center gap-1"
        >
          <Eye className="w-3.5 h-3.5" /> Show Group
        </button>
      </div>
    );
  }

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`rounded-2xl p-5 border transition-all duration-200 ${
        isDragOver
          ? 'bg-sky-950/20 border-sky-500/50 shadow-lg shadow-sky-500/10 scale-[1.005]'
          : 'bg-slate-900/50 border-slate-800/80 hover:border-slate-700/60'
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-4 pb-3 border-b border-slate-800/80">
        {isEditing ? (
          <div className="flex-1 space-y-2">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              placeholder="Group Title"
            />
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1 text-xs text-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
              placeholder="Group Description"
            />
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleSaveRename}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-sky-600 text-white text-xs hover:bg-sky-500"
              >
                <Check className="w-3.5 h-3.5" /> Save
              </button>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-800 text-slate-300 text-xs hover:bg-slate-700"
              >
                <X className="w-3.5 h-3.5" /> Cancel
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold text-slate-100 text-base">{group.title}</h3>
              <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 text-xs font-mono">
                {servicesList.length}
              </span>

              {/* Shared vs Private Badge */}
              <button
                type="button"
                onClick={() => onToggleShared && onToggleShared(group.id)}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-medium transition-colors ${
                  isShared
                    ? 'bg-sky-950 text-sky-400 border border-sky-800/60 hover:bg-sky-900/60'
                    : 'bg-amber-950 text-amber-400 border border-amber-800/60 hover:bg-amber-900/60'
                }`}
                title="Click to toggle group sharing mode"
              >
                {isShared ? <Users className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                {isShared ? 'Shared' : 'Private'}
              </button>
            </div>
            {group.description && (
              <p className="text-xs text-slate-400 mt-0.5">{group.description}</p>
            )}
          </div>
        )}

        {!isEditing && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onOpenAddServiceModal(group.id)}
              className="p-1.5 text-slate-400 hover:text-sky-400 hover:bg-slate-800 rounded-lg transition-colors"
              title="Add Service to Group"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="p-1.5 text-slate-400 hover:text-sky-400 hover:bg-slate-800 rounded-lg transition-colors"
              title="Rename Group"
            >
              <Edit2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onToggleHide(group.id)}
              className="p-1.5 text-slate-400 hover:text-amber-400 hover:bg-slate-800 rounded-lg transition-colors"
              title="Hide Group"
            >
              <EyeOff className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onDeleteGroup(group.id)}
              className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors"
              title="Delete Group"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Grid or Horizontal Stack of Service Cards */}
      {filteredServices.length === 0 ? (
        <div className="border-2 border-dashed border-slate-800/80 rounded-xl p-8 text-center text-slate-500 text-xs">
          Drag services here or click + above to add links
        </div>
      ) : cardViewMode === 'minimal' ? (
        <div className="flex flex-wrap gap-2">
          {filteredServices.map((service) => (
            <ServiceCard
              key={service.id}
              service={service}
              groupId={group.id}
              onDeleteService={onDeleteService}
              onEditService={onEditService}
              viewMode={cardViewMode}
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredServices.map((service) => (
            <ServiceCard
              key={service.id}
              service={service}
              groupId={group.id}
              onDeleteService={onDeleteService}
              onEditService={onEditService}
              viewMode={cardViewMode}
            />
          ))}
        </div>
      )}
    </div>
  );
}
