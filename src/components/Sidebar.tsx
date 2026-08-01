import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  FolderKanban,
  Settings,
  Sparkles,
  Calendar,
  BarChart3,
  Milestone,
  FolderOpen,
  Sun,
  Moon,
  BookOpen,
  Github,
  Columns,
} from 'lucide-react';

const navItems = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/add', label: 'Add Project', icon: PlusCircle },
  { path: '/kanban', label: 'Kanban Board', icon: Columns },
  { path: '/activity', label: 'Activity Log', icon: Calendar },
  { path: '/analytics', label: 'Analytics', icon: BarChart3 },
  { path: '/timeline', label: 'Timeline & Planning', icon: Milestone },
  { path: '/explorer', label: 'Project Explorer', icon: FolderOpen },
  { path: '/docs', label: 'Documentation', icon: BookOpen },
  { path: '/github', label: 'GitHub', icon: Github },
  { path: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();

  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('theme');
    return saved === 'dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches);
  });

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  return (
    <aside className="sidebar">
      {/* Logo Section */}
      <div className="drag-region px-5 pt-10 pb-6">
        <div className="no-drag flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#90EE90] to-emerald-500 flex items-center justify-center shadow-md shadow-emerald-500/20">
              <FolderKanban className="w-5 h-5 text-zinc-800" />
            </div>
            <div>
              <h1 className="text-sm font-extrabold text-emerald-800 tracking-tight">
                Junglans
              </h1>
              <p className="text-[10px] text-zinc-500 font-semibold">
                Project Manager
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsDark(!isDark)}
            className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-900 border border-transparent hover:border-zinc-200 dark:hover:border-zinc-800 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 transition-all duration-200"
            title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {isDark ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
          </button>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 space-y-1">
        <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-widest text-zinc-600">
          Navigation
        </p>
        {navItems.map((item) => {
          const isActive =
            item.path === '/'
              ? location.pathname === '/'
              : location.pathname.startsWith(item.path);

          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`sidebar-item w-full flex items-center justify-between ${isActive ? 'active' : ''}`}
            >
              <div className="flex items-center gap-3">
                <item.icon className="w-4 h-4" />
                <span>{item.label}</span>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Footer / Credits Section */}
      <div className="px-5 py-6 mt-auto">
        <div className="flex flex-col gap-1 text-[10px] text-zinc-500 dark:text-zinc-500 font-medium">
          <p>Organization: <span className="text-zinc-800 dark:text-zinc-300 font-bold">Junglans</span></p>
          <p>Developer: <span className="text-zinc-800 dark:text-zinc-300 font-bold">Manosakthi</span></p>
        </div>
      </div>

    </aside>
  );
}
