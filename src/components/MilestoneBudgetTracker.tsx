import React, { useMemo } from 'react';
import { DollarSign, TrendingUp, PieChart } from 'lucide-react';
import { Milestone } from '../types/Milestone';

interface MilestoneBudgetTrackerProps {
  milestones: Milestone[];
  hourlyRate?: number;
}

export default function MilestoneBudgetTracker({
  milestones = [],
  hourlyRate = 65,
}: MilestoneBudgetTrackerProps) {
  const budgetStats = useMemo(() => {
    const totalEstHours = milestones.reduce((acc, m) => acc + (m.progress ? Math.round(m.progress * 0.25) : 12), 0);

    const completedMilestones = milestones.filter((m) => m.status === 'completed' || m.workflowStatus === 'Completed');
    const totalActualHours = completedMilestones.reduce((acc, m) => acc + (m.progress ? Math.round(m.progress * 0.25) : 12), 0);

    const estCost = totalEstHours * hourlyRate;
    const actualCost = totalActualHours * hourlyRate;
    const burnPercentage = totalEstHours > 0 ? Math.round((totalActualHours / totalEstHours) * 100) : 0;

    return {
      totalEstHours,
      totalActualHours,
      estCost,
      actualCost,
      burnPercentage,
    };
  }, [milestones, hourlyRate]);

  return (
    <div className="glass-panel p-5 rounded-2xl shadow-xl space-y-4">
      <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
        <div className="flex items-center gap-2">
          <DollarSign className="w-5 h-5 text-emerald-500" />
          <div>
            <h3 className="text-sm font-extrabold text-zinc-100">
              Financial Budget & Hour Burn Rate Tracker
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 font-medium">
              Monitor planned vs actual hours and financial milestone costs.
            </p>
          </div>
        </div>
        <span className="text-[10px] font-mono font-bold text-zinc-600 dark:text-zinc-400">
          Billing Rate: ${hourlyRate}/hr
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Planned Budget */}
        <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/60 shadow-sm">
          <div className="flex items-center justify-between text-[10px] uppercase font-extrabold text-zinc-600 dark:text-zinc-400 mb-1">
            <span>Planned Cost</span>
            <DollarSign className="w-3.5 h-3.5 text-indigo-500" />
          </div>
          <div className="text-xl font-extrabold text-zinc-100">
            ${budgetStats.estCost.toLocaleString()}
          </div>
          <div className="text-[10px] text-zinc-600 dark:text-zinc-400 font-mono mt-1 font-semibold">
            {budgetStats.totalEstHours} total planned hours
          </div>
        </div>

        {/* Actual Spend */}
        <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/60 shadow-sm">
          <div className="flex items-center justify-between text-[10px] uppercase font-extrabold text-zinc-600 dark:text-zinc-400 mb-1">
            <span>Logged Spend</span>
            <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
          </div>
          <div className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
            ${budgetStats.actualCost.toLocaleString()}
          </div>
          <div className="text-[10px] text-zinc-600 dark:text-zinc-400 font-mono mt-1 font-semibold">
            {budgetStats.totalActualHours} completed milestone hours
          </div>
        </div>

        {/* Burn Rate Progress */}
        <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/60 shadow-sm">
          <div className="flex items-center justify-between text-[10px] uppercase font-extrabold text-zinc-600 dark:text-zinc-400 mb-1">
            <span>Hour Burn Rate</span>
            <PieChart className="w-3.5 h-3.5 text-cyan-500" />
          </div>
          <div className="text-xl font-extrabold text-indigo-600 dark:text-indigo-400">
            {budgetStats.burnPercentage}%
          </div>
          <div className="w-full h-1.5 bg-slate-200 dark:bg-zinc-800 rounded-full overflow-hidden mt-2">
            <div
              className="bg-indigo-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${budgetStats.burnPercentage}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
