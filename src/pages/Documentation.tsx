import React from 'react';
import { BookOpen, FileText, Settings, Rocket, PlusCircle } from 'lucide-react';

export default function Documentation() {
  return (
    <div className="p-8 max-w-4xl mx-auto animate-fade-in">
      <div className="flex items-center gap-3 mb-8">
        <BookOpen className="w-8 h-8 text-emerald-500" />
        <h1 className="text-3xl font-bold text-zinc-800 dark:text-zinc-100">Documentation</h1>
      </div>

      <div className="space-y-8">
        {/* Section 1 */}
        <section className="glass-panel p-6 rounded-xl">
          <div className="flex items-center gap-2 mb-4">
            <Rocket className="w-5 h-5 text-indigo-500" />
            <h2 className="text-xl font-semibold text-zinc-800 dark:text-zinc-200">Getting Started</h2>
          </div>
          <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed mb-4">
            Welcome to Junglans Project Manager. This application helps you organize local repositories, track milestones, monitor project health, and auto-generate comprehensive documentation using AI.
          </p>
          <ul className="list-disc pl-5 text-sm text-zinc-600 dark:text-zinc-400 space-y-2">
            <li>Navigate using the sidebar to view your Dashboard, Activity Logs, Analytics, and Timelines.</li>
            <li>Dark mode can be toggled using the sun/moon icon at the top left of the sidebar.</li>
          </ul>
        </section>

        {/* Section 2 */}
        <section className="glass-panel p-6 rounded-xl">
          <div className="flex items-center gap-2 mb-4">
            <PlusCircle className="w-5 h-5 text-emerald-500" />
            <h2 className="text-xl font-semibold text-zinc-800 dark:text-zinc-200">Adding a Project</h2>
          </div>
          <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed mb-4">
            To start tracking a project, click <strong>Add Project</strong> in the sidebar. You will need to:
          </p>
          <ul className="list-disc pl-5 text-sm text-zinc-600 dark:text-zinc-400 space-y-2">
            <li>Select the local folder containing your project source code.</li>
            <li>Provide a name, select a project type (Web App, Desktop, etc.).</li>
            <li>Optionally link a GitHub repository or live hosted URL to track health metrics.</li>
          </ul>
        </section>

        {/* Section 3 */}
        <section className="glass-panel p-6 rounded-xl">
          <div className="flex items-center gap-2 mb-4">
            <Settings className="w-5 h-5 text-amber-500" />
            <h2 className="text-xl font-semibold text-zinc-800 dark:text-zinc-200">Configuring AI Reports</h2>
          </div>
          <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed mb-4">
            Junglans can read your local codebase and generate comprehensive architectural reports. To enable this, you must configure an AI provider:
          </p>
          <ul className="list-disc pl-5 text-sm text-zinc-600 dark:text-zinc-400 space-y-2">
            <li>Go to the <strong>Settings</strong> page.</li>
            <li>Enter a valid <strong>Gemini API Key</strong> or an <strong>OpenRouter API Key</strong>.</li>
            <li>Your keys are securely stored in your local application data and are never sent anywhere except directly to the AI provider.</li>
            <li>Once configured, open a project from your dashboard and use the <strong>AI Reports</strong> panel to generate documentation.</li>
          </ul>
        </section>

        {/* Section 4 */}
        <section className="glass-panel p-6 rounded-xl">
          <div className="flex items-center gap-2 mb-4">
            <FileText className="w-5 h-5 text-blue-500" />
            <h2 className="text-xl font-semibold text-zinc-800 dark:text-zinc-200">Project Explorer</h2>
          </div>
          <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed mb-4">
            The <strong>Project Explorer</strong> allows you to browse all Markdown documentation generated for your projects. You can export these reports or copy their contents to use them for reference or share them.
          </p>
        </section>
      </div>
    </div>
  );
}
