import { describe, it, expect } from 'vitest';
import { calculateCriticalPath } from './CriticalPathCalculator';
import { Milestone } from '../types/Milestone';

describe('CriticalPathCalculator', () => {
  it('should return empty map for empty milestones', () => {
    const res = calculateCriticalPath([]);
    expect(res.size).toBe(0);
  });

  it('should identify critical path for sequential milestones', () => {
    const milestones: Milestone[] = [
      {
        id: 'm1',
        projectId: 'p1',
        name: 'Requirement Gathering',
        description: 'Scope definition',
        startDate: '2026-08-01',
        targetDate: '2026-08-05',
        completionDate: '2026-08-05',
        status: 'completed',
        progress: 100,
        phase: 'Requirement Analysis',
        responsibleMemberId: 'mem-1',
        responsibleMemberName: 'Jane Smith',
        responsibleMemberRole: 'Senior Developer',
        workflowStatus: 'Completed',
        dependencies: [],
        notes: null,
        priority: 'high',
        createdAt: '2026-08-01T00:00:00Z',
        updatedAt: '2026-08-01T00:00:00Z',
      },
      {
        id: 'm2',
        projectId: 'p1',
        name: 'Architecture Design',
        description: 'System design',
        startDate: '2026-08-05',
        targetDate: '2026-08-10',
        completionDate: null,
        status: 'pending',
        progress: 50,
        phase: 'Architecture Design',
        responsibleMemberId: 'mem-1',
        responsibleMemberName: 'Jane Smith',
        responsibleMemberRole: 'Senior Developer',
        workflowStatus: 'In Progress',
        dependencies: ['m1'],
        notes: null,
        priority: 'high',
        createdAt: '2026-08-01T00:00:00Z',
        updatedAt: '2026-08-01T00:00:00Z',
      },
    ];

    const cpm = calculateCriticalPath(milestones);
    expect(cpm.get('m1')?.isCritical).toBe(true);
    expect(cpm.get('m2')?.isCritical).toBe(true);
  });
});
