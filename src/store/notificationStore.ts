import { create } from 'zustand';
import type { Notification, NotificationCategory, NotificationPriority } from '../types/Notification';

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  isLoading: boolean;
  error: string | null;
  audioEnabled: boolean;
  filterCategory: NotificationCategory | 'all';
  filterPriority: NotificationPriority | 'all';
  activeToasts: { id: string; notification: Notification }[];

  // Actions
  fetchNotifications: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  clearAll: () => Promise<void>;
  setFilterCategory: (category: NotificationCategory | 'all') => void;
  setFilterPriority: (priority: NotificationPriority | 'all') => void;
  toggleAudio: () => void;
  addNotificationReceived: (notification: Notification) => void;
  dismissToast: (id: string) => void;
}

// Synthesize a notification sound dynamically using Web Audio API
const playNotificationSound = (priority: NotificationPriority) => {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    
    const ctx = new AudioContextClass();
    
    if (priority === 'critical') {
      // Critical Alert: High double-beep
      const playBeep = (delay: number, freq: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
        
        gain.gain.setValueAtTime(0.08, ctx.currentTime + delay);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.15);
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + delay);
        osc.stop(ctx.currentTime + delay + 0.18);
      };
      
      playBeep(0, 880);      // A5
      playBeep(0.18, 880);   // A5
    } else if (priority === 'high') {
      // High Alert: Warning ascending chime
      const playChime = (delay: number, freq: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
        
        gain.gain.setValueAtTime(0.1, ctx.currentTime + delay);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.2);
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + delay);
        osc.stop(ctx.currentTime + delay + 0.22);
      };
      
      playChime(0, 587.33);  // D5
      playChime(0.1, 783.99); // G5
    } else {
      // Medium / Low Alert: Light bubble sound
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      osc.frequency.exponentialRampToValueAtTime(1046.50, ctx.currentTime + 0.15); // C6
      
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.16);
    }
  } catch (e) {
    // Sound blocked by browser policy or audio context not supported
  }
};

// Trigger browser notification UI overlay
const triggerDesktopNotification = (notification: Notification) => {
  if (!('Notification' in window)) return;

  if (Notification.permission === 'granted') {
    const options: NotificationOptions = {
      body: notification.message,
      icon: './assets/icon.png',
      tag: notification.id,
    };
    
    new Notification(notification.title, options);
  }
};

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,
  error: null,
  audioEnabled: localStorage.getItem('pm_audio_notifications') !== 'false',
  filterCategory: 'all',
  filterPriority: 'all',
  activeToasts: [],

  fetchNotifications: async () => {
    set({ isLoading: true, error: null });
    try {
      const notifications = await window.api.notification.list();
      const unreadCount = notifications.filter((n) => !n.isRead).length;
      set({ notifications, unreadCount, isLoading: false });
    } catch (error: unknown) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  markAsRead: async (id) => {
    try {
      const updated = await window.api.notification.markRead(id, true);
      set((state) => {
        const notifications = state.notifications.map((n) => (n.id === id ? updated : n));
        const unreadCount = notifications.filter((n) => !n.isRead).length;
        return { notifications, unreadCount };
      });
    } catch (error: unknown) {
      set({ error: (error as Error).message });
    }
  },

  markAllAsRead: async () => {
    try {
      await window.api.notification.markAllRead();
      set((state) => {
        const notifications = state.notifications.map((n) => ({ ...n, isRead: true }));
        return { notifications, unreadCount: 0 };
      });
    } catch (error: unknown) {
      set({ error: (error as Error).message });
    }
  },

  deleteNotification: async (id) => {
    try {
      await window.api.notification.delete(id);
      set((state) => {
        const notifications = state.notifications.filter((n) => n.id !== id);
        const unreadCount = notifications.filter((n) => !n.isRead).length;
        return { notifications, unreadCount };
      });
    } catch (error: unknown) {
      set({ error: (error as Error).message });
    }
  },

  clearAll: async () => {
    try {
      await window.api.notification.clearAll();
      set({ notifications: [], unreadCount: 0 });
    } catch (error: unknown) {
      set({ error: (error as Error).message });
    }
  },

  setFilterCategory: (category) => set({ filterCategory: category }),
  setFilterPriority: (priority) => set({ filterPriority: priority }),

  toggleAudio: () => {
    set((state) => {
      const newState = !state.audioEnabled;
      localStorage.setItem('pm_audio_notifications', String(newState));
      return { audioEnabled: newState };
    });
  },

  addNotificationReceived: (notification) => {
    set((state) => {
      // Avoid duplicate appending
      if (state.notifications.some((n) => n.id === notification.id)) {
        return {};
      }
      
      const notifications = [notification, ...state.notifications];
      const unreadCount = notifications.filter((n) => !n.isRead).length;
      
      // Play audio cue
      if (state.audioEnabled) {
        playNotificationSound(notification.priority);
      }

      // Display desktop notification
      triggerDesktopNotification(notification);

      // Create a local toast
      const toastId = Math.random().toString(36).substring(2, 9);
      setTimeout(() => {
        get().dismissToast(toastId);
      }, 5500);

      return {
        notifications,
        unreadCount,
        activeToasts: [...state.activeToasts, { id: toastId, notification }]
      };
    });
  },

  dismissToast: (id) => {
    set((state) => ({
      activeToasts: state.activeToasts.filter((t) => t.id !== id)
    }));
  }
}));
