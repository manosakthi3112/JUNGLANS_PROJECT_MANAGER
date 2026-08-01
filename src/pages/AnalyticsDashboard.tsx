import React, { useEffect, useState, useMemo } from 'react';
import { useAnalyticsStore } from '../store/analyticsStore';
import { useProjectStore } from '../store/projectStore';
import { ActivityLog } from '../types/Activity';
import InteractiveActivityHeatmap from '../components/InteractiveActivityHeatmap';
import InteractiveCategoryDistribution from '../components/InteractiveCategoryDistribution';
import InteractiveWorkTimeTrend from '../components/InteractiveWorkTimeTrend';
import {
  Clock,
  GitBranch,
  FileSpreadsheet,
  AlertTriangle,
  Sparkles,
  CheckCircle,
  TrendingUp,
  Layout,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as ChartTooltip,
  Legend,
} from 'recharts';

export default function AnalyticsDashboard() {
  const {
    summary,
    startDate,
    endDate,
    setDates,
    fetchSummary,
    exportExcel,
    isLoading: isSummaryLoading,
    error: summaryError,
  } = useAnalyticsStore();

  const { projects, fetchProjects } = useProjectStore();

  // Local state
  const [logsInRange, setLogsInRange] = useState<ActivityLog[]>([]);
  const [isExporting, setIsExporting] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // Fetch summary and logs whenever date range shifts
  const loadData = async () => {
    await fetchSummary();
    fetchProjects();
    try {
      const logs = await window.api.activity.list(startDate, endDate);
      setLogsInRange(logs);
    } catch (e) {
      console.error('[Analytics] Failed to fetch logs:', e);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, [startDate, endDate]);

  const showToast = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(null), 3500);
  };

  // --- CHART 1: Project Status Distribution (Donut Chart) ---
  const projectStatusData = useMemo(() => {
    if (!summary) return [];
    return [
      { name: 'Active', value: summary.projectMetrics.active, color: '#6366f1' },
      { name: 'Completed', value: summary.projectMetrics.completed, color: '#10b981' },
      { name: 'On Hold', value: summary.projectMetrics.onHold, color: '#f59e0b' },
    ].filter((d) => d.value > 0);
  }, [summary]);

  // --- CHART 4: Project Tags Popularity (Horizontal Bar Chart) ---
  const projectTagData = useMemo(() => {
    if (!summary || !summary.tagDistribution) return [];
    return Object.entries(summary.tagDistribution)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10); // top 10 tags
  }, [summary]);

  // Handle Export Excel
  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      const result = await exportExcel();
      if (result) {
        showToast('Excel report generated successfully!');
      }
    } catch (e: unknown) {
      console.error(e);
      showToast('Export failed or cancelled');
    } finally {
      setIsExporting(false);
    }
  };

  const handleRefresh = () => {
    loadData();
    showToast('Data refreshed');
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
          <div className="flex items-center gap-3 mb-1 flex-wrap">
            <h1 className="text-3xl font-extrabold tracking-tight text-zinc-100 bg-clip-text text-transparent bg-gradient-to-r from-zinc-100 to-zinc-400">
              Analytics & Heatmap Dashboard
            </h1>
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-semibold text-emerald-400">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
              </span>
              <span>LIVE</span>
            </div>
          </div>
          <p className="text-sm text-zinc-500">
            Real-time activity heatmaps, stack filters, development velocity, and timesheet metrics.
          </p>
        </div>

        {/* Global actions */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleRefresh}
            className="p-2.5 rounded-lg bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.08] text-zinc-400 hover:text-zinc-200 transition"
            title="Refresh statistics"
          >
            <RefreshCw className="w-4.5 h-4.5" />
          </button>

          <button
            onClick={handleExportExcel}
            disabled={isExporting || isSummaryLoading || !summary}
            className="btn-secondary text-xs h-10 px-4 flex items-center gap-2"
            title="Generate a multi-sheet corporate report in Excel"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            <span>{isExporting ? 'Exporting...' : 'Export Excel Report'}</span>
          </button>
        </div>
      </div>

      {/* Range controls */}
      <div className="glass-panel p-4 flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex items-center gap-2.5">
          <span className="text-xs text-zinc-500 font-medium">Filter Period:</span>
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setDates(e.target.value, endDate)}
              className="input-field py-1.5 px-3 text-xs w-36 font-mono cursor-pointer"
            />
            <span className="text-zinc-600 text-xs">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setDates(startDate, e.target.value)}
              className="input-field py-1.5 px-3 text-xs w-36 font-mono cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Flagship Interactive Activity Heatmap with Stack Filtering */}
      <InteractiveActivityHeatmap
        logs={logsInRange}
        projects={projects}
        commits={summary?.devMetrics?.recentCommits || []}
      />

      {/* Main summary errors */}
      {summaryError && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl text-sm flex items-center gap-3 animate-slide-up">
          <AlertTriangle className="w-5 h-5 text-red-400/80 flex-shrink-0" />
          <span>Failed to load summary stats: {summaryError}</span>
        </div>
      )}

      {/* Top Metrics Grid */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 animate-fade-in">
          {/* Projects Card */}
          <div className="glass-card p-5 relative overflow-hidden group">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-zinc-500 font-medium uppercase tracking-wider">
                Projects Summary
              </span>
              <Layout className="w-5 h-5 text-indigo-400" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-zinc-100">{summary.projectMetrics.total}</span>
              <span className="text-xs text-indigo-400 font-medium">registered</span>
            </div>
            <div className="mt-3 pt-3 border-t border-zinc-800 grid grid-cols-3 text-center text-[10px]">
              <div>
                <span className="text-zinc-500 block">Active</span>
                <span className="text-indigo-400 font-semibold">{summary.projectMetrics.active}</span>
              </div>
              <div className="border-x border-zinc-800">
                <span className="text-zinc-500 block">Hosted</span>
                <span className="text-cyan-400 font-semibold">{summary.projectMetrics.hosted}</span>
              </div>
              <div>
                <span className="text-zinc-500 block">Attention</span>
                <span className="text-rose-400 font-semibold">{summary.projectMetrics.attentionRequired}</span>
              </div>
            </div>
          </div>

          {/* Time Card */}
          <div className="glass-card p-5 relative overflow-hidden group">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-zinc-500 font-medium uppercase tracking-wider">
                Worked Hours
              </span>
              <Clock className="w-5 h-5 text-blue-400" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-zinc-100">{summary.teamMetrics.weeklyHours}</span>
              <span className="text-xs text-blue-400 font-medium">hrs this week</span>
            </div>
            <div className="mt-3 pt-3 border-t border-zinc-800 flex items-center justify-between text-[10px] text-zinc-500">
              <span>This Month:</span>
              <span className="text-zinc-300 font-bold font-mono">{summary.teamMetrics.monthlyHours} hrs</span>
            </div>
          </div>

          {/* Code Commits Card */}
          <div className="glass-card p-5 relative overflow-hidden group">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-zinc-500 font-medium uppercase tracking-wider">
                Repository Velocity
              </span>
              <GitBranch className="w-5 h-5 text-purple-400" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-zinc-100">{summary.devMetrics.totalCommits}</span>
              <span className="text-xs text-purple-400 font-medium">total commits</span>
            </div>
            <div className="mt-3 pt-3 border-t border-zinc-800 grid grid-cols-2 text-[10px] text-zinc-500">
              <div className="pr-2 border-r border-zinc-800">
                <span>Doc Coverage:</span>
                <span className="text-zinc-300 block font-semibold">
                  {summary.devMetrics.documentationCoverage}%
                </span>
              </div>
              <div className="pl-2">
                <span>AI Coverage:</span>
                <span className="text-indigo-400 block font-semibold">
                  {summary.devMetrics.aiReportCoverage}%
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Visualizations Grid */}
      {summary && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Chart 1: Project Status Distribution */}
          <div className="glass-panel p-5">
            <div className="flex items-center gap-2 mb-4">
              <Layout className="w-4 h-4 text-zinc-400" />
              <h3 className="text-sm font-semibold text-zinc-300">Project Status Distribution</h3>
            </div>
            <div className="h-64 flex items-center justify-center">
              {projectStatusData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={projectStatusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {projectStatusData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <ChartTooltip
                      contentStyle={{
                        background: 'rgba(10, 10, 15, 0.9)',
                        border: '1px solid rgba(255, 255, 255, 0.08)',
                        borderRadius: '8px',
                      }}
                      itemStyle={{ color: '#d4d4d8', fontSize: '12px' }}
                    />
                    <Legend
                      verticalAlign="bottom"
                      height={36}
                      iconType="circle"
                      formatter={(value, entry: any) => (
                        <span className="text-xs text-zinc-400 font-medium">
                          {value} ({entry.payload.value})
                        </span>
                      )}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <span className="text-xs text-zinc-600">No project status data available</span>
              )}
            </div>
          </div>

          {/* Chart 2: Interactive Productivity & Hours Trend */}
          <InteractiveWorkTimeTrend
            logs={logsInRange}
            startDate={startDate}
            endDate={endDate}
          />

          {/* Visualizations Row 2: Category and Tags */}
          <div className="glass-panel p-5 col-span-1 lg:col-span-2 border-t border-zinc-800 pt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Chart 3: Interactive Category Distribution */}
            <InteractiveCategoryDistribution
              data={summary.categoryDistribution}
              onSelectCategory={(cat) => setSelectedCategory(cat)}
              selectedCategory={selectedCategory}
            />

            {/* Chart 4: Top Project Tags Popularity */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                <h3 className="text-sm font-semibold text-zinc-300">Top Prevalent Project Tags</h3>
              </div>
              <div className="h-64">
                {projectTagData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={projectTagData}
                      layout="vertical"
                      margin={{ top: 10, right: 10, left: 10, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#52525b" strokeOpacity={0.4} horizontal={false} />
                      <XAxis type="number" stroke="#71717a" fontSize={10} tickLine={false} />
                      <YAxis dataKey="name" type="category" stroke="#71717a" fontSize={10} tickLine={false} width={80} />
                      <ChartTooltip
                        contentStyle={{
                          background: 'rgba(10, 10, 15, 0.9)',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                          borderRadius: '8px',
                        }}
                        itemStyle={{ color: '#d4d4d8', fontSize: '12px' }}
                      />
                      <Bar dataKey="value" fill="#6366f1" radius={[0, 4, 4, 0]} barSize={12} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-zinc-600 italic">
                    No project tags cataloged.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Commits Log */}
      <div className="grid grid-cols-1 gap-6">
        <div className="glass-panel p-5 flex flex-col">
          <div className="flex items-center gap-2 mb-4 flex-shrink-0">
            <GitBranch className="w-4.5 h-4.5 text-zinc-400" />
            <h3 className="text-sm font-semibold text-zinc-300">Recent Local Repository Commits</h3>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[350px] space-y-2 pr-1">
            {summary && summary.devMetrics.recentCommits.length > 0 ? (
              summary.devMetrics.recentCommits.map((commit, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-lg bg-zinc-950 border border-zinc-800 flex flex-col gap-1 hover:bg-zinc-900 transition"
                >
                  <div className="flex items-center justify-between text-[10px] text-zinc-500">
                    <span className="px-2 py-0.5 rounded bg-zinc-800 text-indigo-300 font-medium">
                      {commit.projectName}
                    </span>
                    <span className="font-mono text-indigo-400">{commit.hash}</span>
                  </div>

                  <p className="text-xs text-zinc-300 font-medium leading-relaxed">{commit.message}</p>

                  <div className="flex items-center justify-between text-[9px] text-zinc-600 font-mono mt-1 pt-1 border-t border-zinc-800">
                    <span>Author: {commit.author}</span>
                    <span>{new Date(commit.date).toLocaleString()}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-12 text-center text-xs text-zinc-600 italic">
                No git commits detected. Connect a project to a local folder containing a git repository.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
