import React, { useMemo } from 'react';
import { Users, ShieldAlert } from 'lucide-react';
import { Milestone } from '../types/Milestone';
import { TeamMember } from '../types/Team';

interface TeamWorkloadMatrixProps {
  members: TeamMember[];
  milestones: Milestone[];
}

export default function TeamWorkloadMatrix({ members = [], milestones = [] }: TeamWorkloadMatrixProps) {
  const workloadStats = useMemo(() => {
    return members.map((member) => {
      const assigned = milestones.filter(
        (m) => m.responsibleMemberId === member.id || m.responsibleMemberName === member.name
      );

      const totalHours = assigned.reduce((acc, m) => acc + (m.progress ? Math.round(m.progress * 0.2) : 10), 0);
      const weeklyCapacity = 40;
      const loadPercentage = Math.round((totalHours / weeklyCapacity) * 100);
      const isOverAllocated = totalHours > weeklyCapacity;

      return {
        member,
        assignedCount: assigned.length,
        totalHours,
        weeklyCapacity,
        loadPercentage,
        isOverAllocated,
      };
    });
  }, [members, milestones]);

  return (
    <div className="glass-panel p-5 rounded-2xl shadow-xl space-y-4">
      <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-indigo-500" />
          <div>
            <h3 className="text-sm font-extrabold text-zinc-100">
              Team Workload & Capacity Matrix
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 font-medium">
              Track allocated milestone hours and identify capacity bottlenecks.
            </p>
          </div>
        </div>
        <span className="text-[10px] font-mono font-bold text-zinc-600 dark:text-zinc-400">
          {members.length} team member{members.length !== 1 ? 's' : ''}
        </span>
      </div>

      {workloadStats.length === 0 ? (
        <div className="py-12 text-center text-xs text-zinc-500 italic">
          No team members registered yet. Add team members to track milestone workload allocation.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {workloadStats.map(({ member, assignedCount, totalHours, weeklyCapacity, loadPercentage, isOverAllocated }) => (
            <div
              key={member.id}
              className={`p-4 rounded-xl border transition-all duration-200 ${
                isOverAllocated
                  ? 'bg-red-500/10 border-red-500/30'
                  : 'bg-white/80 dark:bg-zinc-900/60 border-zinc-200 dark:border-zinc-800 shadow-sm hover:border-indigo-500/30'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white font-bold text-xs flex items-center justify-center shadow-sm">
                    {member.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-zinc-100">{member.name}</h4>
                    <p className="text-[10px] text-zinc-600 dark:text-zinc-400 font-medium">{member.role}</p>
                  </div>
                </div>

                {isOverAllocated ? (
                  <span className="px-2 py-0.5 rounded text-[9px] font-extrabold bg-red-500 text-white flex items-center gap-1 uppercase tracking-wider">
                    <ShieldAlert className="w-3 h-3" />
                    OVERLOAD
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                    BALANCED
                  </span>
                )}
              </div>

              {/* Progress Bar */}
              <div className="space-y-1 mt-3">
                <div className="flex justify-between text-[10px] font-mono">
                  <span className="text-zinc-600 dark:text-zinc-400 font-medium">{assignedCount} assigned milestone{assignedCount !== 1 ? 's' : ''}</span>
                  <span
                    className={`font-extrabold ${
                      isOverAllocated ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {totalHours}h / {weeklyCapacity}h ({loadPercentage}%)
                  </span>
                </div>

                <div className="w-full h-2 bg-slate-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isOverAllocated ? 'bg-red-500' : loadPercentage > 75 ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(100, loadPercentage)}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
