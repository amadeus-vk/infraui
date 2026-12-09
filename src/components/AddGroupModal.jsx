import React, { useState } from 'react';
import { X, FolderPlus, Users, Lock } from 'lucide-react';

export default function AddGroupModal({ isOpen, onClose, onAdd }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isShared, setIsShared] = useState(true);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title) return;

    onAdd({
      id: `group-custom-${Date.now()}`,
      title,
      description,
      hidden: false,
      is_shared: isShared,
      services: []
    });

    setTitle('');
    setDescription('');
    setIsShared(true);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 shadow-2xl relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="text-lg font-semibold text-slate-100 mb-4 flex items-center gap-2">
          <FolderPlus className="w-5 h-5 text-sky-400" /> Create New Group
        </h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Group Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Analytics & Data Pipelines"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Description</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief summary of group purpose"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {/* Shared with all users checkbox */}
          <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              {isShared ? (
                <Users className="w-4 h-4 text-sky-400" />
              ) : (
                <Lock className="w-4 h-4 text-amber-400" />
              )}
              <div>
                <p className="text-xs font-medium text-slate-200">
                  {isShared ? 'Shared Group (All Users)' : 'Private Group (Only You)'}
                </p>
                <p className="text-[10px] text-slate-400">
                  {isShared ? 'Group and service links are shared with all platform users.' : 'Group is private to your account.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsShared(!isShared)}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                isShared
                  ? 'bg-sky-600/20 text-sky-400 border border-sky-500/40'
                  : 'bg-amber-950 text-amber-400 border border-amber-800/60'
              }`}
            >
              {isShared ? 'Shared' : 'Private'}
            </button>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-medium hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium"
            >
              Create Group
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
