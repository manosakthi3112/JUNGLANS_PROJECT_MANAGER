import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProjectStore } from '../store/projectStore';
import { useTimelineStore } from '../store/timelineStore';
import { Milestone } from '../types/Milestone';
import {
  Columns,
  Plus,
  MoreHorizontal,
  ArrowLeft,
  Loader2,
  GripVertical,
  AlertTriangle,
  X,
} from 'lucide-react';

const WORKFLOW_COLUMNS = [
  { key: 'Backlog', label: 'Backlog', color: 'border-zinc-500 bg-zinc-500/5' },
  { key: 'Planned', label: 'Planned', color: 'border-blue-500 bg-blue-500/5' },
  { key: 'In Progress', label: 'In Progress', color: 'border-amber-500 bg-amber-500/5' },
  { key: 'Testing', label: 'Testing', color: 'border-purple-500 bg-purple-500/5' },
  { key: 'Deployment Ready', label: 'Deployment Ready', color: 'border-cyan-500 bg-cyan-500/5' },
  { key: 'Completed', label: 'Completed', color: 'border-emerald-500 bg-emerald-500/5' },
];

export default function KanbanBoard() {
  const navigate = useNavigate();
  const { projects, fetchProjects } = useProjectStore();
  const { milestones, isLoading, error: storeError, fetchTimeline, updateMilestone } = useTimelineStore();
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [addError, setAddError] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newMilestoneName, setNewMilestoneName] = useState('');
  const [addingColumn, setAddingColumn] = useState<string>('');
  const dragOverCol = useRef<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchProjects(true);
  }, []);

  useEffect(() => {
    if (selectedProjectId) {
      fetchTimeline(selectedProjectId);
    }
  }, [selectedProjectId]);

  const grouped = WORKFLOW_COLUMNS.map((col) => ({
    ...col,
    items: milestones.filter((m) => (m.workflowStatus || 'Backlog') === col.key),
  }));

  const handleDragStart = (milestoneId: string) => {
    setDraggingId(milestoneId);
  };

  const handleDragOver = (e: React.DragEvent, colKey: string) => {
    e.preventDefault();
    dragOverCol.current = colKey;
  };

  const handleDrop = async (colKey: string) => {
    if (!draggingId || !selectedProjectId) return;
    try {
      await updateMilestone(selectedProjectId, draggingId, { workflowStatus: colKey } as any);
    } catch (e) {
      console.error('Failed to move milestone:', e);
    }
    setDraggingId(null);
    dragOverCol.current = null;
  };

  const handleDragEnd = () => {
    setDraggingId(null);
    dragOverCol.current = null;
  };

  return (
    <div className="p-6 lg:p-8 max-w-[1400px] h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Columns className="w-5 h-5 text-indigo-500" />
          <h1 className="text-2xl font-bold text-zinc-100">Kanban Board</h1>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="input-field text-sm py-1.5 min-w-[200px]"
          >
            <option value="">Select a project...</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          {selectedProjectId && (
            <button
              onClick={() => navigate(`/timeline?project=${selectedProjectId}`)}
              className="btn-ghost text-xs"
            >
              Timeline View
            </button>
          )}
        </div>
      </div>

      {/* Interactive Task Velocity Bar */}
      {selectedProjectId && milestones.length > 0 && (
        <div className="mb-6 p-4 glass-panel border border-white/[0.08] bg-zinc-950/60 rounded-xl animate-fade-in">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-300 mb-2">
            <span>Milestone Completion Velocity</span>
            <span className="font-mono text-emerald-400">
              {Math.round((milestones.filter((m) => m.workflowStatus === 'Completed' || m.progress === 100).length / milestones.length) * 100) || 0}% Completed
            </span>
          </div>
          <div className="w-full h-2.5 bg-zinc-900 rounded-full overflow-hidden flex p-0.5 border border-zinc-800">
            {WORKFLOW_COLUMNS.map((col) => {
              const count = milestones.filter((m) => (m.workflowStatus || 'Backlog') === col.key).length;
              const pct = (count / (milestones.length || 1)) * 100;
              const colorBg =
                col.key === 'Completed' ? 'bg-emerald-500' :
                col.key === 'In Progress' ? 'bg-amber-500' :
                col.key === 'Testing' ? 'bg-purple-500' :
                col.key === 'Deployment Ready' ? 'bg-cyan-500' :
                col.key === 'Planned' ? 'bg-blue-500' : 'bg-zinc-600';
              return (
                <div
                  key={col.key}
                  className={`h-full ${colorBg} transition-all duration-300 first:rounded-l-sm last:rounded-r-sm`}
                  style={{ width: `${pct}%` }}
                  title={`${col.label}: ${count} milestones (${Math.round(pct)}%)`}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* Error Banner */}
      {(storeError || addError) && (
        <div className="mb-4 px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center gap-2.5 animate-fade-in">
          <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0" />
          <span className="text-xs text-red-300 font-medium flex-1">{storeError || addError}</span>
          <button
            onClick={() => { setAddError(null); useTimelineStore.getState().clearError(); }}
            className="p-1 rounded hover:bg-white/[0.05] text-red-400 hover:text-red-300"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Add Milestone Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="glass-panel w-full max-w-sm p-6 rounded-2xl border border-white/[0.08] shadow-2xl animate-scale-in">
            <h3 className="text-sm font-bold text-zinc-100 mb-4">Add Milestone</h3>
            <input
              ref={inputRef}
              type="text"
              value={newMilestoneName}
              onChange={(e) => setNewMilestoneName(e.target.value)}
              placeholder="Milestone name"
              className="input-field w-full mb-4"
              onKeyDown={async (e) => {
                if (e.key === 'Enter' && newMilestoneName.trim() && selectedProjectId) {
                  setShowAddModal(false);
                  setAddError(null);
                  try {
                    const store = useTimelineStore.getState();
                    await store.createMilestone({
                      projectId: selectedProjectId,
                      name: newMilestoneName.trim(),
                      phase: 'execution',
                      startDate: new Date().toISOString().split('T')[0],
                      targetDate: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
                      workflowStatus: addingColumn,
                    });
                  } catch (e: any) {
                    setAddError(e.message || 'Failed to create milestone');
                  }
                }
              }}
              autoFocus
            />
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setShowAddModal(false)}
                className="btn-secondary text-xs"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  if (!newMilestoneName.trim() || !selectedProjectId) return;
                  setShowAddModal(false);
                  setAddError(null);
                  try {
                    const store = useTimelineStore.getState();
                    await store.createMilestone({
                      projectId: selectedProjectId,
                      name: newMilestoneName.trim(),
                      phase: 'execution',
                      startDate: new Date().toISOString().split('T')[0],
                      targetDate: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
                      workflowStatus: addingColumn,
                    });
                  } catch (e: any) {
                    setAddError(e.message || 'Failed to create milestone');
                  }
                }}
                className="btn-primary text-xs"
                disabled={!newMilestoneName.trim()}
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}

      {!selectedProjectId ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <Columns className="w-12 h-12 text-zinc-700 mx-auto mb-3" />
            <h2 className="text-lg font-semibold text-zinc-500 mb-1">Select a Project</h2>
            <p className="text-sm text-zinc-600">Choose a project above to view its milestone board</p>
          </div>
        </div>
      ) : isLoading ? (
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
        </div>
      ) : (
        <div className="flex-1 flex gap-4 overflow-x-auto pb-4">
          {grouped.map((col) => (
            <div
              key={col.key}
              onDragOver={(e) => handleDragOver(e, col.key)}
              onDrop={() => handleDrop(col.key)}
              className={`flex-shrink-0 w-72 rounded-xl border border-white/[0.06] ${col.color} flex flex-col transition-all ${
                dragOverCol.current === col.key ? 'ring-2 ring-indigo-500/30 scale-[1.01]' : ''
              }`}
            >
              {/* Column Header */}
              <div className="px-4 py-3 border-b border-white/[0.06] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-zinc-300 uppercase tracking-wider">{col.label}</span>
                  <span className="text-[10px] text-zinc-600 bg-zinc-800/50 px-1.5 py-0.5 rounded-full">{col.items.length}</span>
                </div>
                <button
                  onClick={() => {
                    setNewMilestoneName('');
                    setAddingColumn(col.key);
                    setShowAddModal(true);
                  }}
                  className="p-1 rounded hover:bg-white/[0.05] text-zinc-500 hover:text-zinc-300"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Cards */}
              <div className="flex-1 p-3 space-y-2 overflow-y-auto">
                {col.items.length === 0 && (
                  <div className="text-center py-8">
                    <p className="text-[10px] text-zinc-600">No milestones</p>
                  </div>
                )}
                {col.items.map((milestone) => (
                  <KanbanCard
                    key={milestone.id}
                    milestone={milestone}
                    onDragStart={handleDragStart}
                    onDragEnd={handleDragEnd}
                    onClick={() => navigate(`/timeline?project=${selectedProjectId}`)}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function KanbanCard({
  milestone,
  onDragStart,
  onDragEnd,
  onClick,
}: {
  milestone: Milestone;
  onDragStart: (id: string) => void;
  onDragEnd: () => void;
  onClick: () => void;
}) {
  const priorityColor =
    milestone.priority === 'critical' ? 'text-red-400 bg-red-500/10' :
    milestone.priority === 'high' ? 'text-amber-400 bg-amber-500/10' :
    milestone.priority === 'medium' ? 'text-yellow-400 bg-yellow-500/10' :
    'text-zinc-500 bg-zinc-500/10';

  return (
    <div
      draggable
      onDragStart={() => onDragStart(milestone.id)}
      onDragEnd={onDragEnd}
      onClick={onClick}
      className="glass-card p-3 cursor-grab active:cursor-grabbing hover:ring-1 hover:ring-indigo-500/20 transition-all group"
    >
      <div className="flex items-start justify-between mb-2">
        <h4 className="text-xs font-semibold text-zinc-200 leading-snug flex-1">{milestone.name}</h4>
        <GripVertical className="w-3 h-3 text-zinc-700 opacity-0 group-hover:opacity-100 transition flex-shrink-0 ml-1" />
      </div>

      <div className="flex items-center gap-2 mb-2">
        {milestone.priority && (
          <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded ${priorityColor}`}>
            {milestone.priority}
          </span>
        )}
        {milestone.responsibleMemberName && (
          <span className="text-[9px] text-zinc-500">{milestone.responsibleMemberName}</span>
        )}
      </div>

      {/* Progress bar */}
      <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden">
        <div
          className="h-full bg-indigo-500 rounded-full transition-all"
          style={{ width: `${milestone.progress ?? 0}%` }}
        />
      </div>
      <div className="flex items-center justify-between mt-1.5">
        <span className="text-[9px] text-zinc-600">{milestone.progress ?? 0}%</span>
        <span className="text-[9px] text-zinc-600">{milestone.targetDate}</span>
      </div>
    </div>
  );
}
