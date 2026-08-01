import React, { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProjectStore } from '../store/projectStore';
import ProjectCard from '../components/ProjectCard';
import { PRIMARY_CATEGORIES } from '../types/Project';
import {
  Search,
  PlusCircle,
  FolderOpen,
  LayoutGrid,
  Archive,
  Command,
} from 'lucide-react';

export default function Dashboard() {
  const navigate = useNavigate();
  const {
    projects,
    isLoading,
    searchQuery,
    filterType,
    showArchived,
    setSearchQuery,
    setFilterType,
    setShowArchived,
    fetchProjects,
  } = useProjectStore();

  useEffect(() => {
    fetchProjects(showArchived);
  }, [showArchived]);

  const filteredProjects = useMemo(() => {
    let result = projects;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.name?.toLowerCase().includes(q) ||
          p.folderPath?.toLowerCase().includes(q) ||
          p.techStack?.some((t) => t.toLowerCase().includes(q)) ||
          p.primaryCategory?.toLowerCase().includes(q) ||
          p.tags?.some((t) => t.toLowerCase().includes(q))
      );
    }

    if (filterType) {
      result = result.filter((p) => p.primaryCategory === filterType);
    }

    if (!showArchived) {
      result = result.filter((p) => !p.archived);
    }

    return result;
  }, [projects, searchQuery, filterType, showArchived]);

  return (
    <div className="p-6 lg:p-8 max-w-6xl">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-1">
          <LayoutGrid className="w-5 h-5 text-indigo-500" />
          <h1 className="text-2xl font-bold text-zinc-100">Junglans Project Manager</h1>
        </div>
        <p className="text-xs text-zinc-500 ml-8 italic mb-2">
          "Manage, Analyze, Track, and Document Projects Intelligently"
        </p>
        <p className="text-xs text-zinc-600 ml-8 font-medium">
          {projects.length} project{projects.length !== 1 ? 's' : ''} registered
        </p>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-md mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
        <input
          type="text"
          placeholder="Search projects..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="input-field pl-10 pr-12"
        />
        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 text-[9px] text-zinc-600 font-mono">
          <Command className="w-2.5 h-2.5" />K
        </div>
      </div>

      {/* Filter & Archive Bar */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-thin">
          <button
            onClick={() => setFilterType(null)}
            className={`px-3 py-2 text-xs font-semibold rounded-lg transition-all flex-shrink-0 ${
              !filterType
                ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/20'
                : 'text-zinc-500 hover:text-zinc-400 hover:bg-white/[0.03]'
            }`}
          >
            All
          </button>
          {PRIMARY_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setFilterType(filterType === cat ? null : cat)}
              className={`px-3 py-2 text-xs font-semibold rounded-lg transition-all flex-shrink-0 ${
                filterType === cat
                  ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/20'
                  : 'text-zinc-500 hover:text-zinc-400 hover:bg-white/[0.03]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <button
          onClick={() => setShowArchived(!showArchived)}
          className={`px-3 py-2 text-xs font-semibold rounded-lg transition-all flex-shrink-0 flex items-center gap-1.5 ${
            showArchived
              ? 'bg-amber-500/15 text-amber-400 border border-amber-500/20'
              : 'text-zinc-500 hover:text-zinc-400 hover:bg-white/[0.03]'
          }`}
        >
          <Archive className="w-3.5 h-3.5" />
          {showArchived ? 'All Projects' : 'Show Archived'}
        </button>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="glass-card p-5">
              <div className="skeleton h-5 w-3/4 mb-3" />
              <div className="skeleton h-3 w-1/2 mb-4" />
              <div className="flex gap-2 mb-4">
                <div className="skeleton h-5 w-16 rounded-full" />
                <div className="skeleton h-5 w-14 rounded-full" />
              </div>
              <div className="skeleton h-3 w-1/3" />
            </div>
          ))}
        </div>
      ) : filteredProjects.length === 0 ? (
        <EmptyState
          hasProjects={projects.length > 0}
          onAddProject={() => navigate('/add')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredProjects.map((project, i) => (
            <ProjectCard key={project.id} project={project} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}

function EmptyState({
  hasProjects,
  onAddProject,
}: {
  hasProjects: boolean;
  onAddProject: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-20 animate-fade-in">
      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center mb-5 glow-indigo">
        {hasProjects ? (
          <Search className="w-7 h-7 text-indigo-400" />
        ) : (
          <FolderOpen className="w-7 h-7 text-indigo-400" />
        )}
      </div>
      <h2 className="text-lg font-semibold text-zinc-300 mb-1.5">
        {hasProjects ? 'No matching projects' : 'No projects yet'}
      </h2>
      <p className="text-sm text-zinc-600 mb-6 max-w-sm text-center text-balance">
        {hasProjects
          ? 'Try adjusting your search or filter criteria.'
          : 'Start by adding your first project to catalog and analyze your software.'}
      </p>
      {!hasProjects && (
        <button onClick={onAddProject} className="btn-primary">
          <PlusCircle className="w-4 h-4" />
          Add Your First Project
        </button>
      )}
    </div>
  );
}
