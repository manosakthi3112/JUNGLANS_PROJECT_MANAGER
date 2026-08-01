import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProjectStore } from '../store/projectStore';
import { ProjectCreatePayload, PROJECT_TYPES, ProjectType, PRIMARY_CATEGORIES, PREDEFINED_TAGS } from '../types/Project';
import type { ProjectTemplate } from '../../electron.d';
import {
  FolderOpen,
  FilePlus,
  GitBranch,
  Globe,
  ChevronDown,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  BookTemplate,
} from 'lucide-react';

export default function AddProject() {
  const navigate = useNavigate();
  const { createProject, isLoading } = useProjectStore();
  const [templates, setTemplates] = useState<ProjectTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [showTemplatePicker, setShowTemplatePicker] = useState(false);

  useEffect(() => {
    window.api.template.list().then(setTemplates).catch(() => {});
  }, []);

  const [name, setName] = useState('');
  const [folderPath, setFolderPath] = useState('');
  const [type, setType] = useState<ProjectType>('webapp');
  const [primaryCategory, setPrimaryCategory] = useState('Web Application');
  const [tags, setTags] = useState<string[]>([]);
  const [customTagInput, setCustomTagInput] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [isHosted, setIsHosted] = useState(false);
  const [hostedUrl, setHostedUrl] = useState('');
  const [documents, setDocuments] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleToggleTag = (tag: string) => {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleAddCustomTag = () => {
    const trimmed = customTagInput.trim();
    if (trimmed && !tags.includes(trimmed)) {
      setTags((prev) => [...prev, trimmed]);
      setCustomTagInput('');
    }
  };

  const handleSelectFolder = async () => {
    try {
      const path = await window.api.dialog.selectFolder();
      if (path) {
        setFolderPath(path);
        // Auto-fill name from folder name if empty
        if (!name) {
          const folderName = path.split(/[/\\]/).pop() || '';
          setName(folderName.replace(/[-_]/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()));
        }
      }
    } catch (e) {
      console.error('Folder selection failed:', e);
    }
  };

  const handleSelectDocuments = async () => {
    try {
      const files = await window.api.dialog.selectFiles();
      if (files) {
        setDocuments((prev) => [...new Set([...prev, ...files])]);
      }
    } catch (e) {
      console.error('File selection failed:', e);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Project name is required');
      return;
    }
    if (!folderPath.trim()) {
      setError('Project folder is required');
      return;
    }

    try {
      const payload: ProjectCreatePayload = {
        name: name.trim(),
        folderPath: folderPath.trim(),
        type,
        primaryCategory,
        tags: tags.length > 0 ? tags : undefined,
        githubUrl: githubUrl.trim() || undefined,
        isHosted,
        hostedUrl: isHosted ? hostedUrl.trim() : undefined,
        status: 'active',
        documents: documents.length > 0 ? documents : undefined,
      };

      const project = await createProject(payload);
      setSuccess(true);
      setTimeout(() => {
        navigate(`/project/${project.id}`);
      }, 1000);
    } catch (err: unknown) {
      setError((err as Error).message);
    }
  };

  if (success) {
    return (
      <div className="flex items-center justify-center h-full animate-scale-in">
        <div className="text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto mb-4 glow-emerald">
            <CheckCircle2 className="w-8 h-8 text-emerald-400" />
          </div>
          <h2 className="text-lg font-semibold text-zinc-200 mb-1">Project Created!</h2>
          <p className="text-sm text-zinc-500">Redirecting to project details...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-2xl">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => navigate('/')}
          className="btn-ghost text-xs mb-4"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Dashboard
        </button>
        <h1 className="text-2xl font-bold text-zinc-100 mb-1">Add New Project</h1>
        <p className="text-sm text-zinc-600">
          Register a project to start tracking, analyzing, and documenting it.
        </p>
      </div>

      {/* Template Picker */}
      {templates.length > 0 && (
        <div className="mb-6">
          <button
            type="button"
            onClick={() => setShowTemplatePicker(!showTemplatePicker)}
            className="flex items-center gap-2 text-xs text-zinc-500 hover:text-zinc-300 transition mb-3"
          >
            <BookTemplate className="w-3.5 h-3.5" />
            {showTemplatePicker ? 'Hide Templates' : `Start from Template (${templates.length} available)`}
            <ChevronDown className={`w-3 h-3 transition ${showTemplatePicker ? 'rotate-180' : ''}`} />
          </button>

          {showTemplatePicker && (
            <div className="glass-panel p-3 rounded-xl animate-slide-up">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {templates.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setSelectedTemplateId(t.id);
                      setName(t.name);
                      setType(t.type as ProjectType);
                      setPrimaryCategory(t.primaryCategory);
                      setTags(t.tags);
                      setShowTemplatePicker(false);
                    }}
                    className={`text-left p-3 rounded-lg border transition ${
                      selectedTemplateId === t.id
                        ? 'bg-indigo-500/10 border-indigo-500/30 text-zinc-200'
                        : 'bg-white/[0.02] border-white/[0.06] text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-300'
                    }`}
                  >
                    <p className="text-xs font-semibold">{t.name}</p>
                    {t.description && (
                      <p className="text-[10px] text-zinc-600 mt-0.5 line-clamp-2">{t.description}</p>
                    )}
                    <div className="flex items-center gap-1 mt-1.5">
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-500">{t.type}</span>
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-500">{t.primaryCategory}</span>
                    </div>
                  </button>
                ))}
              </div>
              {selectedTemplateId && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTemplateId('');
                    setName('');
                    setType('webapp');
                    setPrimaryCategory('Web Application');
                    setTags([]);
                  }}
                  className="mt-2 text-[10px] text-zinc-600 hover:text-zinc-400"
                >
                  Clear template selection
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Project Name */}
        <div>
          <label className="input-label">
            Project Name <span className="text-red-400">*</span>
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="My Awesome Project"
            className="input-field"
            maxLength={100}
          />
        </div>

        {/* Folder Path */}
        <div>
          <label className="input-label">
            Project Folder <span className="text-red-400">*</span>
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={folderPath}
              onChange={(e) => setFolderPath(e.target.value)}
              placeholder="C:\Projects\my-project"
              className="input-field flex-1 font-mono text-xs"
              readOnly
            />
            <button type="button" onClick={handleSelectFolder} className="btn-secondary text-sm flex-shrink-0">
              <FolderOpen className="w-4 h-4" />
              Browse
            </button>
          </div>
        </div>

        {/* Project Type */}
        <div>
          <label className="input-label">
            Project Type <span className="text-red-400">*</span>
          </label>
          <div className="grid grid-cols-5 gap-2">
            {PROJECT_TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setType(t.value)}
                className={`p-3 rounded-lg text-center transition-all ${
                  type === t.value
                    ? 'bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 shadow-lg shadow-indigo-500/10'
                    : 'bg-white/[0.02] border border-white/[0.05] text-zinc-500 hover:bg-white/[0.05] hover:text-zinc-400'
                }`}
              >
                <span className="text-xl block mb-1">{t.icon}</span>
                <span className="text-[10px] font-medium">{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Primary Category */}
        <div>
          <label className="input-label">
            Primary Category <span className="text-red-400">*</span>
          </label>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5">
            {PRIMARY_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setPrimaryCategory(cat)}
                className={`p-3 rounded-xl border text-xs font-semibold transition text-center ${
                  primaryCategory === cat
                    ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-400 shadow-md shadow-indigo-500/5'
                    : 'bg-white/[0.01] border-white/[0.05] text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Tags */}
        <div>
          <label className="input-label flex items-center justify-between">
            <span>Tags</span>
            <span className="text-[10px] text-zinc-500 italic">Optional</span>
          </label>
          
          {/* Custom tag input */}
          <div className="flex gap-2 mb-3">
            <input
              type="text"
              placeholder="Add custom tag (e.g., Electron)"
              value={customTagInput}
              onChange={(e) => setCustomTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCustomTag();
                }
              }}
              className="input-field py-2 text-xs flex-1"
            />
            <button
              type="button"
              onClick={handleAddCustomTag}
              className="btn-secondary py-2 px-3 text-xs"
            >
              Add Tag
            </button>
          </div>

          {/* Active Tags list */}
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-4 p-3 bg-white/[0.01] border border-white/[0.04] rounded-xl">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-1 text-xs font-medium rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center gap-1.5 animate-scale-in"
                >
                  <span>{tag}</span>
                  <button
                    type="button"
                    onClick={() => handleToggleTag(tag)}
                    className="text-indigo-400 hover:text-red-400 transition"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Grouped Predefined tags */}
          <div className="space-y-3 p-4 bg-[#0a0a0f]/50 border border-white/[0.04] rounded-xl max-h-60 overflow-y-auto">
            {Object.entries(PREDEFINED_TAGS).map(([group, list]) => (
              <div key={group}>
                <span className="text-[9px] uppercase font-bold tracking-wider text-zinc-500 block mb-1.5">
                  {group}
                </span>
                <div className="flex flex-wrap gap-1.5 mb-2 last:mb-0">
                  {list.map((tag) => {
                    const isSelected = tags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => handleToggleTag(tag)}
                        className={`px-2 py-0.5 text-[10px] font-medium rounded transition ${
                          isSelected
                            ? 'bg-indigo-500/25 border border-indigo-500/40 text-indigo-400 font-semibold'
                            : 'bg-white/[0.02] border border-white/[0.05] text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-200'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* GitHub URL */}
        <div>
          <label className="input-label flex items-center gap-2">
            <GitBranch className="w-3.5 h-3.5" />
            GitHub URL
          </label>
          <input
            type="text"
            value={githubUrl}
            onChange={(e) => setGithubUrl(e.target.value)}
            placeholder="https://github.com/user/repo"
            className="input-field"
          />
        </div>

        {/* Is Hosted */}
        <div className="glass-panel p-4 space-y-4">
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm font-medium text-zinc-400">
              <Globe className="w-4 h-4" />
              Is this project hosted?
            </label>
            <button
              type="button"
              onClick={() => setIsHosted(!isHosted)}
              className={`w-11 h-6 rounded-full transition-all relative ${
                isHosted
                  ? 'bg-indigo-600'
                  : 'bg-zinc-700'
              }`}
            >
              <span
                className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all shadow-sm ${
                  isHosted ? 'left-6' : 'left-1'
                }`}
              />
            </button>
          </div>

          {isHosted && (
            <div className="animate-slide-up">
              <label className="input-label">Hosted URL</label>
              <input
                type="text"
                value={hostedUrl}
                onChange={(e) => setHostedUrl(e.target.value)}
                placeholder="https://myapp.vercel.app"
                className="input-field"
              />
            </div>
          )}
        </div>

        {/* Documents */}
        <div>
          <label className="input-label">Documents (optional)</label>
          <button
            type="button"
            onClick={handleSelectDocuments}
            className="btn-secondary text-sm w-full mb-2"
          >
            <FilePlus className="w-4 h-4" />
            Select Documents (.pdf, .md, .docx, .txt)
          </button>
          {documents.length > 0 && (
            <div className="space-y-1">
              {documents.map((doc, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-2 rounded bg-white/[0.02] border border-white/[0.04] text-xs"
                >
                  <span className="text-zinc-400 truncate font-mono">{doc}</span>
                  <button
                    type="button"
                    onClick={() => setDocuments((prev) => prev.filter((_, j) => j !== i))}
                    className="text-zinc-600 hover:text-red-400 text-[10px] flex-shrink-0 ml-2"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 text-sm text-red-400 animate-slide-up">
            {error}
          </div>
        )}

        {/* Submit */}
        <button type="submit" disabled={isLoading} className="btn-primary text-sm w-full">
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <FilePlus className="w-4 h-4" />
          )}
          {isLoading ? 'Creating...' : 'Create Project'}
        </button>
      </form>
    </div>
  );
}
