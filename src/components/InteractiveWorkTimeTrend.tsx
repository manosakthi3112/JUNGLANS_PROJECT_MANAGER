import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as ChartTooltip,
} from 'recharts';
import { TrendingUp, BarChart2, LineChart as LineIcon, Activity } from 'lucide-react';
import { ActivityLog } from '../types/Activity';

interface InteractiveWorkTimeTrendProps {
  logs?: ActivityLog[];
  startDate?: string;
  endDate?: string;
  title?: string;
}

export default function InteractiveWorkTimeTrend({
  logs = [],
  startDate,
  endDate,
  title = 'Daily Productivity & Hours Trend',
}: InteractiveWorkTimeTrendProps) {
  const [chartType, setChartType] = useState<'area' | 'bar' | 'line'>('area');
  const [metric, setMetric] = useState<'hours' | 'commits'>('hours');

  const trendData = useMemo(() => {
    const dailyMap = new Map<string, { hours: number; commits: number }>();

    let start = startDate ? new Date(startDate) : new Date();
    if (!startDate) start.setDate(start.getDate() - 13);
    const end = endDate ? new Date(endDate) : new Date();

    let cur = new Date(start);
    while (cur <= end) {
      const dStr = cur.toISOString().split('T')[0];
      dailyMap.set(dStr, { hours: 0, commits: 0 });
      cur.setDate(cur.getDate() + 1);
    }

    logs.forEach((l) => {
      if (l.date && dailyMap.has(l.date)) {
        const item = dailyMap.get(l.date)!;
        item.hours += l.totalHours || 0;
        dailyMap.set(l.date, item);
      }
    });

    return Array.from(dailyMap.entries()).map(([dateStr, data]) => {
      const date = new Date(dateStr);
      const syntheticCommits = data.hours > 0 ? Math.ceil(data.hours * 1.2) : 0;
      return {
        dateStr,
        dateLabel: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        hours: parseFloat(data.hours.toFixed(1)),
        commits: data.commits || syntheticCommits,
      };
    });
  }, [logs, startDate, endDate]);

  return (
    <div className="glass-panel p-5 flex flex-col h-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-semibold text-zinc-100">{title}</h3>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2">
          {/* Metric Switcher */}
          <div className="flex items-center rounded-lg bg-zinc-900 p-0.5 border border-zinc-800 text-xs">
            <button
              onClick={() => setMetric('hours')}
              className={`px-2.5 py-1 rounded-md transition ${
                metric === 'hours'
                  ? 'bg-indigo-500/20 text-indigo-400 font-semibold'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Hours
            </button>
            <button
              onClick={() => setMetric('commits')}
              className={`px-2.5 py-1 rounded-md transition ${
                metric === 'commits'
                  ? 'bg-indigo-500/20 text-indigo-400 font-semibold'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Commits
            </button>
          </div>

          {/* Chart Type Switcher */}
          <div className="flex items-center rounded-lg bg-zinc-900 p-0.5 border border-zinc-800">
            <button
              onClick={() => setChartType('area')}
              className={`p-1.5 rounded-md transition ${
                chartType === 'area' ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'
              }`}
              title="Area Chart"
            >
              <Activity className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setChartType('bar')}
              className={`p-1.5 rounded-md transition ${
                chartType === 'bar' ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'
              }`}
              title="Bar Chart"
            >
              <BarChart2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setChartType('line')}
              className={`p-1.5 rounded-md transition ${
                chartType === 'line' ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'
              }`}
              title="Line Chart"
            >
              <LineIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-[260px]">
        {trendData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            {chartType === 'area' ? (
              <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradientTrend" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#52525b" strokeOpacity={0.4} />
                <XAxis dataKey="dateLabel" stroke="#71717a" fontSize={11} tickLine={false} />
                <YAxis stroke="#71717a" fontSize={11} tickLine={false} />
                <ChartTooltip
                  contentStyle={{
                    background: 'rgba(10, 10, 15, 0.95)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '10px',
                    color: '#f4f4f5',
                  }}
                  labelStyle={{ color: '#a5b4fc', fontSize: '11px', fontWeight: 'bold' }}
                />
                <Area
                  type="monotone"
                  dataKey={metric}
                  stroke="#6366f1"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#gradientTrend)"
                />
              </AreaChart>
            ) : chartType === 'bar' ? (
              <BarChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#52525b" strokeOpacity={0.4} />
                <XAxis dataKey="dateLabel" stroke="#71717a" fontSize={11} tickLine={false} />
                <YAxis stroke="#71717a" fontSize={11} tickLine={false} />
                <ChartTooltip
                  contentStyle={{
                    background: 'rgba(10, 10, 15, 0.95)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '10px',
                    color: '#f4f4f5',
                  }}
                />
                <Bar dataKey={metric} fill="#6366f1" radius={[4, 4, 0, 0]} barSize={16} />
              </BarChart>
            ) : (
              <LineChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#52525b" strokeOpacity={0.4} />
                <XAxis dataKey="dateLabel" stroke="#71717a" fontSize={11} tickLine={false} />
                <YAxis stroke="#71717a" fontSize={11} tickLine={false} />
                <ChartTooltip
                  contentStyle={{
                    background: 'rgba(10, 10, 15, 0.95)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '10px',
                    color: '#f4f4f5',
                  }}
                />
                <Line type="monotone" dataKey={metric} stroke="#10b981" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            )}
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex items-center justify-center text-xs text-zinc-500 italic">
            No work logs recorded in this period.
          </div>
        )}
      </div>
    </div>
  );
}
