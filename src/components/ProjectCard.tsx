import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Project, PROJECT_TYPES } from '../types/Project';
import { getHealthStatus, getHealthIcon } from '../types/Health';
import {
  GitBranch,
  Globe,
  FileText,
  Calendar,
  ArrowRight,
  Archive,
} from 'lucide-react';

interface ProjectCardProps {
  project: Project;
  index: number;
}

export default function ProjectCard({ project, index }: ProjectCardProps) {
  const navigate = useNavigate();
  const typeInfo = PROJECT_TYPES.find((t) => t.value === project.type);
  const healthStatus = project.lastHealth ? getHealthStatus(project.lastHealth as any) : null;

  return (
    <button
      onClick={() => navigate(`/project/${project.id}`)}
      className="glass-card p-5 w-full text-left group transition-all duration-300 hover:translate-y-[-2px]"
      style={{ animationDelay: `${index * 50}ms` }}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-semibold text-zinc-100 truncate group-hover:text-indigo-300 transition-colors">
            {project.name}
          </h3>
          <p className="text-xs text-zinc-600 truncate mt-0.5 font-mono">
            {project.folderPath}
          </p>
        </div>
        <ArrowRight className="w-4 h-4 text-zinc-700 group-hover:text-indigo-400 group-hover:translate-x-1 transition-all flex-shrink-0 ml-3 mt-1" />
      </div>

      {/* Badges Row */}
      <div className="flex items-center flex-wrap gap-2 mb-4">
        {/* Archived Badge */}
        {project.archived && (
          <span className="type-badge bg-amber-500/15 text-amber-400 border border-amber-500/25">
            <Archive className="w-3 h-3" /> Archived
          </span>
        )}

        {/* Type Badge */}
        <span className={`type-badge type-${project.type}`}>
          {typeInfo?.icon} {typeInfo?.label}
        </span>

        {/* Category Badge */}
        <span className="type-badge bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
          📁 {project.primaryCategory}
        </span>

        {/* GitHub Badge */}
        {project.isOnGitHub && (
          <span className="type-badge bg-zinc-500/10 text-zinc-400 border border-zinc-500/20">
            <GitBranch className="w-3 h-3" /> GitHub
          </span>
        )}

        {/* Hosted Badge */}
        {project.isHosted && (
          <span className="type-badge bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
            <Globe className="w-3 h-3" /> Hosted
          </span>
        )}

        {/* Health Status */}
        {healthStatus && (
          <span className={`status-badge status-${healthStatus}`}>
            {getHealthIcon(healthStatus)} {healthStatus.charAt(0).toUpperCase() + healthStatus.slice(1)}
          </span>
        )}
      </div>

      {/* Tech Stack */}
      {(project.techStack || []).length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-4">
          {(project.techStack || []).slice(0, 5).map((tech) => (
            <span
              key={tech}
              className="px-2 py-0.5 text-[10px] font-medium rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/10"
            >
              {tech}
            </span>
          ))}
          {(project.techStack || []).length > 5 && (
            <span className="px-2 py-0.5 text-[10px] font-medium rounded-md bg-zinc-500/10 text-zinc-500">
              +{(project.techStack || []).length - 5} more
            </span>
          )}
        </div>
      )}

      {/* Project Tags */}
      {(project.tags || []).length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-4">
          {(project.tags || []).slice(0, 4).map((tag) => (
            <span
              key={tag}
              className="px-2 py-0.5 text-[9px] font-medium rounded bg-zinc-800 text-zinc-400 border border-zinc-700/50"
            >
              #{tag}
            </span>
          ))}
          {(project.tags || []).length > 4 && (
            <span className="px-2 py-0.5 text-[9px] font-medium rounded bg-zinc-800 text-zinc-500">
              +{(project.tags || []).length - 4} more
            </span>
          )}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between text-[11px] text-zinc-600">
        <div className="flex items-center gap-3">
          {(project.documents || []).length > 0 && (
            <span className="flex items-center gap-1">
              <FileText className="w-3 h-3" />
              {(project.documents || []).length} docs
            </span>
          )}
          {(project.githubData as any)?.stars > 0 && (
            <span className="flex items-center gap-1">
              ⭐ {(project.githubData as any).stars}
            </span>
          )}
        </div>
        <span className="flex items-center gap-1">
          <Calendar className="w-3 h-3" />
          {new Date(project.updatedAt).toLocaleDateString()}
        </span>
      </div>
    </button>
  );
}
