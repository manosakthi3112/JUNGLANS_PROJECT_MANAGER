import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNotificationStore } from '../store/notificationStore';
import { useProjectStore } from '../store/projectStore';
import type { Notification } from '../types/Notification';
import {
  Bell,
  BellRing,
  Trash2,
  CheckCheck,
  Volume2,
  VolumeX,
  Shield,
  ShieldCheck,
  Sparkles,
  Inbox,
  Github,
  Server,
  FolderOpen,
  User,
  AlertTriangle,
  Play,
  ArrowRight,
  ExternalLink,
  Info,
  Layers,
  ChevronRight
} from 'lucide-react';

export default function Notifications() {
  const navigate = useNavigate();
  const {
    notifications,
    unreadCount,
    isLoading,
    filterCategory,
    filterPriority,
    audioEnabled,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAll,
    setFilterCategory,
    setFilterPriority,
    toggleAudio
  } = useNotificationStore();

  const { projects, fetchProjects } = useProjectStore();

  // Desktop Permission State
  const [permission, setPermission] = useState<NotificationPermission>('default');

  useEffect(() => {
    fetchNotifications();
    fetchProjects();

    if ('Notification' in window) {
      setPermission(Notification.permission);
    }
  }, []);

  // Request browser notification permission
  const requestDesktopPermission = async () => {
    if (!('Notification' in window)) return;
    const result = await Notification.requestPermission();
    setPermission(result);
  };

  // Filter & Search Logic
  const filteredNotifications = useMemo(() => {
    return notifications.filter((notif) => {
      const matchCategory = filterCategory === 'all' || notif.category === filterCategory;
      const matchPriority = filterPriority === 'all' || notif.priority === filterPriority;
      return matchCategory && matchPriority;
    });
  }, [notifications, filterCategory, filterPriority]);

  // Dynamic Badge Counters for Sidebar filters
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: 0, project: 0, system: 0, github: 0, user: 0 };
    notifications.forEach((n) => {
      if (!n.isRead) {
        counts.all++;
        if (counts[n.category] !== undefined) {
          counts[n.category]++;
        }
      }
    });
    return counts;
  }, [notifications]);

  // Grouping notifications by date
  const groupedNotifications = useMemo(() => {
    const today: Notification[] = [];
    const yesterday: Notification[] = [];
    const older: Notification[] = [];
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    
    const yesterdayDate = new Date(now);
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterdayStr = yesterdayDate.toISOString().slice(0, 10);

    filteredNotifications.forEach((n) => {
      const dateStr = n.createdAt.slice(0, 10);
      if (dateStr === todayStr) {
        today.push(n);
      } else if (dateStr === yesterdayStr) {
        yesterday.push(n);
      } else {
        older.push(n);
      }
    });

    return { today, yesterday, older };
  }, [filteredNotifications]);

  const getRelativeTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMin = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMin / 60);
      const diffDays = Math.floor(diffHours / 24);

      if (diffMin < 1) return 'Just now';
      if (diffMin < 60) return `${diffMin}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays === 1) return 'Yesterday';
      return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    } catch {
      return '';
    }
  };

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
        return <Bell className="w-4 h-4 text-zinc-400" />;
    }
  };

  const getPriorityClass = (priority: string) => {
    switch (priority) {
      case 'critical':
        return 'bg-red-500/10 border border-red-500/30 text-red-400';
      case 'high':
        return 'bg-amber-500/10 border border-amber-500/20 text-amber-400';
      case 'medium':
        return 'bg-yellow-500/10 border border-yellow-500/20 text-yellow-400';
      default:
        return 'bg-blue-500/10 border border-blue-500/20 text-blue-400';
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-zinc-100 mb-1.5 bg-clip-text text-transparent bg-gradient-to-r from-zinc-100 to-zinc-400 flex items-center gap-3">
            <BellRing className="w-7 h-7 text-indigo-400 animate-pulse" />
            <span>Notification Center</span>
          </h1>
          <p className="text-sm text-zinc-500">
            Real-time status updates, deadlines, system events, and developer commit logs.
          </p>
        </div>

        {/* Global actions */}
        <div className="flex items-center gap-3">
          <button
            onClick={toggleAudio}
            className={`p-2.5 rounded-lg border transition ${
              audioEnabled
                ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/20'
                : 'bg-zinc-800/40 border-zinc-700/50 text-zinc-500 hover:text-zinc-300'
            }`}
            title={audioEnabled ? "Mute notification sounds" : "Unmute notification sounds"}
          >
            {audioEnabled ? <Volume2 className="w-4.5 h-4.5" /> : <VolumeX className="w-4.5 h-4.5" />}
          </button>

          <button
            onClick={markAllAsRead}
            disabled={unreadCount === 0}
            className="btn-secondary text-xs h-10 px-4 flex items-center gap-2 disabled:opacity-50 disabled:pointer-events-none"
          >
            <CheckCheck className="w-4 h-4 text-indigo-400" />
            <span>Mark All Read</span>
          </button>

          <button
            onClick={clearAll}
            disabled={notifications.length === 0}
            className="btn-danger text-xs h-10 px-4 flex items-center gap-2 disabled:opacity-50 disabled:pointer-events-none"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear History</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Left Filters, Center List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Side Pane: Filters and Permission */}
        <div className="lg:col-span-3 space-y-6">
          
          {/* Category Filter Card */}
          <div className="glass-panel p-4 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 flex items-center gap-2">
              <Layers className="w-3.5 h-3.5" />
              <span>Categories</span>
            </h2>
            <div className="space-y-1">
              {[
                { value: 'all', label: 'All Alerts', count: categoryCounts.all, icon: Bell },
                { value: 'project', label: 'Projects', count: categoryCounts.project, icon: FolderOpen },
                { value: 'system', label: 'System Uptime', count: categoryCounts.system, icon: Server },
                { value: 'github', label: 'GitHub Activity', count: categoryCounts.github, icon: Github },
                { value: 'user', label: 'User Activity', count: categoryCounts.user, icon: User }
              ].map((cat) => {
                const isActive = filterCategory === cat.value;
                const IconComponent = cat.icon;
                return (
                  <button
                    key={cat.value}
                    onClick={() => setFilterCategory(cat.value as "all" | "project" | "system" | "github" | "user")}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition ${
                      isActive
                        ? 'bg-indigo-500/10 text-indigo-400 font-semibold'
                        : 'text-zinc-400 hover:bg-white/[0.03] hover:text-zinc-200'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <IconComponent className={`w-4 h-4 ${isActive ? 'text-indigo-400' : 'text-zinc-500'}`} />
                      <span>{cat.label}</span>
                    </div>
                    {cat.count > 0 && (
                      <span className={`px-1.5 py-0.5 text-[10px] font-bold rounded-full ${
                        isActive ? 'bg-indigo-500/20 text-indigo-300' : 'bg-red-500/15 text-red-400'
                      }`}>
                        {cat.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Priority Filter Card */}
          <div className="glass-panel p-4 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 flex items-center gap-2">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Priorities</span>
            </h2>
            <div className="flex flex-wrap lg:flex-col gap-1">
              {[
                { value: 'all', label: 'All Priorities', color: 'border-transparent text-zinc-400 hover:text-zinc-200' },
                { value: 'critical', label: 'Critical', color: 'border-red-500/20 text-red-400 hover:bg-red-500/5' },
                { value: 'high', label: 'High', color: 'border-amber-500/20 text-amber-400 hover:bg-amber-500/5' },
                { value: 'medium', label: 'Medium', color: 'border-yellow-500/20 text-yellow-400 hover:bg-yellow-500/5' },
                { value: 'low', label: 'Low', color: 'border-blue-500/20 text-blue-400 hover:bg-blue-500/5' }
              ].map((prio) => {
                const isActive = filterPriority === prio.value;
                return (
                  <button
                    key={prio.value}
                    onClick={() => setFilterPriority(prio.value as "all" | "low" | "medium" | "high" | "critical")}
                    className={`px-3 py-2 rounded-lg text-left text-xs border transition ${
                      isActive
                        ? 'bg-white/[0.05] border-white/[0.1] text-zinc-200 font-bold'
                        : `border-transparent bg-transparent ${prio.color}`
                    }`}
                  >
                    {prio.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Desktop Notification Prompt */}
          <div className="glass-panel p-4 space-y-3">
            <div className="flex items-center gap-2.5">
              {permission === 'granted' ? (
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
              ) : (
                <Shield className="w-5 h-5 text-zinc-500" />
              )}
              <h3 className="text-xs font-semibold text-zinc-300">Desktop Banners</h3>
            </div>
            <p className="text-[11px] text-zinc-500 leading-relaxed">
              Show desktop notifications overlaying other apps when a high-priority event occurs.
            </p>
            {permission !== 'granted' && (
              <button
                onClick={requestDesktopPermission}
                className="w-full text-center text-xs py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition font-medium"
              >
                Enable Desktop Alerts
              </button>
            )}
            {permission === 'granted' && (
              <div className="text-[11px] text-emerald-500 font-medium bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-2 text-center">
                System permissions granted
              </div>
            )}
          </div>
        </div>

        {/* Center Pane: Notification Cards List */}
        <div className="lg:col-span-9 space-y-6">
          <div className="glass-panel overflow-hidden min-h-[500px]">
            <div className="p-4 border-b border-white/[0.04] bg-white/[0.01] flex items-center justify-between">
              <span className="text-xs font-bold text-zinc-400">
                {filteredNotifications.length} alerts matching filters
              </span>
            </div>

            {isLoading ? (
              <div className="p-12 text-center text-zinc-500 flex flex-col items-center justify-center gap-3">
                <Bell className="w-8 h-8 text-zinc-600 animate-spin" />
                <p className="text-sm">Fetching notifications...</p>
              </div>
            ) : filteredNotifications.length === 0 ? (
              <div className="py-24 text-center max-w-sm mx-auto flex flex-col items-center justify-center">
                <div className="w-14 h-14 rounded-full bg-white/[0.02] border border-white/[0.05] flex items-center justify-center mb-4">
                  <Inbox className="w-6 h-6 text-zinc-600" />
                </div>
                <h3 className="text-zinc-300 font-semibold mb-1">Clean Slate</h3>
                <p className="text-xs text-zinc-500 leading-relaxed">
                  No notifications are currently visible in this view.
                </p>
              </div>
            ) : (
              <div className="p-4 space-y-6">
                {/* Render Group: Today */}
                {groupedNotifications.today.length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="text-[11px] font-bold text-indigo-400 uppercase tracking-widest px-1">Today</h3>
                    <div className="space-y-2">
                      {groupedNotifications.today.map((n) => (
                        <NotificationCard key={n.id} notification={n} onMarkRead={markAsRead} onDelete={deleteNotification} navigate={navigate} getRelativeTime={getRelativeTime} getCategoryIcon={getCategoryIcon} getPriorityClass={getPriorityClass} />
                      ))}
                    </div>
                  </div>
                )}

                {/* Render Group: Yesterday */}
                {groupedNotifications.yesterday.length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest px-1">Yesterday</h3>
                    <div className="space-y-2">
                      {groupedNotifications.yesterday.map((n) => (
                        <NotificationCard key={n.id} notification={n} onMarkRead={markAsRead} onDelete={deleteNotification} navigate={navigate} getRelativeTime={getRelativeTime} getCategoryIcon={getCategoryIcon} getPriorityClass={getPriorityClass} />
                      ))}
                    </div>
                  </div>
                )}

                {/* Render Group: Older */}
                {groupedNotifications.older.length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="text-[11px] font-bold text-zinc-600 uppercase tracking-widest px-1">Older Activity</h3>
                    <div className="space-y-2">
                      {groupedNotifications.older.map((n) => (
                        <NotificationCard key={n.id} notification={n} onMarkRead={markAsRead} onDelete={deleteNotification} navigate={navigate} getRelativeTime={getRelativeTime} getCategoryIcon={getCategoryIcon} getPriorityClass={getPriorityClass} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

// Subcomponent: Card item for readability
interface CardProps {
  notification: Notification;
  onMarkRead: (id: string) => void;
  onDelete: (id: string) => void;
  navigate: ReturnType<typeof useNavigate>;
  getRelativeTime: (iso: string) => string;
  getCategoryIcon: (cat: string) => React.ReactNode;
  getPriorityClass: (prio: string) => string;
}

function NotificationCard({
  notification,
  onMarkRead,
  onDelete,
  navigate,
  getRelativeTime,
  getCategoryIcon,
  getPriorityClass
}: CardProps) {
  const [animatingOut, setAnimatingOut] = useState(false);

  const handleDelete = () => {
    setAnimatingOut(true);
    setTimeout(() => {
      onDelete(notification.id);
    }, 250);
  };

  return (
    <div
      className={`glass-card p-4 transition-all duration-300 border-l-4 relative group flex gap-3.5 ${
        notification.isRead ? 'opacity-55 border-l-zinc-700/50' : 'glow-indigo border-l-indigo-500'
      } ${
        notification.priority === 'critical' && !notification.isRead ? 'border-l-red-500 bg-red-500/[0.01]' : ''
      } ${
        notification.priority === 'high' && !notification.isRead ? 'border-l-amber-500 bg-amber-500/[0.01]' : ''
      } ${
        animatingOut ? 'opacity-0 scale-95 -translate-y-2' : 'scale-100 translate-y-0'
      }`}
    >
      {/* Category Icon Badge */}
      <div className="flex-shrink-0 w-8.5 h-8.5 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center shadow-inner mt-0.5">
        {getCategoryIcon(notification.category)}
      </div>

      {/* Info Body */}
      <div className="flex-1 space-y-1 pr-6">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h4 className={`text-sm font-bold tracking-tight ${notification.isRead ? 'text-zinc-400' : 'text-zinc-200'}`}>
            {notification.title}
          </h4>
          <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded ${getPriorityClass(notification.priority)}`}>
            {notification.priority}
          </span>
        </div>
        <p className={`text-xs leading-relaxed ${notification.isRead ? 'text-zinc-500 font-light' : 'text-zinc-400'}`}>
          {notification.message}
        </p>

        <div className="flex items-center gap-3 pt-1 text-[10px] text-zinc-500 font-medium">
          <span>{getRelativeTime(notification.createdAt)}</span>
          
          {/* Linked Project Identifier */}
          {notification.projectName && (
            <span className="flex items-center gap-1 text-indigo-400">
              <span className="w-1 h-1 rounded-full bg-indigo-400" />
              <span>Project: {notification.projectName}</span>
            </span>
          )}
        </div>
      </div>

      {/* Action Hover Row / Right Actions */}
      <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-1 md:opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-[#0c0c12]/80 backdrop-blur rounded-lg p-1.5 border border-white/[0.04]">
        
        {/* Context navigator (Navigate to project details) */}
        {notification.projectId && (
          <button
            onClick={() => navigate(`/project/${notification.projectId}`)}
            className="p-1.5 hover:bg-indigo-500/10 text-indigo-400 rounded transition"
            title="Navigate to Project Dashboard"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        )}

        {/* Toggle read status */}
        {!notification.isRead && (
          <button
            onClick={() => onMarkRead(notification.id)}
            className="p-1.5 hover:bg-white/[0.08] text-zinc-400 hover:text-zinc-200 rounded transition"
            title="Mark as Read"
          >
            <CheckCheck className="w-3.5 h-3.5" />
          </button>
        )}

        {/* Delete */}
        <button
          onClick={handleDelete}
          className="p-1.5 hover:bg-red-500/10 text-zinc-500 hover:text-red-400 rounded transition"
          title="Delete Alert"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
