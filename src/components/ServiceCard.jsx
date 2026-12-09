import React from 'react'
import * as Icons from 'lucide-react'
import AutoScrollText from './AutoScrollText'

export default function ServiceCard({
  service,
  groupId,
  onDragStart,
  onDragOver,
  onDrop,
  onDeleteService,
  onEditService,
  viewMode = 'normal' // 'normal' | 'compact' | 'minimal'
}) {
  const IconComponent = Icons[service.icon] || Icons.Globe
  const TrashIcon = Icons.Trash2
  const EditIcon = Icons.Pencil
  const GripIcon = Icons.GripVertical

  const handleDragStart = (e) => {
    e.dataTransfer.setData('text/plain', JSON.stringify({
      serviceId: service.id,
      sourceGroupId: groupId
    }));
    e.dataTransfer.effectAllowed = 'move';
    if (onDragStart) onDragStart(e, service.id, groupId);
  };

  const iconLink = (
    <a
      href={service.url}
      target="_blank"
      rel="noopener noreferrer"
      className="p-2.5 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-400 hover:bg-sky-500/20 hover:scale-105 transition-all inline-flex items-center justify-center cursor-pointer shrink-0 shadow-sm"
      title={`Open ${service.name} (${service.url})`}
      onClick={(e) => e.stopPropagation()}
    >
      <IconComponent className="w-5 h-5" />
    </a>
  );

  // Minimal view: width of title, stacked horizontally, no address
  if (viewMode === 'minimal') {
    return (
      <div
        draggable
        onDragStart={handleDragStart}
        onDragOver={onDragOver}
        onDrop={(e) => onDrop && onDrop(e, service.id, groupId)}
        className="group relative inline-flex items-center gap-2 bg-slate-900/80 hover:bg-slate-800/90 border border-slate-800 hover:border-sky-500/50 rounded-lg px-2.5 py-1.5 transition-all shadow-sm cursor-grab active:cursor-grabbing"
      >
        {iconLink}
        <a
          href={service.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-semibold text-slate-100 hover:text-sky-300 transition-colors truncate max-w-[140px]"
          onClick={(e) => e.stopPropagation()}
          title={service.name}
        >
          {service.name}
        </a>
        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity ml-1">
          {onEditService && (
            <button
              onClick={(e) => { e.stopPropagation(); onEditService(service, groupId); }}
              className="p-1 text-slate-400 hover:text-sky-400 rounded transition-colors"
              title="Edit Service"
            >
              <EditIcon className="w-3 h-3" />
            </button>
          )}
          {onDeleteService && (
            <button
              onClick={(e) => { e.stopPropagation(); onDeleteService(groupId, service.id); }}
              className="p-1 text-slate-400 hover:text-rose-400 rounded transition-colors"
              title="Delete Service"
            >
              <TrashIcon className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>
    );
  }

  // Compact view: height of logo
  if (viewMode === 'compact') {
    return (
      <div
        draggable
        onDragStart={handleDragStart}
        onDragOver={onDragOver}
        onDrop={(e) => onDrop && onDrop(e, service.id, groupId)}
        className="group service-card relative bg-slate-900/80 hover:bg-slate-800/90 border border-slate-800 hover:border-sky-500/50 rounded-xl p-3 transition-all shadow-md flex items-center gap-3 cursor-grab active:cursor-grabbing overflow-hidden"
      >
        {iconLink}
        {/* Text uses the full tile width, including the space reserved by the hidden controls */}
        <div className="min-w-0 flex-1 overflow-hidden">
          <h4 className="font-semibold text-slate-100 hover:text-sky-300 text-xs truncate">
            {service.name}
          </h4>
          <AutoScrollText
            className="text-[10px] text-slate-400 font-mono"
            title={service.url}
          >
            {service.url.replace(/^https?:\/\//, '')}
          </AutoScrollText>
        </div>

        {/* Controls float above the text on hover instead of taking layout space */}
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1 rounded-lg border border-slate-700/70 bg-slate-900/95 backdrop-blur-sm pl-1.5 pr-1 py-1 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none group-hover:pointer-events-auto">
          {onEditService && (
            <button
              onClick={(e) => { e.stopPropagation(); onEditService(service, groupId); }}
              className="p-1.5 text-slate-400 hover:text-sky-400 hover:bg-slate-800 rounded transition-colors"
              title="Edit Service"
            >
              <EditIcon className="w-3.5 h-3.5" />
            </button>
          )}
          {onDeleteService && (
            <button
              onClick={(e) => { e.stopPropagation(); onDeleteService(groupId, service.id); }}
              className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded transition-colors"
              title="Delete Service"
            >
              <TrashIcon className="w-3.5 h-3.5" />
            </button>
          )}
          <GripIcon className="w-4 h-4 text-slate-500 cursor-grab" title="Drag to reorder" />
        </div>
      </div>
    );
  }

  // Normal view mode
  return (
    <div
      draggable
      onDragStart={handleDragStart}
      onDragOver={onDragOver}
      onDrop={(e) => onDrop && onDrop(e, service.id, groupId)}
      className="group relative bg-slate-900/80 hover:bg-slate-800/90 border border-slate-800 hover:border-sky-500/50 rounded-xl p-4 transition-all duration-200 shadow-lg hover:shadow-sky-500/10 flex flex-col justify-between cursor-grab active:cursor-grabbing backdrop-blur-sm"
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-3 overflow-hidden">
          {iconLink}
          <div className="overflow-hidden">
            <h4 className="font-semibold text-slate-100 group-hover:text-sky-300 transition-colors truncate">
              {service.name}
            </h4>
            <AutoScrollText
              className="text-xs text-slate-400 font-mono max-w-[180px]"
              title={service.url}
            >
              {service.url.replace(/^https?:\/\//, '')}
            </AutoScrollText>
          </div>
        </div>

        <div className="flex items-center gap-1 opacity-60 group-hover:opacity-100 transition-opacity shrink-0">
          {onEditService && (
            <button
              onClick={(e) => { e.stopPropagation(); onEditService(service, groupId); }}
              className="p-1.5 text-slate-400 hover:text-sky-400 hover:bg-slate-800 rounded transition-colors"
              title="Edit Service"
            >
              <EditIcon className="w-3.5 h-3.5" />
            </button>
          )}

          {onDeleteService && (
            <button
              onClick={(e) => { e.stopPropagation(); onDeleteService(groupId, service.id); }}
              className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded transition-colors"
              title="Delete Service"
            >
              <TrashIcon className="w-3.5 h-3.5" />
            </button>
          )}

          <GripIcon className="w-4 h-4 text-slate-500 cursor-grab" title="Drag to reorder or move group" />
        </div>
      </div>

      {service.description && (
        <p className="text-xs text-slate-400 line-clamp-2 mb-4 leading-relaxed">
          {service.description}
        </p>
      )}

      {service.tags && service.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          {service.tags.map((tag, idx) => (
            <span
              key={idx}
              className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700/60 text-slate-300 font-medium"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
