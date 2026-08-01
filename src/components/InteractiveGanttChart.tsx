import React, { useState, useMemo } from 'react';
import { Milestone } from '../types/Milestone';
import { Project } from '../types/Project';
import { Calendar, Clock, User, AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, ZoomIn } from 'lucide-react';

interface InteractiveGanttChartProps {
  milestones: Milestone[];
  project?: Project | null;
  onSelectMilestone?: (milestone: Milestone) => void;
  onUpdateMilestoneStatus?: (id: string, status: string) => void;
}

export default function InteractiveGanttChart({
  milestones = [],
  project,
  onSelectMilestone,
  onUpdateMilestoneStatus,
}: InteractiveGanttChartProps) {
  const [zoomMode, setZoomMode] = useState<'days' | 'weeks' | 'months'>('weeks');
  const [hoveredMilestone, setHoveredMilestone] = useState<Milestone | null>(null);

  // Generate Date Timeline Scale
  const timelineDates = useMemo(() => {
    let minDate = new Date();
    let maxDate = new Date(Date.now() + 60 * 86400000);

    if (milestones.length > 0) {
      const starts = milestones.map((m) => new Date(m.startDate || Date.now()).getTime());
      const targets = milestones.map((m) => new Date(m.targetDate || Date.now()).getTime());
      minDate = new Date(Math.min(...starts));
      maxDate = new Date(Math.max(...targets));
    } else if (project?.startDate) {
      minDate = new Date(project.startDate);
      maxDate = new Date(project.expectedEndDate || Date.now() + 60 * 86400000);
    }

    // Buffer 5 days before & after
    minDate.setDate(minDate.getDate() - 5);
    maxDate.setDate(maxDate.getDate() + 10);

    const dates: Date[] = [];
    const cur = new Date(minDate);

    const stepDays = zoomMode === 'days' ? 1 : zoomMode === 'weeks' ? 7 : 14;

    while (cur <= maxDate && dates.length < 40) {
      dates.push(new Date(cur));
      cur.setDate(cur.getDate() + stepDays);
    }

    return { minDate, maxDate, dates, totalSpanDays: (maxDate.getTime() - minDate.getTime()) / 86400000 || 1 };
  }, [milestones, project, zoomMode]);

  return (
    <div className="glass-panel p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-950/80 shadow-xl flex flex-col">
      {/* Chart Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 pb-3 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-indigo-500" />
            <span>Interactive Gantt Chart</span>
            <span className="text-xs font-mono text-zinc-500 font-normal">
              ({milestones.length} milestones)
            </span>
          </h3>
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider flex items-center gap-1">
            <ZoomIn className="w-3 h-3 text-emerald-500" />
            Zoom Scale:
          </span>
          <div className="flex items-center rounded-lg bg-zinc-100 dark:bg-zinc-900 p-0.5 border border-zinc-200 dark:border-zinc-800 text-xs">
            {(['days', 'weeks', 'months'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setZoomMode(mode)}
                className={`px-2.5 py-1 rounded-md capitalize font-medium transition ${
                  zoomMode === mode
                    ? 'bg-emerald-500 text-white font-semibold shadow-sm'
                    : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Gantt Split Container */}
      {milestones.length === 0 ? (
        <div className="py-16 text-center text-xs text-zinc-500 italic">
          No milestones scheduled for this project yet. Click "Add Milestone" to create your first milestone bar.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white/40 dark:bg-zinc-900/40">
          {/* Left Panel: Milestone List (4 cols) */}
          <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-zinc-200 dark:border-zinc-800 flex flex-col">
            <div className="px-4 py-2.5 bg-zinc-100/80 dark:bg-zinc-900/80 border-b border-zinc-200 dark:border-zinc-800 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Milestone Name & Progress
            </div>

            <div className="divide-y divide-zinc-200 dark:divide-zinc-800/60 flex-1">
              {milestones.map((m) => (
                <div
                  key={m.id}
                  onMouseEnter={() => setHoveredMilestone(m)}
                  onMouseLeave={() => setHoveredMilestone(null)}
                  onClick={() => onSelectMilestone && onSelectMilestone(m)}
                  className={`p-3 transition-colors cursor-pointer flex items-center justify-between ${
                    hoveredMilestone?.id === m.id
                      ? 'bg-emerald-500/10 dark:bg-emerald-500/15'
                      : 'hover:bg-zinc-100 dark:hover:bg-zinc-800/50'
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                        {m.name}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-[10px] text-zinc-500 font-mono">
                      <span>{m.responsibleMemberName || 'Unassigned'}</span>
                      <span>·</span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                        {m.progress || 0}%
                      </span>
                    </div>
                  </div>

                  {/* Priority / Status pill */}
                  <span
                    className={`px-2 py-0.5 rounded text-[9px] font-semibold border uppercase tracking-wider flex-shrink-0 ${
                      m.status === 'completed' || m.workflowStatus === 'Completed'
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                        : m.priority === 'critical'
                        ? 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30'
                        : 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30'
                    }`}
                  >
                    {m.workflowStatus || m.status || 'Pending'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Panel: Canvas Timeline Grid (8 cols) */}
          <div className="lg:col-span-8 overflow-x-auto scrollbar-thin flex flex-col">
            {/* Timeline Header Scale */}
            <div className="min-w-[500px] flex border-b border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900/80">
              {timelineDates.dates.map((d, i) => (
                <div
                  key={i}
                  className="flex-1 py-2 px-1 text-center text-[10px] font-mono text-zinc-500 border-r border-zinc-200/60 dark:border-zinc-800/60 flex-shrink-0 min-w-[60px]"
                >
                  {d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </div>
              ))}
            </div>

            {/* Timeline Bars Grid */}
            <div className="min-w-[500px] divide-y divide-zinc-200 dark:divide-zinc-800/60 flex-1 relative">
              {milestones.map((m) => {
                const mStart = new Date(m.startDate || Date.now()).getTime();
                const mTarget = new Date(m.targetDate || Date.now() + 7 * 86400000).getTime();
                const minT = timelineDates.minDate.getTime();
                const maxT = timelineDates.maxDate.getTime();
                const totalSpan = maxT - minT || 1;

                const leftPct = Math.max(0, Math.min(95, ((mStart - minT) / totalSpan) * 100));
                const widthPct = Math.max(4, Math.min(100 - leftPct, ((mTarget - mStart) / totalSpan) * 100));

                const isHovered = hoveredMilestone?.id === m.id;

                const barBg =
                  m.status === 'completed' || m.workflowStatus === 'Completed'
                    ? 'bg-emerald-500 border-emerald-600'
                    : m.priority === 'critical'
                    ? 'bg-red-500 border-red-600'
                    : m.workflowStatus === 'In Progress'
                    ? 'bg-amber-500 border-amber-600'
                    : 'bg-indigo-500 border-indigo-600';

                return (
                  <div
                    key={m.id}
                    onMouseEnter={() => setHoveredMilestone(m)}
                    onMouseLeave={() => setHoveredMilestone(null)}
                    onClick={() => onSelectMilestone && onSelectMilestone(m)}
                    className={`h-[45px] p-2 relative flex items-center transition-colors cursor-pointer ${
                      isHovered ? 'bg-emerald-500/10 dark:bg-emerald-500/15' : ''
                    }`}
                  >
                    {/* Gantt Bar */}
                    <div
                      className={`h-6 rounded-lg border shadow-sm transition-all duration-300 relative flex items-center px-2 overflow-hidden ${barBg} ${
                        isHovered ? 'ring-2 ring-emerald-400 scale-[1.01] z-10' : ''
                      }`}
                      style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                    >
                      {/* Inner progress overlay */}
                      <div
                        className="absolute left-0 top-0 bottom-0 bg-white/20 transition-all duration-500"
                        style={{ width: `${m.progress || 0}%` }}
                      />
                      <span className="text-[10px] font-bold text-white relative z-10 truncate font-mono">
                        {m.name} ({m.progress || 0}%)
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
