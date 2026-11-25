import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  Users,
  Calendar,
  FolderOpen,
  MessageSquare,
  BarChart3,
  ShieldCheck,
  Sliders,
  UserCheck,
  LogOut,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

interface SidebarProps {
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  onOpenAI: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ collapsed, setCollapsed, onOpenAI }) => {
  const { user, isAdmin, isPM, logout } = useAuth();
  const navigate = useNavigate();
  const [unreadTasks, setUnreadTasks] = useState<number>(0);

  useEffect(() => {
    // Quick task count
    api.getUserTasks()
      .then(res => {
        if (res?.data) {
          const list = Array.isArray(res.data) ? res.data : res.data.tasks || [];
          setUnreadTasks(list.filter((t: any) => t.status !== 'Completed' && t.status !== 'completed').length);
        }
      })
      .catch(() => {});
  }, []);

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/projects', label: 'Projects', icon: FolderKanban },
    { to: '/kanban', label: 'Kanban Board', icon: CheckSquare, badge: unreadTasks > 0 ? unreadTasks : undefined },
    { to: '/teams', label: 'Teams', icon: Users },
    { to: '/meetings', label: 'Meetings', icon: Calendar },
    { to: '/files', label: 'Files & Assets', icon: FolderOpen },
    { to: '/chat', label: 'Project Chat', icon: MessageSquare },
    { to: '/reports', label: 'Reports & Analytics', icon: BarChart3 },
  ];

  const adminItems = [
    { to: '/admin/users', label: 'User Management', icon: UserCheck, adminOnly: true },
    { to: '/admin/ai-settings', label: 'System Settings', icon: Sliders, adminOnly: true },
    { to: '/admin/audit-logs', label: 'Audit Logs', icon: ShieldCheck, pmAllowed: true },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <aside
      className={`fixed top-0 bottom-0 left-0 border-r z-30 flex flex-col bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 transition-all duration-300 ${
        collapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-brand-500/20 shrink-0">
            <FolderKanban className="w-5 h-5" />
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="font-extrabold text-base tracking-tight text-slate-900 dark:text-white">
                CollabSpace
              </span>
              <span className="text-xs text-slate-400">Team Workspace</span>
            </div>
          )}
        </div>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Main Navigation Links */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
        <p className={`text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-3 py-1.5 ${collapsed ? 'text-center' : ''}`}>
          {collapsed ? '•••' : 'Workspace'}
        </p>
        {navItems.map(item => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-sm transition-all group ${
                  isActive
                    ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/30 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60'
                } ${collapsed ? 'justify-center px-0' : ''}`
              }
              title={collapsed ? item.label : undefined}
            >
              <Icon className="w-5 h-5 shrink-0 transition-transform group-hover:scale-110" />
              {!collapsed && <span className="truncate flex-1">{item.label}</span>}
              {!collapsed && item.badge !== undefined && (
                <span className="text-[11px] px-2 py-0.5 rounded-full font-bold bg-brand-100 text-brand-700 dark:bg-brand-900/60 dark:text-brand-300">
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}

        {/* Administration Section */}
        {(isAdmin || isPM) && (
          <div className="pt-4 space-y-1">
            <p className={`text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-3 py-1.5 ${collapsed ? 'text-center' : ''}`}>
              {collapsed ? '•••' : 'System & Admin'}
            </p>
            {adminItems.map(item => {
              if (item.adminOnly && !isAdmin) return null;
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-sm transition-all group ${
                      isActive
                        ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/30 font-semibold'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60'
                    } ${collapsed ? 'justify-center px-0' : ''}`
                  }
                  title={collapsed ? item.label : undefined}
                >
                  <Icon className="w-5 h-5 shrink-0 transition-transform group-hover:scale-110" />
                  {!collapsed && <span className="truncate flex-1">{item.label}</span>}
                </NavLink>
              );
            })}
          </div>
        )}
      </div>

      {/* User Footer / Profile */}
      <div className="p-3 border-t border-slate-100 dark:border-slate-800">
        <div className={`flex items-center gap-3 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors ${collapsed ? 'justify-center' : ''}`}>
          <NavLink to="/profile" className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden shrink-0 border border-slate-300 dark:border-slate-600 flex items-center justify-center font-bold text-slate-700 dark:text-slate-200">
              {user?.avatar_url ? (
                <img src={user.avatar_url} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                user?.name?.charAt(0) || 'U'
              )}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900 dark:text-white truncate leading-tight">
                  {user?.name || 'User'}
                </p>
                <p className="text-xs text-brand-600 dark:text-brand-400 truncate">
                  {user?.roles?.[0] || 'Team Member'}
                </p>
              </div>
            )}
          </NavLink>
          {!collapsed && (
            <button
              onClick={handleLogout}
              title="Sign Out"
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
};
