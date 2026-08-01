import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useProjectStore } from '../store/projectStore';
import { useTimelineStore } from '../store/timelineStore';
import { useTeamStore } from '../store/teamStore';
import { Milestone, TimelineAnalytics } from '../types/Milestone';
import { Project } from '../types/Project';
import ProjectPhasePipeline from '../components/ProjectPhasePipeline';
import InteractiveGanttChart from '../components/InteractiveGanttChart';
import TeamWorkloadMatrix from '../components/TeamWorkloadMatrix';
import MilestoneBudgetTracker from '../components/MilestoneBudgetTracker';
import AIWBSGeneratorModal from '../components/AIWBSGeneratorModal';
import { Wand2 } from 'lucide-react';
import {
  Calendar,
  Clock,
  AlertTriangle,
  PlusCircle,
  Edit2,
  Trash2,
  ChevronRight,
  Filter,
  CheckCircle,
  AlertCircle,
  HelpCircle,
  Maximize2,
  Minimize2,
  TrendingUp,
  Settings,
  Users,
  GitBranch,
  X,
  FileText
} from 'lucide-react';

const PHASES = [
  { value: 'Idea', label: 'Idea' },
  { value: 'Research', label: 'Research' },
  { value: 'Requirement Analysis', label: 'Requirement Analysis' },
  { value: 'UI/UX Design', label: 'UI/UX Design' },
  { value: 'Architecture Design', label: 'Architecture Design' },
  { value: 'Development', label: 'Development' },
  { value: 'Testing', label: 'Testing' },
  { value: 'Deployment', label: 'Deployment' },
  { value: 'Maintenance', label: 'Maintenance' },
  { value: 'Completed', label: 'Completed' }
];

const WORKFLOW_STATUSES = [
  'Backlog',
  'Planned',
  'In Progress',
  'Testing',
  'Deployment Ready',
  'Completed'
];

const HEALTH_INDICATORS = [
  { value: 'on-track', label: 'On Track', color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
  { value: 'at-risk', label: 'At Risk', color: 'bg-amber-500/10 text-amber-400 border-amber-500/20' },
  { value: 'critical', label: 'Critical', color: 'bg-red-500/10 text-red-400 border-red-500/20' }
];

export default function Timeline() {
  const { projects, fetchProjects, selectedProject, fetchProject } = useProjectStore();
  const {
    milestones,
    analytics,
    isLoading,
    error,
    zoomLevel,
    filterPhase,
    filterStatus,
    filterMember,
    setZoomLevel,
    setFilterPhase,
    setFilterStatus,
    setFilterMember,
    fetchTimeline,
    createMilestone,
    updateMilestone,
    deleteMilestone,
    updateProjectPlanning,
    clearError
  } = useTimelineStore();

  const { members, fetchMembers } = useTeamStore();

  // Active view tab: 'gantt', 'workload', 'budget', 'list', or 'board'
  const [activeTab, setActiveTab] = useState<'gantt' | 'workload' | 'budget' | 'list' | 'board'>('gantt');

  // Modals state
  const [isPlanningModalOpen, setIsPlanningModalOpen] = useState(false);
  const [isMilestoneModalOpen, setIsMilestoneModalOpen] = useState(false);
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState<Milestone | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [operationError, setOperationError] = useState<string | null>(null);

  // Planning form state
  const [planStartDate, setPlanStartDate] = useState('');
  const [planExpectedEndDate, setPlanExpectedEndDate] = useState('');
  const [planActualEndDate, setPlanActualEndDate] = useState('');
  const [planPhase, setPlanPhase] = useState('planning');
  const [planHealth, setPlanHealth] = useState<'on-track' | 'at-risk' | 'critical'>('on-track');
  const [planEstimatedHours, setPlanEstimatedHours] = useState('');
  const [planPriority, setPlanPriority] = useState<'low' | 'medium' | 'high' | 'critical' | ''>('');

  // Milestone form state
  const [milestoneName, setMilestoneName] = useState('');
  const [milestoneDesc, setMilestoneDesc] = useState('');
  const [milestoneStart, setMilestoneStart] = useState('');
  const [milestoneTarget, setMilestoneTarget] = useState('');
  const [milestoneCompleteDate, setMilestoneCompleteDate] = useState('');
  const [milestoneStatus, setMilestoneStatus] = useState<'pending' | 'completed' | 'delayed'>('pending');
  const [milestoneProgress, setMilestoneProgress] = useState(0);
  const [milestonePhase, setMilestonePhase] = useState('planning');
  const [milestoneMember, setMilestoneMember] = useState('');
  const [milestoneDeps, setMilestoneDeps] = useState<string[]>([]);
  const [milestoneNotes, setMilestoneNotes] = useState('');
  const [milestoneWorkflow, setMilestoneWorkflow] = useState('Backlog');
  const [milestonePriority, setMilestonePriority] = useState<'low' | 'medium' | 'high' | 'critical' | ''>('');

  // Search filter
  const [searchQuery, setSearchQuery] = useState('');

  // Gantt chart scroll sync ref
  const ganttGridRef = useRef<HTMLDivElement>(null);
  const ganttHeadersRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchProjects();
    fetchMembers();
  }, []);

  // Set default selected project if none is active
  useEffect(() => {
    if (projects.length > 0 && !selectedProject) {
      // Pick first active project
      const firstActive = projects.find((p) => p.status === 'active') || projects[0];
      useProjectStore.getState().setSelectedProject(firstActive);
    }
  }, [projects, selectedProject]);

  // Fetch timeline details when selected project changes
  useEffect(() => {
    if (selectedProject) {
      fetchTimeline(selectedProject.id);
      
      // Initialize planning form values
      setPlanStartDate(selectedProject.startDate || '');
      setPlanExpectedEndDate(selectedProject.expectedEndDate || '');
      setPlanActualEndDate(selectedProject.actualEndDate || '');
      setPlanPhase(selectedProject.currentPhase || 'Idea');
      setPlanHealth(selectedProject.healthIndicator || 'on-track');
      setPlanEstimatedHours(selectedProject.estimatedHours?.toString() || '');
      setPlanPriority(selectedProject.priority || '');
    }
  }, [selectedProject]);

  const handleProjectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const proj = projects.find((p) => p.id === e.target.value);
    if (proj) {
      useProjectStore.getState().setSelectedProject(proj);
    }
  };

  const handleSavePlanning = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject) return;

    setOperationError(null);
    try {
      await updateProjectPlanning(selectedProject.id, {
        startDate: planStartDate || null,
        expectedEndDate: planExpectedEndDate || null,
        actualEndDate: planActualEndDate || null,
        currentPhase: planPhase,
        healthIndicator: planHealth,
        estimatedHours: planEstimatedHours ? parseInt(planEstimatedHours, 10) : null,
        priority: planPriority || null,
      });
      setIsPlanningModalOpen(false);
    } catch (err: any) {
      setOperationError(err.message || 'Failed to save project planning');
    }
  };

  const handleOpenAddMilestone = () => {
    setEditingMilestone(null);
    setMilestoneName('');
    setMilestoneDesc('');
    
    // Default dates based on project or today
    const projectStart = selectedProject?.startDate || new Date().toISOString().split('T')[0];
    setMilestoneStart(projectStart);
    setMilestoneTarget(new Date(new Date(projectStart).getTime() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
    setMilestoneCompleteDate('');
    setMilestoneStatus('pending');
    setMilestoneProgress(0);
    setMilestonePhase(selectedProject?.currentPhase || 'Idea');
    setMilestoneMember('');
    setMilestoneDeps([]);
    setMilestoneNotes('');
    setMilestoneWorkflow('Backlog');
    setMilestonePriority('');
    setIsMilestoneModalOpen(true);
  };

  const handleBulkCreateAIMilestones = async (
    generatedItems: Array<{
      name: string;
      description: string;
      phase: string;
      durationDays: number;
      dependencies: string[];
    }>
  ) => {
    if (!selectedProject) return;

    let baseDate = selectedProject.startDate ? new Date(selectedProject.startDate) : new Date();

    for (const item of generatedItems) {
      const startStr = baseDate.toISOString().split('T')[0];
      const endDate = new Date(baseDate);
      endDate.setDate(endDate.getDate() + item.durationDays);
      const targetStr = endDate.toISOString().split('T')[0];

      try {
        await createMilestone({
          projectId: selectedProject.id,
          name: item.name,
          description: item.description,
          startDate: startStr,
          targetDate: targetStr,
          completionDate: null,
          status: 'pending',
          progress: 0,
          phase: item.phase,
          responsibleMemberId: null,
          dependencies: [],
          notes: 'Auto-generated by AI WBS',
          workflowStatus: 'Planned',
          priority: 'medium',
        });
      } catch (e) {
        console.error('Failed to create AI milestone:', e);
      }

      baseDate = endDate;
    }
  };

  const handleOpenEditMilestone = (m: Milestone) => {
    setEditingMilestone(m);
    setMilestoneName(m.name);
    setMilestoneDesc(m.description || '');
    setMilestoneStart(m.startDate);
    setMilestoneTarget(m.targetDate);
    setMilestoneCompleteDate(m.completionDate || '');
    setMilestoneStatus(m.status);
    setMilestoneProgress(m.progress ?? 0);
    setMilestonePhase(m.phase);
    setMilestoneMember(m.responsibleMemberId || '');
    setMilestoneDeps(m.dependencies);
    setMilestoneNotes(m.notes || '');
    setMilestoneWorkflow(m.workflowStatus || 'Backlog');
    setMilestonePriority(m.priority || '');
    setIsMilestoneModalOpen(true);
  };

  const handleSaveMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject) return;

    const payload = {
      projectId: selectedProject.id,
      name: milestoneName.trim(),
      description: milestoneDesc.trim() || null,
      startDate: milestoneStart,
      targetDate: milestoneTarget,
      completionDate: milestoneCompleteDate || null,
      status: milestoneStatus,
      progress: Number(milestoneProgress),
      phase: milestonePhase,
      responsibleMemberId: milestoneMember || null,
      dependencies: milestoneDeps,
      notes: milestoneNotes || null,
      workflowStatus: milestoneWorkflow,
      priority: (milestonePriority as "low" | "medium" | "high" | "critical") || null
    };

    setOperationError(null);
    try {
      if (editingMilestone) {
        await updateMilestone(selectedProject.id, editingMilestone.id, payload);
      } else {
        await createMilestone(payload);
      }
      setIsMilestoneModalOpen(false);
    } catch (err: any) {
      setOperationError(err.message || 'Failed to save milestone');
    }
  };

  const handleDeleteMilestone = async (mId: string) => {
    if (!selectedProject) return;
    setDeleteConfirmId(mId);
  };

  const confirmDeleteMilestone = async () => {
    if (!selectedProject || !deleteConfirmId) return;
    setDeleteConfirmId(null);
    setOperationError(null);
    try {
      await deleteMilestone(selectedProject.id, deleteConfirmId);
    } catch (err: any) {
      setOperationError(err.message || 'Failed to delete milestone');
    }
  };

  // Filter milestones based on user choices
  const filteredMilestones = useMemo(() => {
    return milestones.filter((m) => {
      const matchSearch = m.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (m.description && m.description.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchPhase = filterPhase === 'all' || m.phase === filterPhase;
      const matchStatus = filterStatus === 'all' || m.status === filterStatus;
      const matchMember = filterMember === 'all' || m.responsibleMemberId === filterMember;
      return matchSearch && matchPhase && matchStatus && matchMember;
    });
  }, [milestones, searchQuery, filterPhase, filterStatus, filterMember]);

  // Gantt Chart positioning calculations
  // Get boundary dates of timeline
  const ganttDateRange = useMemo(() => {
    if (!selectedProject) return { start: new Date(), end: new Date() };

    let earliest = selectedProject.startDate ? new Date(selectedProject.startDate) : null;
    let latest = selectedProject.expectedEndDate ? new Date(selectedProject.expectedEndDate) : null;

    milestones.forEach((m) => {
      const ms = new Date(m.startDate);
      const mt = new Date(m.targetDate);
      if (!earliest || ms < earliest) earliest = ms;
      if (!latest || mt > latest) latest = mt;
    });

    // Default fallbacks
    if (!earliest) {
      earliest = new Date();
      earliest.setDate(earliest.getDate() - 7);
    }
    if (!latest) {
      latest = new Date();
      latest.setDate(latest.getDate() + 30);
    }

    // Add padding days
    const startPad = new Date(earliest);
    startPad.setDate(startPad.getDate() - 5);

    const endPad = new Date(latest);
    endPad.setDate(endPad.getDate() + 10);

    return { start: startPad, end: endPad };
  }, [selectedProject, milestones]);

  const totalDays = useMemo(() => {
    const diff = ganttDateRange.end.getTime() - ganttDateRange.start.getTime();
    return Math.max(1, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  }, [ganttDateRange]);

  // Determine width factor per day based on Zoom Level
  const colWidth = useMemo(() => {
    switch (zoomLevel) {
      case 'day': return 48; // px per day
      case 'week': return 16; // px per day (112px per week)
      case 'month': return 4.5; // px per day (135px per month)
      case 'quarter': return 1.5; // px per day
      case 'year': return 0.5; // px per day
      default: return 16;
    }
  }, [zoomLevel]);

  const ganttWidth = totalDays * colWidth;

  const dateTicks = useMemo(() => {
    const ticks: { date: Date; label: string; isMajor: boolean; left: number }[] = [];
    const current = new Date(ganttDateRange.start);

    if (zoomLevel === 'day') {
      // Create a tick for every single day
      for (let i = 0; i < totalDays; i++) {
        ticks.push({
          date: new Date(current),
          label: current.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }),
          isMajor: current.getDay() === 1, // Highlight Mondays
          left: i * colWidth
        });
        current.setDate(current.getDate() + 1);
      }
    } else if (zoomLevel === 'week') {
      // Align to nearest Monday for clean weekly ticks
      const dayOffset = current.getDay();
      const adjustDays = dayOffset === 0 ? -6 : 1 - dayOffset; // adjust to Monday
      current.setDate(current.getDate() + adjustDays);

      let index = 0;
      while (current <= ganttDateRange.end) {
        const left = Math.round((current.getTime() - ganttDateRange.start.getTime()) / (1000 * 60 * 60 * 24)) * colWidth;
        if (left >= 0 && left < ganttWidth) {
          ticks.push({
            date: new Date(current),
            label: `Wk of ${current.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`,
            isMajor: true,
            left
          });
        }
        current.setDate(current.getDate() + 7);
      }
    } else if (zoomLevel === 'month') {
      // Month Ticks: First of every month
      current.setDate(1);
      while (current <= ganttDateRange.end) {
        const left = Math.round((current.getTime() - ganttDateRange.start.getTime()) / (1000 * 60 * 60 * 24)) * colWidth;
        if (left >= 0 && left < ganttWidth) {
          ticks.push({
            date: new Date(current),
            label: current.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }),
            isMajor: true,
            left
          });
        }
        // Increment month
        current.setMonth(current.getMonth() + 1);
      }
    } else if (zoomLevel === 'quarter') {
      current.setDate(1);
      current.setMonth(Math.floor(current.getMonth() / 3) * 3);
      while (current <= ganttDateRange.end) {
        const left = Math.round((current.getTime() - ganttDateRange.start.getTime()) / (1000 * 60 * 60 * 24)) * colWidth;
        if (left >= 0 && left < ganttWidth) {
          ticks.push({
            date: new Date(current),
            label: `Q${Math.floor(current.getMonth() / 3) + 1} ${current.getFullYear()}`,
            isMajor: true,
            left
          });
        }
        current.setMonth(current.getMonth() + 3);
      }
    } else if (zoomLevel === 'year') {
      current.setDate(1);
      current.setMonth(0);
      while (current <= ganttDateRange.end) {
        const left = Math.round((current.getTime() - ganttDateRange.start.getTime()) / (1000 * 60 * 60 * 24)) * colWidth;
        if (left >= 0 && left < ganttWidth) {
          ticks.push({
            date: new Date(current),
            label: `${current.getFullYear()}`,
            isMajor: true,
            left
          });
        }
        current.setFullYear(current.getFullYear() + 1);
      }
    }
    return ticks;
  }, [ganttDateRange, totalDays, zoomLevel, colWidth, ganttWidth]);

  // Map a date to its left coordinate on the timeline
  const getXPosition = (dateStr: string) => {
    const d = new Date(dateStr);
    const diff = d.getTime() - ganttDateRange.start.getTime();
    const days = diff / (1000 * 60 * 60 * 24);
    return Math.max(0, days * colWidth);
  };

  const getMilestoneColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-emerald-500 border-emerald-400';
      case 'delayed': return 'bg-red-500 border-red-400';
      default: return 'bg-indigo-500 border-indigo-400';
    }
  };

  // Sync scroll between timeline columns header and grid content
  const handleGanttScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (ganttHeadersRef.current) {
      ganttHeadersRef.current.scrollLeft = e.currentTarget.scrollLeft;
    }
  };

  const getMemberName = (id: string | null) => {
    if (!id) return 'Unassigned';
    return members.find((m) => m.id === id)?.name || 'Unknown Assignee';
  };

  const getMemberAvatarColor = (id: string | null) => {
    if (!id) return 'bg-zinc-800 text-zinc-500';
    const avatar = members.find((m) => m.id === id)?.avatar || 'indigo';
    switch (avatar) {
      case 'emerald': return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
      case 'purple': return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
      case 'blue': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'indigo': return 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30';
      default: return 'bg-zinc-800 text-zinc-400';
    }
  };

  // Calculate project duration string
  const getDurationText = () => {
    if (!analytics) return 'Calculating...';
    return `${analytics.durationDays} days`;
  };

  return (
    <div className="p-6 lg:p-8 max-w-[1400px] mx-auto space-y-6 animate-fade-in pb-16">
      
      {/* Top Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-800 pb-5">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-zinc-100 flex items-center gap-3">
            <Calendar className="w-8 h-8 text-indigo-400" />
            <span>Timeline & Milestones</span>
          </h1>
          <p className="text-sm text-zinc-500 mt-1.5">
            Schedule project milestones, manage task dependencies, track completion progress, and identify timeline risks early.
          </p>
        </div>

        {/* Project Selector & Settings */}
        <div className="flex items-end gap-3 self-start md:self-auto">
          <div className="flex flex-col">
            <label className="text-[10px] uppercase font-bold text-zinc-500 mb-1 tracking-wider">Select Project</label>
            <select
              value={selectedProject?.id || ''}
              onChange={handleProjectChange}
              className="input-field py-2 font-semibold min-w-[200px]"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.status})
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => setIsPlanningModalOpen(true)}
            className="btn-secondary h-[38px] px-3.5 flex items-center gap-2 text-xs font-semibold"
            title="Edit Project Planning Metadata"
            disabled={!selectedProject}
          >
            <Settings className="w-4 h-4 text-indigo-400" />
            <span>Planning Config</span>
          </button>
        </div>
      </div>

      {/* Error Banner */}
      {(error || operationError) && (
        <div className="mb-4 px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center gap-2.5 animate-fade-in">
          <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0" />
          <span className="text-xs text-red-300 font-medium flex-1">{error || operationError}</span>
          <button
            onClick={() => { setOperationError(null); clearError(); }}
            className="p-1 rounded hover:bg-white/[0.05] text-red-400 hover:text-red-300"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {selectedProject ? (
        <>
          {/* Project Lifecycle Pipeline Stepper */}
          <ProjectPhasePipeline
            currentPhase={selectedProject.currentPhase || undefined}
            milestones={milestones}
            onSelectPhase={(phase) => setFilterPhase(phase || 'all')}
            selectedPhase={filterPhase === 'all' ? null : filterPhase}
          />

          {/* Analytics Cards Grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            
            {/* Overall Completion */}
            <div className="glass-panel p-4 flex flex-col justify-between h-[110px] hover:border-white/[0.08] transition">
              <div className="flex items-center justify-between text-zinc-500 text-[10px] uppercase font-bold tracking-wider">
                <span>Overall Progress</span>
                <TrendingUp className="w-3.5 h-3.5 text-indigo-400" />
              </div>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-3xl font-extrabold text-zinc-100">{analytics?.overallCompletion || 0}%</span>
              </div>
              <div className="w-full bg-zinc-800/50 h-1.5 rounded-full overflow-hidden mt-1">
                <div
                  className="bg-indigo-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${analytics?.overallCompletion || 0}%` }}
                />
              </div>
            </div>

            {/* Current Phase Completion */}
            <div className="glass-panel p-4 flex flex-col justify-between h-[110px] hover:border-white/[0.08] transition">
              <div className="flex items-center justify-between text-zinc-500 text-[10px] uppercase font-bold tracking-wider">
                <span>Phase Progress</span>
                <Clock className="w-3.5 h-3.5 text-blue-400" />
              </div>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-3xl font-extrabold text-zinc-100">{analytics?.phaseCompletion || 0}%</span>
                <span className="text-[10px] text-zinc-500 truncate max-w-[80px]">in {PHASES.find(p=>p.value === selectedProject.currentPhase)?.label}</span>
              </div>
              <div className="w-full bg-zinc-800/50 h-1.5 rounded-full overflow-hidden mt-1">
                <div
                  className="bg-blue-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${analytics?.phaseCompletion || 0}%` }}
                />
              </div>
            </div>

            {/* Health indicator */}
            <div className="glass-panel p-4 flex flex-col justify-between h-[110px] hover:border-white/[0.08] transition">
              <div className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider">Project Health</div>
              <div className="flex items-center gap-2 mt-2">
                <span className={`w-2.5 h-2.5 rounded-full animate-pulse ${
                  selectedProject.healthIndicator === 'critical' ? 'bg-red-500' :
                  selectedProject.healthIndicator === 'at-risk' ? 'bg-amber-500' : 'bg-emerald-500'
                }`} />
                <span className="text-lg font-bold text-zinc-200 capitalize">
                  {selectedProject.healthIndicator ? selectedProject.healthIndicator.replace('-', ' ') : 'On Track'}
                </span>
              </div>
              <p className="text-[10px] text-zinc-500 mt-1 truncate">
                {selectedProject.healthIndicator === 'critical' ? 'Critical schedule delays' :
                 selectedProject.healthIndicator === 'at-risk' ? 'Warning: Delayed milestones' : 'Timeline matches goals'}
              </p>
            </div>

            {/* Delayed milestones count */}
            <div className="glass-panel p-4 flex flex-col justify-between h-[110px] hover:border-white/[0.08] transition">
              <div className="flex items-center justify-between text-zinc-500 text-[10px] uppercase font-bold tracking-wider">
                <span>Delayed Items</span>
                <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
              </div>
              <div className="flex items-baseline gap-2 mt-2">
                <span className={`text-3xl font-extrabold ${analytics?.delayedCount && analytics.delayedCount > 0 ? 'text-red-400' : 'text-zinc-200'}`}>
                  {analytics?.delayedCount || 0}
                </span>
                <span className="text-[10px] text-zinc-500">milestones</span>
              </div>
              <p className="text-[10px] text-zinc-500 mt-1 truncate">
                {analytics?.delayedCount && analytics.delayedCount > 0 ? 'Require immediate attention!' : 'No overdue items'}
              </p>
            </div>

            {/* Project Duration */}
            <div className="glass-panel p-4 flex flex-col justify-between h-[110px] hover:border-white/[0.08] transition">
              <div className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider">Project Duration</div>
              <div className="flex items-baseline gap-1 mt-2">
                <span className="text-2xl font-extrabold text-zinc-200">{getDurationText()}</span>
              </div>
              <p className="text-[10px] text-zinc-500 mt-1 truncate">
                From start to planned final target
              </p>
            </div>

          </div>

          {/* Toggle Tab View & Filter Settings */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-zinc-800 pb-3">
            
            {/* View tabs */}
            <div className="flex items-center gap-1 overflow-x-auto scrollbar-thin">
              <button
                onClick={() => setActiveTab('gantt')}
                className={`px-3 py-2 text-xs font-bold rounded-lg border transition whitespace-nowrap ${
                  activeTab === 'gantt'
                    ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400'
                    : 'border-transparent text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.02]'
                }`}
              >
                Gantt Chart
              </button>
              <button
                onClick={() => setActiveTab('workload')}
                className={`px-3 py-2 text-xs font-bold rounded-lg border transition whitespace-nowrap ${
                  activeTab === 'workload'
                    ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400'
                    : 'border-transparent text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.02]'
                }`}
              >
                Team Workload
              </button>
              <button
                onClick={() => setActiveTab('budget')}
                className={`px-3 py-2 text-xs font-bold rounded-lg border transition whitespace-nowrap ${
                  activeTab === 'budget'
                    ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400'
                    : 'border-transparent text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.02]'
                }`}
              >
                Financial Budget
              </button>
              <button
                onClick={() => setActiveTab('list')}
                className={`px-3 py-2 text-xs font-bold rounded-lg border transition whitespace-nowrap ${
                  activeTab === 'list'
                    ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400'
                    : 'border-transparent text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.02]'
                }`}
              >
                Milestones ({filteredMilestones.length})
              </button>
              <button
                onClick={() => setActiveTab('board')}
                className={`px-3 py-2 text-xs font-bold rounded-lg border transition whitespace-nowrap ${
                  activeTab === 'board'
                    ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400'
                    : 'border-transparent text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.02]'
                }`}
              >
                Planning Board
              </button>
            </div>

            {/* Quick Filters & AI WBS */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setIsAIModalOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md hover:brightness-110 transition h-[30px]"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>AI WBS Generator</span>
              </button>

              <button
                onClick={handleOpenAddMilestone}
                className="btn-primary py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 h-[30px]"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Add Milestone</span>
              </button>
            </div>
          </div>

          {/* Main Visual Panels */}
          {activeTab === 'gantt' ? (
            <InteractiveGanttChart
              milestones={filteredMilestones}
              project={selectedProject}
              onSelectMilestone={(m) => handleOpenEditMilestone(m)}
            />
          ) : activeTab === 'workload' ? (
            <TeamWorkloadMatrix members={members} milestones={milestones} />
          ) : activeTab === 'budget' ? (
            <MilestoneBudgetTracker milestones={milestones} />
          ) : activeTab === 'list' ? (
            /* Tab Content: Milestone Manager List view */
            <div className="glass-panel overflow-hidden divide-y divide-zinc-800">
              
              <div className="p-4 flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-400">{filteredMilestones.length} milestones matched filters</span>
              </div>

              {filteredMilestones.length === 0 ? (
                <div className="p-16 text-center flex flex-col items-center justify-center">
                  <FileText className="w-12 h-12 text-zinc-700 mb-3" />
                  <h4 className="text-sm font-bold text-zinc-400 mb-1">Clean Slate</h4>
                  <p className="text-xs text-zinc-600 max-w-sm">No milestones match your search filters.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-zinc-900/50 border-b border-zinc-800 text-zinc-500 uppercase font-extrabold tracking-wider text-[9px]">
                        <th className="py-3 px-4">Milestone</th>
                        <th className="py-3 px-4">Phase</th>
                        <th className="py-3 px-4">Dates</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Dependencies</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800 text-zinc-300">
                      {filteredMilestones.map((m) => (
                        <tr key={m.id} className="hover:bg-zinc-800/20 transition">
                          
                          {/* Name & Desc */}
                          <td className="py-3.5 px-4 max-w-[240px]">
                            <p className="font-bold text-zinc-200">{m.name}</p>
                            {m.description && (
                              <p className="text-[10px] text-zinc-500 truncate mt-0.5">{m.description}</p>
                            )}
                          </td>

                          {/* Phase */}
                          <td className="py-3.5 px-4 font-semibold capitalize text-zinc-400">
                            {PHASES.find(p=>p.value === m.phase)?.label}
                          </td>

                          {/* Dates & Progress */}
                          <td className="py-3.5 px-4">
                            <div className="flex flex-col">
                              <span>Start: {new Date(m.startDate).toLocaleDateString()}</span>
                              <span className="text-zinc-500 text-[10px] mt-0.5">Target: {new Date(m.targetDate).toLocaleDateString()}</span>
                              <div className="flex items-center gap-1.5 mt-1">
                                <div className="w-16 bg-zinc-800 h-1 rounded-full overflow-hidden">
                                  <div className="bg-indigo-500 h-full rounded-full" style={{ width: `${m.progress ?? 0}%` }} />
                                </div>
                                <span className="text-[9px] font-bold text-zinc-500">{m.progress ?? 0}%</span>
                              </div>
                            </div>
                          </td>

                          {/* Status Badge */}
                          <td className="py-3.5 px-4">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${
                              m.status === 'completed' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                              m.status === 'delayed' ? 'bg-red-500/10 text-red-400 border-red-500/20' :
                              'bg-blue-500/10 text-blue-400 border-blue-500/20'
                            }`}>
                              {m.status}
                            </span>
                          </td>



                          {/* Dependencies */}
                          <td className="py-3.5 px-4 text-zinc-500">
                            {m.dependencies.length > 0 ? (
                              <div className="flex flex-col gap-0.5">
                                {m.dependencies.map((depId) => {
                                  const dep = milestones.find((x) => x.id === depId);
                                  return dep ? (
                                    <span key={depId} className="bg-indigo-500/5 text-indigo-400/80 px-1 py-0.2 rounded border border-indigo-500/10 truncate max-w-[150px]" title={dep.name}>
                                      🔗 {dep.name}
                                    </span>
                                  ) : null;
                                })}
                              </div>
                            ) : (
                              <span>None</span>
                            )}
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => handleOpenEditMilestone(m)}
                                className="p-1.5 hover:bg-white/[0.05] rounded text-zinc-500 hover:text-zinc-200 transition"
                                title="Edit Milestone"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteMilestone(m.id)}
                                className="p-1.5 hover:bg-red-500/10 rounded text-zinc-500 hover:text-red-400 transition"
                                title="Delete Milestone"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>

                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

            </div>
          ) : (
            /* Tab Content: Planning Board (Kanban) */
            <div className="flex-1 flex gap-6 overflow-x-auto min-h-[600px] pb-4 snap-x">
              {WORKFLOW_STATUSES.map(status => {
                const columnMilestones = filteredMilestones.filter(m => m.workflowStatus === status);
                return (
                  <div key={status} className="w-[320px] flex-shrink-0 flex flex-col gap-3 snap-center">
                    <div className="flex items-center justify-between px-1">
                      <h3 className="text-sm font-bold text-zinc-300 uppercase tracking-wide">{status}</h3>
                      <span className="text-xs font-bold bg-zinc-800/50 text-zinc-400 px-2.5 py-0.5 rounded-full">{columnMilestones.length}</span>
                    </div>
                    <div className="flex-1 bg-zinc-950/30 rounded-xl border border-zinc-800/50 p-3 flex flex-col gap-3 overflow-y-auto">
                      {columnMilestones.map(m => (
                        <div 
                          key={m.id} 
                          onClick={() => handleOpenEditMilestone(m)}
                          className="glass-panel p-4 cursor-pointer hover:border-indigo-500/30 hover:shadow-lg hover:shadow-indigo-500/5 transition group"
                        >
                          <div className="flex justify-between items-start mb-2">
                            <h4 className="font-bold text-sm text-zinc-200 group-hover:text-indigo-400 transition">{m.name}</h4>
                            {m.priority && (
                              <span className={`text-[9px] uppercase tracking-wider font-extrabold px-1.5 py-0.5 rounded ${
                                m.priority === 'critical' ? 'bg-red-500/20 text-red-400' :
                                m.priority === 'high' ? 'bg-amber-500/20 text-amber-400' :
                                m.priority === 'medium' ? 'bg-blue-500/20 text-blue-400' :
                                'bg-zinc-800 text-zinc-400'
                              }`}>{m.priority}</span>
                            )}
                          </div>
                          {m.description && <p className="text-xs text-zinc-500 line-clamp-2 mb-3">{m.description}</p>}
                          <div className="flex items-center justify-between mt-auto pt-3 border-t border-zinc-800/50">
                            <span className="text-[10px] font-semibold text-zinc-500">{PHASES.find(p=>p.value === m.phase)?.label || m.phase}</span>
                            <span className="text-[10px] font-bold text-zinc-400">{m.progress ?? 0}%</span>
                          </div>
                        </div>
                      ))}
                      {columnMilestones.length === 0 && (
                        <div className="flex-1 flex items-center justify-center border-2 border-dashed border-zinc-800/50 rounded-xl p-6 text-center">
                          <span className="text-xs font-bold text-zinc-600">No items</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* Empty State: No project is selected */
        <div className="glass-panel p-16 text-center max-w-md mx-auto flex flex-col items-center justify-center">
          <Calendar className="w-12 h-12 text-zinc-600 mb-4" />
          <h3 className="text-zinc-300 font-bold text-lg mb-1">Select a Project</h3>
          <p className="text-xs text-zinc-500 leading-relaxed">
            Please select a project to display milestones, Gantt schedules, and completion analytics.
          </p>
        </div>
      )}

      {/* MODAL: Project Planning Configuration */}
      {isPlanningModalOpen && selectedProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="glass-panel w-full max-w-md p-6 rounded-2xl border border-zinc-800 shadow-2xl animate-scale-in">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3 mb-4">
              <h2 className="text-base font-bold text-zinc-100 flex items-center gap-2">
                <Settings className="w-4.5 h-4.5 text-indigo-400" />
                <span>Project Planning Config</span>
              </h2>
              <button
                onClick={() => setIsPlanningModalOpen(false)}
                className="p-1.5 hover:bg-white/[0.05] rounded text-zinc-500 hover:text-zinc-300 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSavePlanning} className="space-y-4 text-left">
              
              <div>
                <label className="input-label">Project Start Date</label>
                <input
                  type="date"
                  value={planStartDate}
                  onChange={(e) => setPlanStartDate(e.target.value)}
                  className="input-field"
                />
              </div>

              <div>
                <label className="input-label">Expected End Date</label>
                <input
                  type="date"
                  value={planExpectedEndDate}
                  onChange={(e) => setPlanExpectedEndDate(e.target.value)}
                  className="input-field"
                />
              </div>

              <div>
                <label className="input-label">Actual End Date (optional)</label>
                <input
                  type="date"
                  value={planActualEndDate}
                  onChange={(e) => setPlanActualEndDate(e.target.value)}
                  className="input-field"
                  placeholder="Set only upon project completion"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="input-label">Estimated Dev Hours</label>
                  <input
                    type="number"
                    value={planEstimatedHours}
                    onChange={(e) => setPlanEstimatedHours(e.target.value)}
                    className="input-field"
                    placeholder="e.g. 120"
                  />
                </div>
                <div>
                  <label className="input-label">Project Priority</label>
                  <select
                    value={planPriority}
                    onChange={(e) => setPlanPriority(e.target.value as "low" | "medium" | "high" | "critical")}
                    className="input-field"
                  >
                    <option value="">Normal (None)</option>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="input-label">Current Phase</label>
                  <select
                    value={planPhase}
                    onChange={(e) => setPlanPhase(e.target.value)}
                    className="input-field"
                  >
                    {PHASES.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="input-label">Health Override</label>
                  <select
                    value={planHealth}
                    onChange={(e) => setPlanHealth(e.target.value as "on-track" | "at-risk" | "critical")}
                    className="input-field"
                  >
                    {HEALTH_INDICATORS.map((h) => (
                      <option key={h.value} value={h.value}>
                        {h.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-3 border-t border-zinc-800 mt-6">
                <button
                  type="button"
                  onClick={() => setIsPlanningModalOpen(false)}
                  className="btn-secondary text-xs py-2"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary text-xs py-2 px-5"
                >
                  Save Settings
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* MODAL: Milestone Add/Edit */}
      {isMilestoneModalOpen && selectedProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="glass-panel w-full max-w-lg p-5 rounded-2xl border border-zinc-800 shadow-2xl animate-scale-in max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2 mb-3 flex-shrink-0">
              <h2 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-indigo-400" />
                <span>{editingMilestone ? 'Edit Milestone' : 'Add Milestone'}</span>
              </h2>
              <button
                onClick={() => setIsMilestoneModalOpen(false)}
                className="p-1 hover:bg-white/[0.05] rounded text-zinc-500 hover:text-zinc-300 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveMilestone} className="space-y-3 text-left overflow-y-auto pr-1">
              
              <div>
                <label className="input-label">Milestone Name</label>
                <input
                  type="text"
                  placeholder="e.g. Database API Design"
                  value={milestoneName}
                  onChange={(e) => setMilestoneName(e.target.value)}
                  className="input-field"
                  required
                  maxLength={100}
                />
              </div>

              <div>
                <label className="input-label">Description (optional)</label>
                <textarea
                  placeholder="Detail the deliverable details..."
                  value={milestoneDesc}
                  onChange={(e) => setMilestoneDesc(e.target.value)}
                  className="input-field min-h-[40px] resize-none py-1.5 text-xs"
                  rows={1}
                  maxLength={250}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="input-label">Start Date</label>
                  <input
                    type="date"
                    value={milestoneStart}
                    onChange={(e) => setMilestoneStart(e.target.value)}
                    className="input-field"
                    required
                  />
                </div>

                <div>
                  <label className="input-label">Target Date</label>
                  <input
                    type="date"
                    value={milestoneTarget}
                    onChange={(e) => setMilestoneTarget(e.target.value)}
                    className="input-field"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="input-label">Status</label>
                  <select
                    value={milestoneStatus}
                    onChange={(e) => setMilestoneStatus(e.target.value as "pending" | "delayed" | "completed")}
                    className="input-field"
                  >
                    <option value="pending">Pending</option>
                    <option value="completed">Completed</option>
                    <option value="delayed">Delayed</option>
                  </select>
                </div>

                <div>
                  <label className="input-label">Progress ({milestoneProgress}%)</label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={milestoneProgress}
                    onChange={(e) => {
                      const p = Number(e.target.value);
                      setMilestoneProgress(p);
                      if (p === 100) setMilestoneStatus('completed');
                      else if (p > 0 && milestoneStatus === 'completed') setMilestoneStatus('pending');
                    }}
                    className="w-full h-6 cursor-pointer accent-indigo-500 mt-0.5"
                  />
                </div>

                <div>
                  <label className="input-label">Completion Date</label>
                  <input
                    type="date"
                    value={milestoneCompleteDate}
                    onChange={(e) => {
                      setMilestoneCompleteDate(e.target.value);
                      if (e.target.value) setMilestoneStatus('completed');
                    }}
                    className="input-field"
                    placeholder="Set if completed"
                  />
                </div>
              </div>

              <div>
                <label className="input-label">Project Phase</label>
                <select
                  value={milestonePhase}
                  onChange={(e) => setMilestonePhase(e.target.value)}
                  className="input-field"
                >
                  {PHASES.map((p) => (
                    <option key={p.value} value={p.value} className="bg-[#0c0c12]">
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Task Dependencies (Multi-select) */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="input-label">Workflow Status</label>
                  <select
                    value={milestoneWorkflow}
                    onChange={(e) => setMilestoneWorkflow(e.target.value)}
                    className="input-field"
                  >
                    {WORKFLOW_STATUSES.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="input-label">Priority</label>
                  <select
                    value={milestonePriority}
                    onChange={(e) => setMilestonePriority(e.target.value as "low" | "medium" | "high" | "critical")}
                    className="input-field"
                  >
                    <option value="">Normal</option>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="input-label">Notes (internal)</label>
                <textarea
                  placeholder="Additional context or blockers..."
                  value={milestoneNotes}
                  onChange={(e) => setMilestoneNotes(e.target.value)}
                  className="input-field min-h-[36px] resize-none py-1.5 text-xs"
                  rows={1}
                />
              </div>

              <div>
                <label className="input-label flex items-center gap-1">
                  <span>Dependencies</span>
                  <span className="text-[10px] text-zinc-500 font-normal">(Select prior items)</span>
                </label>
                <div className="input-field rounded-lg p-2 max-h-[80px] overflow-y-auto space-y-1 h-auto py-1.5">
                  {milestones
                    .filter((m) => !editingMilestone || m.id !== editingMilestone.id) // Can't depend on self
                    .map((m) => {
                      const isChecked = milestoneDeps.includes(m.id);
                      return (
                        <label key={m.id} className="flex items-center gap-2 cursor-pointer select-none text-zinc-400 hover:text-zinc-200 text-xs">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setMilestoneDeps([...milestoneDeps, m.id]);
                              } else {
                                setMilestoneDeps(milestoneDeps.filter((id) => id !== m.id));
                              }
                            }}
                            className="rounded border-zinc-700 bg-zinc-900 text-indigo-600 focus:ring-indigo-500 focus:ring-offset-zinc-900 w-3.5 h-3.5 cursor-pointer"
                          />
                          <span className="truncate">{m.name}</span>
                        </label>
                      );
                    })}
                  {milestones.filter((m) => !editingMilestone || m.id !== editingMilestone.id).length === 0 && (
                    <span className="text-[11px] text-zinc-600">No other milestones available in this project</span>
                  )}
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-2 border-t border-zinc-800 mt-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setIsMilestoneModalOpen(false)}
                  className="btn-secondary text-xs py-1.5 px-3"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary text-xs py-1.5 px-4"
                >
                  Save
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="glass-panel w-full max-w-sm p-6 rounded-2xl border border-zinc-800 shadow-2xl animate-scale-in text-center">
            <AlertTriangle className="w-10 h-10 text-red-400 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-zinc-100 mb-2">Delete Milestone</h3>
            <p className="text-xs text-zinc-500 mb-6">Are you sure you want to delete this milestone? This cannot be undone.</p>
            <div className="flex gap-2 justify-center">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="btn-secondary text-xs py-2 px-4"
              >
                Cancel
              </button>
              <button
                onClick={confirmDeleteMilestone}
                className="btn-primary text-xs py-2 px-4 bg-red-500 hover:bg-red-600 border-red-500"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AI WBS Generator Modal */}
      <AIWBSGeneratorModal
        isOpen={isAIModalOpen}
        onClose={() => setIsAIModalOpen(false)}
        project={selectedProject}
        onGenerateMilestones={handleBulkCreateAIMilestones}
      />

    </div>
  );
}
