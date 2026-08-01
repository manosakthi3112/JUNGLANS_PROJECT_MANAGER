import React, { useState, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import GlobalSearch from './components/GlobalSearch';
import ErrorBoundary from './components/ErrorBoundary';
import Dashboard from './pages/Dashboard';
import AddProject from './pages/AddProject';
import ProjectDetail from './pages/ProjectDetail';
import ActivityLog from './pages/ActivityLog';
import AnalyticsDashboard from './pages/AnalyticsDashboard';
import Timeline from './pages/Timeline';
import Explorer from './pages/Explorer';
import Documentation from './pages/Documentation';
import Settings from './pages/Settings';
import GitHubIntegration from './pages/GitHubIntegration';
import Notifications from './pages/Notifications';
import KanbanBoard from './pages/KanbanBoard';
import { useNotificationStore } from './store/notificationStore';
import { useSettingsStore } from './store/settingsStore';
import { X, Bell, Github, Server, FolderOpen, User } from 'lucide-react';

function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { activeToasts, dismissToast, addNotificationReceived } = useNotificationStore();

  const { githubToken } = useSettingsStore();

  useEffect(() => {
    // Sync GitHub token from persisted store to backend on app load
    if (githubToken) {
      window.api.github.setToken(githubToken);
    }
  }, [githubToken]);

  useEffect(() => {
    // Bind global real-time notifications listener
    window.api.notification.onNotificationReceived((notif) => {
      addNotificationReceived(notif);
    });

    return () => {
      window.api.notification.removeNotificationListener();
    };
  }, [addNotificationReceived]);

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'github':
        return <Github className="w-4 h-4 text-purple-400" />;
      case 'system':
        return <Server className="w-4 h-4 text-emerald-400" />;
      case 'project':
        return <FolderOpen className="w-4 h-4 text-blue-400" />;
      case 'user':
        return <User className="w-4 h-4 text-amber-400" />;
      default:
        return <Bell className="w-4 h-4 text-indigo-400" />;
    }
  };

  const getPriorityBorder = (priority: string) => {
    switch (priority) {
      case 'critical':
        return 'border-l-red-500 bg-red-500/[0.02]';
      case 'high':
        return 'border-l-amber-500 bg-amber-500/[0.02]';
      case 'medium':
        return 'border-l-yellow-500 bg-yellow-500/[0.01]';
      default:
        return 'border-l-blue-500 bg-blue-500/[0.01]';
    }
  };

  return (
    <div className="flex h-screen overflow-hidden">
      <GlobalSearch />
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="animate-fade-in" key={location.pathname}>
          <ErrorBoundary>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/add" element={<AddProject />} />
            <Route path="/project/:id" element={<ProjectDetail />} />
            <Route path="/activity" element={<ActivityLog />} />
            <Route path="/analytics" element={<AnalyticsDashboard />} />
            <Route path="/timeline" element={<Timeline />} />
            <Route path="/explorer" element={<Explorer />} />
            <Route path="/docs" element={<Documentation />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/github" element={<GitHubIntegration />} />
            <Route path="/kanban" element={<KanbanBoard />} />
            <Route path="/notifications" element={<Notifications />} />
          </Routes>
          </ErrorBoundary>
        </div>
      </main>

      {/* Global Real-time Toast Notifications Stack */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 w-80 sm:w-96 no-drag pointer-events-none">
        {activeToasts.map((toast) => (
          <div
            key={toast.id}
            onClick={() => {
              navigate('/timeline');
              dismissToast(toast.id);
            }}
            className={`pointer-events-auto cursor-pointer glass-card border border-white/[0.08] border-l-4 p-4 rounded-xl shadow-2xl flex gap-3.5 items-start animate-scale-in hover:scale-[1.02] transition-all duration-200 ${getPriorityBorder(
              toast.notification.priority
            )}`}
          >
            {/* Category Icon */}
            <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-white/[0.03] border border-white/[0.06] flex items-center justify-center mt-0.5 shadow-inner">
              {getCategoryIcon(toast.notification.category)}
            </div>

            {/* Content info */}
            <div className="flex-1 min-w-0 space-y-0.5">
              <div className="flex items-center gap-1.5">
                <h5 className="text-xs font-bold text-zinc-200 truncate">
                  {toast.notification.title}
                </h5>
                <span className="text-[8px] font-extrabold uppercase px-1 py-0.2 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/10">
                  {toast.notification.priority}
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 leading-normal line-clamp-2">
                {toast.notification.message}
              </p>
            </div>

            {/* Dismiss X Button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                dismissToast(toast.id);
              }}
              className="flex-shrink-0 p-1 hover:bg-white/[0.05] rounded text-zinc-500 hover:text-zinc-300 transition"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <AppLayout />
    </Router>
  );
}
