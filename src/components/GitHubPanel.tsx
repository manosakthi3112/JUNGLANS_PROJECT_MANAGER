import React from 'react';
import { GitHubMetadata } from '../types/GitHub';
import {
  Star,
  GitFork,
  Eye,
  AlertCircle,
  Calendar,
  Code2,
  Shield,
  ExternalLink,
} from 'lucide-react';

interface GitHubPanelProps {
  githubData: GitHubMetadata;
  githubUrl: string;
}

export default function GitHubPanel({ githubData, githubUrl }: GitHubPanelProps) {
  return (
    <div className="space-y-4 animate-fade-in">
      {/* Description */}
      {githubData.description && (
        <p className="text-sm text-zinc-400 leading-relaxed">{githubData.description}</p>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard icon={Star} label="Stars" value={githubData.stars} color="text-amber-400" />
        <StatCard icon={GitFork} label="Forks" value={githubData.forks} color="text-blue-400" />
        <StatCard icon={AlertCircle} label="Issues" value={githubData.openIssues} color="text-orange-400" />
        <StatCard icon={Eye} label="Visibility" value={githubData.visibility} color="text-emerald-400" />
      </div>

      {/* Details */}
      <div className="glass-panel p-4 space-y-3">
        <DetailRow icon={Code2} label="Language" value={githubData.language || 'N/A'} />
        <DetailRow icon={Shield} label="License" value={githubData.license || 'None'} />
        <DetailRow
          icon={Calendar}
          label="Last Push"
          value={new Date(githubData.pushedAt).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          })}
        />
        <DetailRow icon={Code2} label="Default Branch" value={githubData.defaultBranch} />
      </div>

      {/* Topics */}
      {githubData.topics.length > 0 && (
        <div>
          <p className="text-xs font-medium text-zinc-500 mb-2">Topics</p>
          <div className="flex flex-wrap gap-1.5">
            {githubData.topics.map((topic) => (
              <span
                key={topic}
                className="px-2 py-0.5 text-[11px] font-medium rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/15"
              >
                {topic}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Open on GitHub */}
      <a
        href={githubUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="btn-secondary text-sm w-full"
      >
        <ExternalLink className="w-4 h-4" />
        Open on GitHub
      </a>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: any;
  label: string;
  value: number | string;
  color: string;
}) {
  return (
    <div className="glass-panel p-3 text-center">
      <Icon className={`w-4 h-4 mx-auto mb-1.5 ${color}`} />
      <p className="text-lg font-bold text-zinc-200">{value}</p>
      <p className="text-[10px] text-zinc-600 font-medium uppercase tracking-wider">{label}</p>
    </div>
  );
}

function DetailRow({
  icon: Icon,
  label,
  value,
}: {
  icon: any;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2 text-zinc-500">
        <Icon className="w-3.5 h-3.5" />
        <span className="text-xs font-medium">{label}</span>
      </div>
      <span className="text-xs text-zinc-300 font-medium">{value}</span>
    </div>
  );
}
