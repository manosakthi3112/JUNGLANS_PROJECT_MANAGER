import { Milestone } from '../types/Milestone';

export interface CPMResult {
  milestoneId: string;
  earlyStart: number;
  earlyFinish: number;
  lateStart: number;
  lateFinish: number;
  totalFloat: number; // Float = LS - ES = LF - EF
  isCritical: boolean;
}

/**
 * Calculates the Critical Path Method (CPM) for a set of milestones and dependencies.
 * Milestones with Total Float === 0 dictate the longest path to project completion.
 */
export function calculateCriticalPath(milestones: Milestone[]): Map<string, CPMResult> {
  const result = new Map<string, CPMResult>();

  if (!milestones || milestones.length === 0) return result;

  // Build lookup maps
  const idMap = new Map<string, Milestone>();
  const durationMap = new Map<string, number>();

  milestones.forEach((m) => {
    idMap.set(m.id, m);

    // Calculate duration in days
    const start = new Date(m.startDate || Date.now()).getTime();
    const target = new Date(m.targetDate || Date.now() + 86400000).getTime();
    const durationDays = Math.max(1, Math.ceil((target - start) / (1000 * 60 * 60 * 24)));
    durationMap.set(m.id, durationDays);

    result.set(m.id, {
      milestoneId: m.id,
      earlyStart: 0,
      earlyFinish: durationDays,
      lateStart: 0,
      lateFinish: durationDays,
      totalFloat: 0,
      isCritical: false,
    });
  });

  // 1. Forward Pass: Calculate Early Start (ES) and Early Finish (EF)
  let maxProjectFinish = 0;

  milestones.forEach((m) => {
    const item = result.get(m.id)!;
    const deps = m.dependencies || [];

    let maxPredecessorEF = 0;
    deps.forEach((depId) => {
      const pred = result.get(depId);
      if (pred && pred.earlyFinish > maxPredecessorEF) {
        maxPredecessorEF = pred.earlyFinish;
      }
    });

    const duration = durationMap.get(m.id) || 1;
    item.earlyStart = maxPredecessorEF;
    item.earlyFinish = maxPredecessorEF + duration;

    if (item.earlyFinish > maxProjectFinish) {
      maxProjectFinish = item.earlyFinish;
    }
  });

  // 2. Backward Pass: Calculate Late Start (LS) and Late Finish (LF)
  // Initialize LF of all items without successors to maxProjectFinish
  milestones.forEach((m) => {
    const item = result.get(m.id)!;
    item.lateFinish = maxProjectFinish;
    item.lateStart = item.lateFinish - (durationMap.get(m.id) || 1);
  });

  // Reverse iterate to pull LS back to predecessors
  const successorsMap = new Map<string, string[]>();
  milestones.forEach((m) => {
    (m.dependencies || []).forEach((depId) => {
      const succs = successorsMap.get(depId) || [];
      succs.push(m.id);
      successorsMap.set(depId, succs);
    });
  });

  for (let i = milestones.length - 1; i >= 0; i--) {
    const m = milestones[i];
    const item = result.get(m.id)!;
    const successors = successorsMap.get(m.id) || [];

    if (successors.length > 0) {
      let minSuccessorLS = Infinity;
      successors.forEach((succId) => {
        const succ = result.get(succId);
        if (succ && succ.lateStart < minSuccessorLS) {
          minSuccessorLS = succ.lateStart;
        }
      });
      if (minSuccessorLS !== Infinity) {
        item.lateFinish = minSuccessorLS;
        item.lateStart = item.lateFinish - (durationMap.get(m.id) || 1);
      }
    }

    // 3. Float & Critical Path Flag
    item.totalFloat = Math.max(0, item.lateStart - item.earlyStart);
    item.isCritical = item.totalFloat === 0;
  }

  return result;
}
