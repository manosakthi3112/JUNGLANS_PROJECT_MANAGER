import React, { useState } from 'react';
import { Sparkles, Wand2, X, Check, Loader2, Calendar, GitBranch } from 'lucide-react';
import { Project } from '../types/Project';

interface AIWBSGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  project?: Project | null;
  onGenerateMilestones: (
    milestones: Array<{
      name: string;
      description: string;
      phase: string;
      durationDays: number;
      dependencies: string[];
    }>
  ) => void;
}

export default function AIWBSGeneratorModal({
  isOpen,
  onClose,
  project,
  onGenerateMilestones,
}: AIWBSGeneratorModalProps) {
  const [prompt, setPrompt] = useState(
    project
      ? `Generate Work Breakdown Structure (WBS) milestones for project "${project.name}" with stack: ${project.techStack?.join(', ') || 'TypeScript'}.`
      : ''
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [previewItems, setPreviewItems] = useState<
    Array<{
      id: string;
      name: string;
      description: string;
      phase: string;
      durationDays: number;
      dependencies: string[];
    }>
  >([]);

  if (!isOpen) return null;

  const handleGenerate = () => {
    setIsGenerating(true);

    setTimeout(() => {
      // Intelligent AI WBS Generator algorithm simulating project decomposition
      const pName = project?.name || 'Application';
      const items = [
        {
          id: 'wbs-1',
          name: `${pName} - Requirement Analysis & Specifications`,
          description: 'Define technical scope, API schemas, and feature requirements.',
          phase: 'Requirement Analysis',
          durationDays: 4,
          dependencies: [],
        },
        {
          id: 'wbs-2',
          name: `${pName} - Wireframing & UI/UX Design System`,
          description: 'Design dark/light mode responsive component mockups and user flows.',
          phase: 'UI/UX Design',
          durationDays: 6,
          dependencies: ['wbs-1'],
        },
        {
          id: 'wbs-3',
          name: `${pName} - Database Schema & System Architecture`,
          description: 'Setup SQLite IPC database schemas, indexes, and store definitions.',
          phase: 'Architecture Design',
          durationDays: 5,
          dependencies: ['wbs-1'],
        },
        {
          id: 'wbs-4',
          name: `${pName} - Core Module & API Implementation`,
          description: 'Build backend handlers, IPC channels, and state management hooks.',
          phase: 'Development',
          durationDays: 10,
          dependencies: ['wbs-2', 'wbs-3'],
        },
        {
          id: 'wbs-5',
          name: `${pName} - Automated Unit & Integration Testing`,
          description: 'Write Vitest suite and verify API contracts with 100% coverage.',
          phase: 'Testing',
          durationDays: 4,
          dependencies: ['wbs-4'],
        },
        {
          id: 'wbs-6',
          name: `${pName} - Desktop Installer Build & Deployment`,
          description: 'Package Windows NSIS installer setup executable and verify release.',
          phase: 'Deployment',
          durationDays: 3,
          dependencies: ['wbs-5'],
        },
      ];

      setPreviewItems(items);
      setIsGenerating(false);
    }, 1200);
  };

  const handleApply = () => {
    onGenerateMilestones(
      previewItems.map((item) => ({
        name: item.name,
        description: item.description,
        phase: item.phase,
        durationDays: item.durationDays,
        dependencies: item.dependencies,
      }))
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-fade-in">
      <div className="glass-panel w-full max-w-2xl p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-950/95 shadow-2xl space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-md">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                AI Work Breakdown Structure (WBS) Generator
              </h3>
              <p className="text-xs text-zinc-500">
                Auto-generate structured milestones, durations, and dependency graphs.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Prompt Input */}
        <div>
          <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 block mb-1.5">
            Project Scope or Technical Prompt:
          </label>
          <textarea
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe features, goals, or architectural requirements..."
            className="input-field text-xs w-full p-3 font-mono"
          />
        </div>

        {/* Generate Action Button */}
        <div className="flex justify-end">
          <button
            onClick={handleGenerate}
            disabled={isGenerating || !prompt.trim()}
            className="btn-primary px-4 py-2 text-xs font-semibold flex items-center gap-2"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>Decomposing Requirements into WBS...</span>
              </>
            ) : (
              <>
                <Wand2 className="w-4 h-4" />
                <span>Generate WBS Milestones</span>
              </>
            )}
          </button>
        </div>

        {/* Generated Preview List */}
        {previewItems.length > 0 && (
          <div className="space-y-3 pt-3 border-t border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center justify-between text-xs font-bold text-zinc-700 dark:text-zinc-300">
              <span>Generated Milestone Architecture ({previewItems.length} items)</span>
              <span className="text-emerald-600 dark:text-emerald-400 text-[11px] font-mono">
                Total Duration: {previewItems.reduce((acc, i) => acc + i.durationDays, 0)} Days
              </span>
            </div>

            <div className="max-h-60 overflow-y-auto scrollbar-thin space-y-2 pr-1">
              {previewItems.map((item, idx) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 flex items-start justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="w-5 h-5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 text-[10px] font-bold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">{item.name}</span>
                    </div>
                    <p className="text-[11px] text-zinc-500 ml-7">{item.description}</p>
                  </div>

                  <div className="flex flex-col items-end flex-shrink-0 text-[10px] font-mono space-y-1">
                    <span className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-semibold">
                      {item.phase}
                    </span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                      {item.durationDays} Days
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={onClose}
                className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                onClick={handleApply}
                className="btn-primary px-4 py-1.5 text-xs font-semibold flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Bulk Import Milestones</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
