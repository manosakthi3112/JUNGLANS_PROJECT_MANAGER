import React, { useEffect, useState, useMemo } from 'react';
import { useActivityStore, getWeekRange, formatDate } from '../store/activityStore';
import { useProjectStore } from '../store/projectStore';
import { ActivityStatus, ActivityLog as ActivityLogType } from '../types/Activity';
import InteractiveActivityHeatmap from '../components/InteractiveActivityHeatmap';
import InteractiveWorkTimeTrend from '../components/InteractiveWorkTimeTrend';
import {
  Calendar,
  Clock,
  Plus,
  Trash2,
  Edit2,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Briefcase,
  Coffee,
  CalendarDays,
  FileSpreadsheet,
  X,
  CheckCircle,
} from 'lucide-react';

export default function ActivityLog() {
  const {
    logs,
    isLoading,
    error,
    selectedWeekStart,
    selectedWeekEnd,
    setWeekRange,
    fetchWeeklyLogs,
    createLog,
    updateLog,
    deleteLog,
    exportWeeklyExcel,
    getWeeklySummary,
  } = useActivityStore();

  const { projects, fetchProjects } = useProjectStore();

  // Component local states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<ActivityLogType | null>(null);
  const [dateInput, setDateInput] = useState('');
  const [inTimeInput, setInTimeInput] = useState('09:00');
  const [outTimeInput, setOutTimeInput] = useState('17:00');
  const [descriptionInput, setDescriptionInput] = useState('');
  const [statusInput, setStatusInput] = useState<ActivityStatus>('working');
  const [projectIdInput, setProjectIdInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Load initial logs and projects
  useEffect(() => {
    fetchWeeklyLogs();
    fetchProjects();
  }, [selectedWeekStart, selectedWeekEnd]);

  const summary = useMemo(() => getWeeklySummary(), [logs]);

  // Week range navigation
  const navigateWeek = (direction: 'prev' | 'next') => {
    const currentStart = new Date(selectedWeekStart);
    const dayOffset = direction === 'prev' ? -7 : 7;
    currentStart.setDate(currentStart.getDate() + dayOffset);
    const newRange = getWeekRange(currentStart);
    setWeekRange(newRange.start, newRange.end);
  };

  // Jump to today's week
  const jumpToToday = () => {
    const todayRange = getWeekRange(new Date());
    setWeekRange(todayRange.start, todayRange.end);
  };

  // Specific date picker navigation
  const handleDatePickerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.value) {
      const selectedDate = new Date(e.target.value);
      const newRange = getWeekRange(selectedDate);
      setWeekRange(newRange.start, newRange.end);
    }
  };

  // Working hours live calculator inside form
  const liveHoursCalculated = useMemo(() => {
    if (statusInput !== 'working' || !inTimeInput || !outTimeInput) return 0;
    try {
      const [inH, inM] = inTimeInput.split(':').map(Number);
      const [outH, outM] = outTimeInput.split(':').map(Number);
      if (isNaN(inH) || isNaN(inM) || isNaN(outH) || isNaN(outM)) return 0;

      const inMinutes = inH * 60 + inM;
      let outMinutes = outH * 60 + outM;

      if (outMinutes < inMinutes) {
        if (outMinutes + 12 * 60 > inMinutes) {
          outMinutes += 12 * 60;
        }
      }

      const diffMin = outMinutes - inMinutes;
      if (diffMin <= 0) return 0;
      return parseFloat((diffMin / 60).toFixed(2));
    } catch {
      return 0;
    }
  }, [inTimeInput, outTimeInput, statusInput]);

  const handleDateInputChange = (val: string) => {
    setDateInput(val);
    if (!editingLog && val) {
      const isSunday = new Date(val).getDay() === 0;
      setStatusInput(isSunday ? 'leave' : 'working');
      if (isSunday) {
        setDescriptionInput('Sunday Weekly Off');
      } else if (descriptionInput === 'Sunday Weekly Off') {
        setDescriptionInput('');
      }
    }
  };

  // Trigger modal open for creation
  const handleOpenAddModal = () => {
    setFormError(null);
    setEditingLog(null);

    const todayStr = formatDate(new Date());
    let defaultDate = todayStr;
    if (todayStr >= selectedWeekStart && todayStr <= selectedWeekEnd) {
      defaultDate = todayStr;
    } else {
      defaultDate = selectedWeekStart;
    }
    setDateInput(defaultDate);

    const isSunday = new Date(defaultDate).getDay() === 0;
    setInTimeInput('09:00');
    setOutTimeInput('');
    setStatusInput(isSunday ? 'leave' : 'working');
    setProjectIdInput('');
    setDescriptionInput(isSunday ? 'Sunday Weekly Off' : '');
    setIsModalOpen(true);
  };

  // Trigger modal open for editing
  const handleOpenEditModal = (logItem: ActivityLogType) => {
    setFormError(null);
    setEditingLog(logItem);
    setDateInput(logItem.date);
    setInTimeInput(logItem.inTime || '');
    setOutTimeInput(logItem.outTime || '');
    setStatusInput(logItem.status);
    setProjectIdInput(logItem.projectId || '');
    setDescriptionInput(logItem.description);
    setIsModalOpen(true);
  };

  // Handle save (create or update)
  const handleSaveLog = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!dateInput) {
      setFormError('Please select a date');
      return;
    }
    if (!descriptionInput.trim()) {
      setFormError('Please describe the activity or reason');
      return;
    }

    if (statusInput === 'working') {
      if (inTimeInput && outTimeInput) {
        const [inH, inM] = inTimeInput.split(':').map(Number);
        const [outH, outM] = outTimeInput.split(':').map(Number);

        const inMinutes = inH * 60 + inM;
        let outMinutes = outH * 60 + outM;

        if (outMinutes < inMinutes) {
          if (outMinutes + 12 * 60 > inMinutes) {
            outMinutes += 12 * 60;
          }
        }

        if (outMinutes <= inMinutes) {
          setFormError('Out Time must be after In Time');
          return;
        }
      }
    }

    const payload = {
      date: dateInput,
      inTime: statusInput === 'working' ? (inTimeInput || null) : null,
      outTime: statusInput === 'working' ? (outTimeInput || null) : null,
      status: statusInput,
      description: descriptionInput.trim(),
      projectId: projectIdInput || null,
    };

    try {
      if (editingLog) {
        await updateLog(editingLog.id, payload);
        showToast('Activity log updated successfully');
      } else {
        await createLog(payload);
        showToast('Activity log added successfully');
      }
      setIsModalOpen(false);
    } catch (e: unknown) {
      setFormError((e as Error).message || 'Error saving log entry');
    }
  };

  // Handle delete
  const handleDeleteLog = async (id: string) => {
    if (confirm('Are you sure you want to delete this activity log?')) {
      try {
        await deleteLog(id);
        showToast('Activity log deleted');
      } catch (e: unknown) {
        showToast((e as Error).message || 'Failed to delete activity log');
      }
    }
  };

  // Excel export trigger
  const handleExportExcel = async () => {
    try {
      const exported = await exportWeeklyExcel();
      if (exported) {
        showToast('Weekly activity report exported successfully!');
      }
    } catch (e: unknown) {
      showToast('Export cancelled or failed');
    }
  };

  // Helper toast shower
  const showToast = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => {
      setSuccessToast(null);
    }, 3500);
  };

  const formattedWeekRange = useMemo(() => {
    const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
    const start = new Date(selectedWeekStart);
    const end = new Date(selectedWeekEnd);

    const startStr = start.toLocaleDateString('en-US', options);
    const endStr = end.toLocaleDateString('en-US', { ...options, year: 'numeric' });

    return `${startStr} – ${endStr}`;
  }, [selectedWeekStart, selectedWeekEnd]);

  const formatRowDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Toast Alert */}
      {successToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-emerald-500/90 backdrop-blur text-white px-4 py-3 rounded-lg flex items-center gap-2.5 shadow-xl glow-emerald animate-scale-in">
          <CheckCircle className="w-5 h-5 text-emerald-100 flex-shrink-0" />
          <span className="text-sm font-medium">{successToast}</span>
        </div>
      )}

      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-zinc-100 mb-1.5 bg-clip-text text-transparent bg-gradient-to-r from-zinc-100 to-zinc-400">
            Daily Activity Log & Productivity Matrix
          </h1>
          <p className="text-sm text-zinc-500">
            Log your daily work hours, attendance, and track productivity patterns with interactive heatmaps.
          </p>
        </div>

        {/* Global actions */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleExportExcel}
            disabled={logs.length === 0 || isLoading}
            className="btn-secondary text-xs h-10 px-4 flex items-center gap-2"
            title="Download weekly log as Excel spreadsheet"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            <span>Export Excel</span>
          </button>

          <button
            onClick={handleOpenAddModal}
            className="btn-primary text-xs h-10 px-4 flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Add Daily Entry</span>
          </button>
        </div>
      </div>

      {/* 365-Day Activity Heatmap */}
      <InteractiveActivityHeatmap
        logs={logs}
        projects={projects}
        onSelectDate={(dateStr) => {
          setDateInput(dateStr);
          handleOpenAddModal();
        }}
      />

      {/* Week selection controllers */}
      <div className="glass-panel p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigateWeek('prev')}
            className="p-2 rounded-lg bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.08] text-zinc-400 hover:text-zinc-200 transition"
            title="Previous Week"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <span className="text-sm font-semibold text-zinc-300 min-w-[170px] text-center">
            {formattedWeekRange}
          </span>

          <button
            onClick={() => navigateWeek('next')}
            className="p-2 rounded-lg bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.08] text-zinc-400 hover:text-zinc-200 transition"
            title="Next Week"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            onClick={jumpToToday}
            className="ml-2 text-xs px-3 py-2 bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.08] text-zinc-400 hover:text-zinc-200 rounded-lg transition"
          >
            Current Week
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-xs text-zinc-500 font-medium">Jump to date:</span>
          <div className="relative">
            <input
              type="date"
              onChange={handleDatePickerChange}
              className="input-field py-1.5 px-3 text-xs w-40 font-medium cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Summary stats cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-4 flex items-center gap-4 transition">
          <div className="w-11 h-11 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-400">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-zinc-500 font-medium">Working Hours</p>
            <h3 className="text-xl font-bold text-zinc-200">{summary.totalHours} hrs</h3>
          </div>
        </div>

        <div className="glass-card p-4 flex items-center gap-4 transition">
          <div className="w-11 h-11 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-400">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-zinc-500 font-medium">Working Days</p>
            <h3 className="text-xl font-bold text-zinc-200">{summary.workingDays} / 6</h3>
          </div>
        </div>

        <div className="glass-card p-4 flex items-center gap-4 transition">
          <div className="w-11 h-11 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400">
            <Coffee className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-zinc-500 font-medium">Holidays</p>
            <h3 className="text-xl font-bold text-zinc-200">{summary.holidayDays} days</h3>
          </div>
        </div>

        <div className="glass-card p-4 flex items-center gap-4 transition">
          <div className="w-11 h-11 rounded-lg bg-rose-500/10 flex items-center justify-center text-rose-400">
            <CalendarDays className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-zinc-500 font-medium">Leaves Taken</p>
            <h3 className="text-xl font-bold text-zinc-200">{summary.leaveDays} days</h3>
          </div>
        </div>
      </div>

      {/* Interactive Productivity Trend Chart */}
      <InteractiveWorkTimeTrend
        logs={logs}
        startDate={selectedWeekStart}
        endDate={selectedWeekEnd}
        title="Weekly Work Hours & Velocity Trend"
      />

      {/* Main content logs list */}
      <div className="glass-panel overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-zinc-500 flex flex-col items-center justify-center gap-3">
            <Clock className="w-8 h-8 text-zinc-600 animate-spin" />
            <p className="text-sm">Loading activity logs...</p>
          </div>
        ) : error ? (
          <div className="p-12 text-center text-red-400 flex flex-col items-center justify-center gap-3">
            <AlertCircle className="w-8 h-8 text-red-400/80" />
            <p className="text-sm">{error}</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="p-16 text-center max-w-md mx-auto flex flex-col items-center justify-center">
            <div className="w-14 h-14 rounded-full bg-white/[0.02] border border-white/[0.05] flex items-center justify-center mb-4">
              <Calendar className="w-6 h-6 text-zinc-600" />
            </div>
            <h3 className="text-zinc-300 font-semibold mb-1">No Activity Logged</h3>
            <p className="text-xs text-zinc-500 mb-6 leading-relaxed">
              You haven't recorded any work activities for the week of {formattedWeekRange} yet.
            </p>
            <button onClick={handleOpenAddModal} className="btn-primary text-xs px-4">
              <Plus className="w-4 h-4" />
              <span>Log First Entry</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.05] bg-white/[0.01]">
                  <th className="p-4 text-xs font-semibold uppercase tracking-wider text-zinc-500">Date</th>
                  <th className="p-4 text-xs font-semibold uppercase tracking-wider text-zinc-500 text-center">Status</th>
                  <th className="p-4 text-xs font-semibold uppercase tracking-wider text-zinc-500 text-center">In Time</th>
                  <th className="p-4 text-xs font-semibold uppercase tracking-wider text-zinc-500 text-center">Out Time</th>
                  <th className="p-4 text-xs font-semibold uppercase tracking-wider text-zinc-500 text-center">Hours</th>
                  <th className="p-4 text-xs font-semibold uppercase tracking-wider text-zinc-500">Project</th>
                  <th className="p-4 text-xs font-semibold uppercase tracking-wider text-zinc-500">Work Description / Reason</th>
                  <th className="p-4 text-xs font-semibold uppercase tracking-wider text-zinc-500 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.03]">
                {logs.map((logItem) => (
                  <tr key={logItem.id} className="hover:bg-white/[0.02] transition duration-150 group">
                    <td className="p-4 text-sm font-medium text-zinc-300 whitespace-nowrap">
                      {formatRowDate(logItem.date)}
                    </td>

                    <td className="p-4 text-center whitespace-nowrap">
                      {logItem.status === 'working' && (
                        <span className="px-2.5 py-0.5 text-[10px] font-semibold rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 uppercase tracking-wide">
                          Working Day
                        </span>
                      )}
                      {logItem.status === 'holiday' && (
                        <span className="px-2.5 py-0.5 text-[10px] font-semibold rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase tracking-wide">
                          Holiday
                        </span>
                      )}
                      {logItem.status === 'leave' && (
                        <span className="px-2.5 py-0.5 text-[10px] font-semibold rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20 uppercase tracking-wide">
                          Personal Leave
                        </span>
                      )}
                    </td>

                    <td className="p-4 text-center text-sm font-mono text-zinc-400">
                      {logItem.status === 'working' ? logItem.inTime || '-' : '-'}
                    </td>

                    <td className="p-4 text-center text-sm font-mono text-zinc-400">
                      {logItem.status === 'working' ? logItem.outTime || '-' : '-'}
                    </td>

                    <td className="p-4 text-center text-sm font-semibold text-indigo-400 font-mono">
                      {logItem.status === 'working' ? `${logItem.totalHours}h` : '-'}
                    </td>

                    <td className="p-4 text-sm text-zinc-400">
                      {logItem.projectName ? (
                        <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-zinc-800 text-indigo-300 border border-zinc-700">
                          {logItem.projectName}
                        </span>
                      ) : (
                        <span className="text-zinc-600 font-light italic text-xs">None</span>
                      )}
                    </td>

                    <td className="p-4 text-sm text-zinc-400 max-w-md truncate">{logItem.description}</td>

                    <td className="p-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1 sm:opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                        <button
                          onClick={() => handleOpenEditModal(logItem)}
                          className="p-1.5 hover:bg-white/[0.08] hover:text-zinc-200 text-zinc-500 rounded transition"
                          title="Edit Log"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteLog(logItem.id)}
                          className="p-1.5 hover:bg-red-500/10 hover:text-red-400 text-zinc-500 rounded transition"
                          title="Delete Log"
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

      {/* Add / Edit modal sheet overlay */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => setIsModalOpen(false)} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

          <div className="relative w-full max-w-lg glass-panel bg-[#0d0d14]/95 border border-white/[0.08] rounded-xl shadow-2xl p-6 overflow-y-auto max-h-[90vh] animate-scale-in">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.05] transition"
            >
              <X className="w-4.5 h-4.5" />
            </button>

            <div className="mb-6">
              <h2 className="text-xl font-bold text-zinc-100 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-indigo-400" />
                <span>{editingLog ? 'Edit Daily Activity Log' : 'New Daily Activity Log'}</span>
              </h2>
              <p className="text-xs text-zinc-500 mt-1">Fill details to track attendance, work descriptions, or leaves.</p>
            </div>

            <form onSubmit={handleSaveLog} className="space-y-4">
              <div>
                <label className="input-label">Attendance Status</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { val: 'working', label: 'Working Day', color: 'text-blue-400 border-blue-500/20' },
                    { val: 'holiday', label: 'Common Holiday', color: 'text-emerald-400 border-emerald-500/20' },
                    { val: 'leave', label: 'Personal Leave', color: 'text-rose-400 border-rose-500/20' },
                  ].map((status) => (
                    <button
                      key={status.val}
                      type="button"
                      onClick={() => setStatusInput(status.val as ActivityStatus)}
                      className={`p-2.5 rounded-lg text-center border text-xs font-semibold transition ${
                        statusInput === status.val
                          ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-400 shadow'
                          : 'bg-white/[0.02] border-white/[0.05] text-zinc-500 hover:bg-white/[0.05]'
                      }`}
                    >
                      {status.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-fade-in">
                <div>
                  <label className="input-label">Date</label>
                  <input
                    type="date"
                    value={dateInput}
                    onChange={(e) => handleDateInputChange(e.target.value)}
                    className="input-field"
                    required
                  />
                </div>

                <div>
                  <label className="input-label flex items-center gap-1.5">
                    Project <span className="text-[10px] text-zinc-500 font-light italic">(Optional)</span>
                  </label>
                  <select
                    value={projectIdInput}
                    onChange={(e) => setProjectIdInput(e.target.value)}
                    className="input-field py-[11px] cursor-pointer"
                  >
                    <option value="">General / None</option>
                    {projects.map((proj) => (
                      <option key={proj.id} value={proj.id}>
                        {proj.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {statusInput === 'working' && (
                <div className="glass-panel p-3 border border-white/[0.04] bg-white/[0.01] space-y-3 animate-slide-up">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="input-label flex items-center gap-1 text-xs">
                        <Clock className="w-3.5 h-3.5 text-zinc-500" />
                        <span>In Time</span>
                      </label>
                      <input
                        type="time"
                        value={inTimeInput}
                        onChange={(e) => setInTimeInput(e.target.value)}
                        className="input-field"
                      />
                    </div>

                    <div>
                      <label className="input-label flex items-center gap-1 text-xs">
                        <Clock className="w-3.5 h-3.5 text-zinc-500" />
                        <span>Out Time</span>
                      </label>
                      <input
                        type="time"
                        value={outTimeInput}
                        onChange={(e) => setOutTimeInput(e.target.value)}
                        className="input-field"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-zinc-500 border-t border-white/[0.04] pt-2">
                    <span>Working Hours:</span>
                    <span className="font-bold text-indigo-400 font-mono">
                      {liveHoursCalculated > 0 ? `${liveHoursCalculated} hours` : '0 (Invalid times)'}
                    </span>
                  </div>
                </div>
              )}

              <div>
                <label className="input-label">
                  {statusInput === 'working' ? 'Work description / Activity' : 'Reason / Comment'}
                </label>
                <textarea
                  value={descriptionInput}
                  onChange={(e) => setDescriptionInput(e.target.value)}
                  placeholder={
                    statusInput === 'working'
                      ? 'e.g., Developed the project database, set up migrations, and designed the schema'
                      : 'e.g., National holiday / Casual leave for personal work'
                  }
                  className="input-field min-h-[100px] py-2"
                  rows={4}
                  required
                />
              </div>

              {formError && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-lg text-xs flex items-center gap-2 animate-slide-up">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-white/[0.05]">
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn-ghost text-xs">
                  Cancel
                </button>
                <button type="submit" className="btn-primary text-xs">
                  {editingLog ? 'Update Entry' : 'Log Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}