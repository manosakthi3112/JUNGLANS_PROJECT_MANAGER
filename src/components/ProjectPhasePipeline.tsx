import React from 'react';
import { Milestone } from '../types/Milestone';
import {
  Lightbulb,
  Search,
  FileCheck,
  Palette,
  Layers,
  Code,
  TestTube,
  Rocket,
  Wrench,
  CheckCircle2,
  ChevronRight,
  Sparkles,
} from 'lucide-react';

interface ProjectPhasePipelineProps {
  currentPhase?: string;
  milestones?: Milestone[];
  onSelectPhase?: (phase: string | null) => void;
  selectedPhase?: string | null;
}

const LIFECYCLE_PHASES = [
  { value: 'Idea', label: 'Idea', icon: Lightbulb },
  { value: 'Research', label: 'Research', icon: Search },
  { value: 'Requirement Analysis', label: 'Requirements', icon: FileCheck },
  { value: 'UI/UX Design', label: 'UI/UX Design', icon: Palette },
  { value: 'Architecture Design', label: 'Architecture', icon: Layers },
  { value: 'Development', label: 'Development', icon: Code },
  { value: 'Testing', label: 'Testing', icon: TestTube },
  { value: 'Deployment', label: 'Deployment', icon: Rocket },
  { value: 'Maintenance', label: 'Maintenance', icon: Wrench },
  { value: 'Completed', label: 'Completed', icon: CheckCircle2 },
];

export default function ProjectPhasePipeline({
  currentPhase = 'Development',
  milestones = [],
  onSelectPhase,
  selectedPhase,
}: ProjectPhasePipelineProps) {
  const currentIndex = LIFECYCLE_PHASES.findIndex(
    (p) => p.value.toLowerCase() === currentPhase?.toLowerCase()
  );
  const activeIdx = currentIndex >= 0 ? currentIndex : 5;

  const countsByPhase = useMemoMap(milestones);

  return (
    <div className="glass-panel p-5 rounded-2xl shadow-xl">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-500" />
          <h3 className="text-sm font-extrabold text-zinc-100">
            Project Lifecycle Pipeline
          </h3>
        </div>
        {selectedPhase && (
          <button
            onClick={() => onSelectPhase && onSelectPhase(null)}
            className="text-[11px] text-indigo-600 dark:text-indigo-400 font-bold hover:underline transition"
          >
            Clear Phase Filter ({selectedPhase})
          </button>
        )}
      </div>

      {/* Pipeline Stepper Horizontal Bar */}
      <div className="overflow-x-auto scrollbar-thin pb-2">
        <div className="flex items-center gap-2 min-w-[900px] p-1">
          {LIFECYCLE_PHASES.map((phase, idx) => {
            const Icon = phase.icon;
            const isPassed = idx < activeIdx;
            const isCurrent = idx === activeIdx;
            const isFilterSelected = selectedPhase === phase.value;
            const count = countsByPhase[phase.value] || 0;

            return (
              <React.Fragment key={phase.value}>
                <div
                  onClick={() => onSelectPhase && onSelectPhase(isFilterSelected ? null : phase.value)}
                  className={`flex items-center gap-2.5 p-2.5 rounded-xl border transition-all duration-200 cursor-pointer flex-shrink-0 ${
                    isFilterSelected
                      ? 'ring-2 ring-emerald-500 bg-emerald-500/15 border-emerald-500/40 shadow-md'
                      : isCurrent
                      ? 'bg-indigo-500/15 border-indigo-500/40 shadow-sm'
                      : isPassed
                      ? 'bg-emerald-500/10 border-emerald-500/20'
                      : 'bg-zinc-100/80 dark:bg-zinc-900/60 border-zinc-200 dark:border-zinc-800 hover:border-indigo-500/30'
                  }`}
                >
                  {/* Step badge icon */}
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-bold ${
                      isCurrent
                        ? 'bg-indigo-600 text-white shadow-md animate-pulse'
                        : isPassed
                        ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                        : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    {isPassed ? <CheckCircle2 className="w-4 h-4" /> : <Icon className="w-3.5 h-3.5" />}
                  </div>

                  {/* Title & Count */}
                  <div className="flex flex-col">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-xs font-bold whitespace-nowrap ${
                          isCurrent
                            ? 'text-indigo-600 dark:text-indigo-400 font-extrabold'
                            : 'text-zinc-100'
                        }`}
                      >
                        {phase.label}
                      </span>
                      {isCurrent && (
                        <span className="px-1.5 py-0.2 rounded-full text-[9px] font-black bg-indigo-600 text-white tracking-widest uppercase">
                          ACTIVE
                        </span>
                      )}
                    </div>

                    <span className="text-[10px] text-zinc-600 dark:text-zinc-400 font-bold font-mono">
                      {count} milestone{count !== 1 ? 's' : ''}
                    </span>
                  </div>
                </div>

                {/* Arrow Connector */}
                {idx < LIFECYCLE_PHASES.length - 1 && (
                  <ChevronRight
                    className={`w-4 h-4 flex-shrink-0 ${
                      idx < activeIdx ? 'text-emerald-500' : 'text-zinc-400 dark:text-zinc-700'
                    }`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function useMemoMap(milestones: Milestone[]) {
  const map: Record<string, number> = {};
  milestones.forEach((m) => {
    if (m.phase) {
      map[m.phase] = (map[m.phase] || 0) + 1;
    }
  });
  return map;
}
