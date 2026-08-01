import React, { useState } from 'react';
import { useHealthStore } from '../store/healthStore';
import { getHealthStatus, getHealthIcon, getHealthColor } from '../types/Health';
import {
  Activity,
  Shield,
  Clock,
  BarChart3,
  RefreshCw,
  Globe,
  TrendingUp,
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Area, AreaChart } from 'recharts';

interface HealthPanelProps {
  projectId: string;
  hostedUrl: string;
  lastHealth: any;
}

export default function HealthPanel({ projectId, hostedUrl, lastHealth }: HealthPanelProps) {
  const { checkHealth, isChecking, healthLogs, fetchHealthLogs } = useHealthStore();
  const [localHealth, setLocalHealth] = useState(lastHealth);
  const isLoading = isChecking[projectId] || false;

  const handleCheck = async () => {
    try {
      const result = await checkHealth(hostedUrl, projectId);
      setLocalHealth(result);
      fetchHealthLogs(projectId);
    } catch (e) {
      // Error handled by store
    }
  };

  React.useEffect(() => {
    fetchHealthLogs(projectId);
  }, [projectId]);

  const status = localHealth ? getHealthStatus(localHealth) : 'unknown';
  const logs = healthLogs[projectId] || [];

  const chartData = logs
    .slice(0, 20)
    .reverse()
    .map((log) => ({
      time: new Date(log.checkedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      responseTime: log.responseTime,
      isUp: log.isUp ? 1 : 0,
    }));

  return (
    <div className="space-y-4 animate-fade-in">
      {/* URL */}
      <div className="flex items-center gap-2 text-sm">
        <Globe className="w-4 h-4 text-zinc-500" />
        <a
          href={hostedUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-indigo-400 hover:text-indigo-300 truncate transition-colors"
        >
          {hostedUrl}
        </a>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="glass-panel p-3 text-center">
          <Activity className={`w-4 h-4 mx-auto mb-1.5 ${getHealthColor(status)}`} />
          <p className={`text-lg font-bold ${getHealthColor(status)}`}>
            {getHealthIcon(status)} {status.charAt(0).toUpperCase() + status.slice(1)}
          </p>
          <p className="text-[10px] text-zinc-600 font-medium uppercase tracking-wider">Status</p>
        </div>

        <div className="glass-panel p-3 text-center">
          <Clock className="w-4 h-4 mx-auto mb-1.5 text-blue-400" />
          <p className="text-lg font-bold text-zinc-200">
            {localHealth?.responseTime || '—'}
            <span className="text-xs text-zinc-500 ml-0.5">ms</span>
          </p>
          <p className="text-[10px] text-zinc-600 font-medium uppercase tracking-wider">
            Response
          </p>
        </div>

        <div className="glass-panel p-3 text-center">
          <BarChart3 className="w-4 h-4 mx-auto mb-1.5 text-purple-400" />
          <p className="text-lg font-bold text-zinc-200">
            {localHealth?.statusCode || '—'}
          </p>
          <p className="text-[10px] text-zinc-600 font-medium uppercase tracking-wider">
            HTTP Code
          </p>
        </div>

        <div className="glass-panel p-3 text-center">
          <Shield className={`w-4 h-4 mx-auto mb-1.5 ${localHealth?.sslValid ? 'text-emerald-400' : 'text-red-400'}`} />
          <p className={`text-lg font-bold ${localHealth?.sslValid ? 'text-emerald-400' : 'text-red-400'}`}>
            {localHealth?.sslValid ? '✓ Valid' : '✗ Invalid'}
          </p>
          <p className="text-[10px] text-zinc-600 font-medium uppercase tracking-wider">SSL</p>
        </div>
      </div>

      {/* Check Button */}
      <button onClick={handleCheck} disabled={isLoading} className="btn-primary text-sm w-full">
        <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        {isLoading ? 'Checking...' : 'Check Health'}
      </button>

      {/* Response Time Chart */}
      {chartData.length > 1 && (
        <div className="glass-panel p-4">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-4 h-4 text-indigo-400" />
            <span className="text-xs font-medium text-zinc-400">Response Time History</span>
          </div>
          <ResponsiveContainer width="100%" height={160}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="responseGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#818cf8" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#818cf8" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="time"
                tick={{ fill: '#52525b', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: '#52525b', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                width={40}
              />
              <Tooltip
                contentStyle={{
                  background: 'rgba(15, 15, 25, 0.9)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: '#e4e4e7',
                }}
              />
              <Area
                type="monotone"
                dataKey="responseTime"
                stroke="#818cf8"
                strokeWidth={2}
                fill="url(#responseGradient)"
                dot={{ fill: '#818cf8', r: 3, strokeWidth: 0 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
