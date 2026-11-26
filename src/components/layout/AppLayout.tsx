import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  Search,
  Bell,
  Settings,
  HelpCircle,
  LogOut,
  User as UserIcon,
  Shield,
  CheckCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { AIAssistantDrawer } from '../ai/AIAssistantDrawer';
import { buildProjectsSearchUrl } from '../../pages/projects/projectListModel';
import { api } from '../../services/api';
import { useToast } from '../ui/Toast';
import type { AppNotification } from '../../types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function notificationList(response: unknown): AppNotification[] {
  if (Array.isArray(response)) return response as AppNotification[];
  if (!isRecord(response) || !('data' in response)) throw new Error('Invalid notifications response.');

  const data = response.data;
  if (Array.isArray(data)) return data as AppNotification[];
  if (isRecord(data) && Array.isArray(data.data)) return data.data as AppNotification[];
  throw new Error('Invalid notifications response.');
}

export function unreadNotificationCount(response: unknown): number {
  const value = isRecord(response) && 'data' in response ? response.data : response;
  const count = typeof value === 'number'
    ? value
    : isRecord(value) && typeof value.unread_count === 'number'
      ? value.unread_count
      : null;
  if (count === null || !Number.isFinite(count) || count < 0) {
    throw new Error('Invalid unread notification count response.');
  }
  return count;
}

const NAV_TABS = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/projects',  label: 'Projects' },
  { to: '/kanban',    label: 'Tasks' },
  { to: '/chat',      label: 'Chats' },
  { to: '/meetings',  label: 'Meetings' },
  { to: '/reports',   label: 'Reports' },
];

export const AppLayout: React.FC = () => {
  const { user, logout, isAdmin } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [aiOpen, setAiOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number | null>(null);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationActionIds, setNotificationActionIds] = useState<Set<string | number>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const notificationsRef = useRef<HTMLDivElement>(null);

  const loadNotifications = useCallback(async () => {
    setNotificationsLoading(true);
    const [listResult, countResult] = await Promise.allSettled([
      api.getNotifications({ per_page: 10 }),
      api.getUnreadNotificationsCount(),
    ]);

    if (listResult.status === 'fulfilled') {
      try {
        setNotifications(notificationList(listResult.value));
      } catch (error: unknown) {
        toast(error instanceof Error ? error.message : 'Failed to load notifications.', 'error');
      }
    } else {
      toast(listResult.reason instanceof Error ? listResult.reason.message : 'Failed to load notifications.', 'error');
    }

    if (countResult.status === 'fulfilled') {
      try {
        setUnreadCount(unreadNotificationCount(countResult.value));
      } catch (error: unknown) {
        toast(error instanceof Error ? error.message : 'Failed to load unread notifications.', 'error');
      }
    } else {
      toast(countResult.reason instanceof Error ? countResult.reason.message : 'Failed to load unread notifications.', 'error');
    }
    setNotificationsLoading(false);
  }, [toast]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    if (!notificationsOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setNotificationsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [notificationsOpen]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (searchQuery.trim()) navigate(buildProjectsSearchUrl(searchQuery));
  };

  const handleMarkNotificationRead = async (notification: AppNotification) => {
    if (notification.read_at || notificationActionIds.has(notification.id)) return;
    setNotificationActionIds(current => new Set(current).add(notification.id));
    try {
      await api.markNotificationRead(notification.id);
      setNotifications(current => current.map(item => (
        item.id === notification.id ? { ...item, read_at: new Date().toISOString() } : item
      )));
      setUnreadCount(current => current === null ? null : Math.max(0, current - 1));
    } catch (error: unknown) {
      toast(error instanceof Error ? error.message : 'Failed to mark notification as read.', 'error');
    } finally {
      setNotificationActionIds(current => {
        const next = new Set(current);
        next.delete(notification.id);
        return next;
      });
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    if (!unreadCount) return;
    try {
      await api.markAllNotificationsRead();
      const readAt = new Date().toISOString();
      setNotifications(current => current.map(notification => ({ ...notification, read_at: notification.read_at || readAt })));
      setUnreadCount(0);
    } catch (error: unknown) {
      toast(error instanceof Error ? error.message : 'Failed to mark all notifications as read.', 'error');
    }
  };

  const isCurrentTab = (path: string) => {
    if (path === '/dashboard') return location.pathname === '/dashboard';
    if (path === '/projects') return location.pathname.startsWith('/projects');
    if (path === '/kanban') return location.pathname === '/kanban';
    if (path === '/chat') return location.pathname === '/chat';
    if (path === '/meetings') return location.pathname === '/meetings';
    if (path === '/reports') return location.pathname === '/reports';
    return false;
  };

  return (
    <div className="min-h-screen bg-[#F8F9FB] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans">
      
      {/* ─── FIGMA EXACT TOP NAVIGATION BAR ─── */}
      <header className="h-[72px] bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 sm:px-8 flex items-center justify-between sticky top-0 z-40 shadow-sm">
        
        {/* Left: Brand + Nav Pill Tabs */}
        <div className="flex items-center gap-6 lg:gap-8">
          {/* Brand Logo */}
          <NavLink to="/dashboard" className="text-xl font-bold tracking-tight text-black dark:text-white hover:opacity-90 transition-opacity">
            Collabspace
          </NavLink>

          {/* Figma Pill Navigation Tabs */}
          <nav className="hidden xl:flex items-center bg-[#F3F4F6] dark:bg-slate-800/80 rounded-full p-1 border border-slate-200/60 dark:border-slate-700/60">
            {NAV_TABS.map((tab) => {
              const active = isCurrentTab(tab.to);
              return (
                <NavLink
                  key={tab.to}
                  to={tab.to}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 ${
                    active
                      ? 'bg-[#0062FF] text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-black dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Right: Search + Notifications + Settings + Profile */}
        <div className="flex items-center gap-3 sm:gap-4">
          
          {/* Search Bar Pill */}
          <form onSubmit={handleSearchSubmit} className="relative hidden xl:block w-56">
            <button
              type="submit"
              aria-label="Search projects"
              disabled={!searchQuery.trim()}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 disabled:cursor-not-allowed"
            >
              <Search className="w-4 h-4" />
            </button>
            <input
              type="text"
              aria-label="Search projects"
              placeholder="Search projects"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#F3F4F6] dark:bg-slate-800 border-none rounded-full py-1.5 pl-9 pr-4 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0062FF]/50"
            />
          </form>

          {/* Profile settings */}
          <button
            onClick={() => navigate('/profile')}
            className="p-2 rounded-full text-slate-500 hover:text-black dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Settings"
            aria-label="Settings"
          >
            <Settings className="w-4 h-4" />
          </button>

          <div className="relative" ref={notificationsRef}>
            <button
              onClick={() => {
                const opening = !notificationsOpen;
                setNotificationsOpen(opening);
                if (opening) void loadNotifications();
              }}
              className="relative p-2 rounded-full text-slate-500 hover:text-black dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Notifications"
              aria-label="Notifications"
              aria-expanded={notificationsOpen}
            >
              <Bell className="w-4 h-4" />
              {unreadCount !== null && unreadCount > 0 && (
                <span className="absolute top-1 right-1 min-w-2 h-2 px-1 bg-rose-500 text-white text-[9px] leading-3 rounded-full ring-2 ring-white dark:ring-slate-900">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
            {notificationsOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 overflow-hidden z-50">
                <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <h2 className="font-bold text-sm text-slate-900 dark:text-white">Notifications</h2>
                    {unreadCount !== null && unreadCount > 0 && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 font-bold">
                        {unreadCount} new
                      </span>
                    )}
                  </div>
                  {unreadCount !== null && unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllNotificationsRead}
                      className="text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 font-medium"
                    >
                      <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                  {notificationsLoading && notifications.length === 0 ? (
                    <p className="p-6 text-center text-slate-400 text-xs">Loading notifications...</p>
                  ) : notifications.length === 0 ? (
                    <p className="p-6 text-center text-slate-400 text-xs">No notifications yet.</p>
                  ) : notifications.map(notification => {
                    const unread = !notification.read_at;
                    return (
                      <button
                        key={notification.id}
                        type="button"
                        disabled={!unread || notificationActionIds.has(notification.id)}
                        onClick={() => void handleMarkNotificationRead(notification)}
                        className={`w-full text-left p-3 text-xs transition-colors disabled:cursor-default ${
                          unread
                            ? 'bg-blue-50/50 dark:bg-blue-950/20 hover:bg-blue-50 dark:hover:bg-blue-950/40'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-500'
                        }`}
                      >
                        <span className="flex items-start justify-between gap-2">
                          <span className={`font-semibold text-slate-900 dark:text-white ${unread ? 'text-blue-700 dark:text-blue-300' : ''}`}>
                            {notification.title || notification.data?.title || 'Notification'}
                          </span>
                          {unread && <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0 mt-1" />}
                        </span>
                        <span className="block mt-1 text-slate-600 dark:text-slate-400 line-clamp-2">
                          {notification.message || notification.data?.message || ''}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Assistant Trigger */}
          <button
            onClick={() => setAiOpen(true)}
            className="p-2 rounded-full text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-800 transition-colors"
            title="Assistant"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          {/* User Profile Pill */}
          <div className="relative">
            <button
              onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
              className="flex items-center gap-2.5 p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <div className="text-right hidden xl:block">
                <div className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                  {user?.name || 'Mohamed Salah'}
                </div>
                <div className="text-[10px] text-slate-400 leading-tight">
                  {user?.roles?.[0] ? `(${user.roles[0]})` : '(UI/UX)'}
                </div>
              </div>
              <div className="w-9 h-9 rounded-full bg-slate-300 dark:bg-slate-700 flex items-center justify-center font-bold text-xs text-slate-700 dark:text-slate-200 overflow-hidden ring-1 ring-slate-200 dark:ring-slate-700">
                {user?.avatar_url ? (
                  <img src={user.avatar_url} alt={user.name} className="w-full h-full object-cover" />
                ) : (
                  <span>{user?.name ? user.name[0].toUpperCase() : 'M'}</span>
                )}
              </div>
            </button>

            {/* Profile Dropdown */}
            {profileDropdownOpen && (
              <div className="absolute right-0 mt-2 w-52 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 py-2 z-50 animate-in fade-in">
                <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{user?.name}</p>
                  <p className="text-[10px] text-slate-400 truncate">{user?.email}</p>
                </div>

                <div className="py-1">
                  <button
                    onClick={() => { setProfileDropdownOpen(false); navigate('/profile'); }}
                    className="w-full px-4 py-2 text-xs text-left text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2"
                  >
                    <UserIcon size={14} /> My Profile
                  </button>
                  {isAdmin && (
                    <button
                      onClick={() => { setProfileDropdownOpen(false); navigate('/admin/users'); }}
                      className="w-full px-4 py-2 text-xs text-left text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2"
                    >
                      <Shield size={14} /> User Management
                    </button>
                  )}
                </div>

                <div className="border-t border-slate-100 dark:border-slate-800 pt-1">
                  <button
                    onClick={handleLogout}
                    className="w-full px-4 py-2 text-xs text-left text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-2"
                  >
                    <LogOut size={14} /> Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ─── Mobile Tab Bar (for small screens) ─── */}
      <div className="xl:hidden bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-2 flex items-center justify-between overflow-x-auto gap-2">
        {NAV_TABS.map((tab) => {
          const active = isCurrentTab(tab.to);
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
                active ? 'bg-[#0062FF] text-white' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {tab.label}
            </NavLink>
          );
        })}
      </div>

      {/* ─── Main Content Canvas ─── */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto p-4 sm:p-6 lg:p-8">
        <Outlet />
      </main>

      {/* ─── Slide-over Workspace Assistant ─── */}
      <AIAssistantDrawer isOpen={aiOpen} onClose={() => setAiOpen(false)} />
    </div>
  );
};
export default AppLayout;
