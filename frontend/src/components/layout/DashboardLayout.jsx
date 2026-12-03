import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Briefcase,
  LayoutDashboard,
  FileText,
  Bookmark,
  Calendar,
  UserCircle,
  Building2,
  Users,
  ShieldCheck,
  Flag,
  Activity,
  Bell,
  LogOut,
  Menu,
  X,
  CheckCheck,
} from 'lucide-react';
import { logout } from '../../store/authSlice';
import {
  clearNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../store/notificationSlice';

const ROLE_NAV = {
  candidate: [
    { to: '/candidate', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/jobs', label: 'Browse Jobs', icon: Briefcase },
    { to: '/candidate/saved', label: 'Saved Jobs', icon: Bookmark },
    { to: '/candidate/applications', label: 'My Applications', icon: FileText },
    { to: '/candidate/interviews', label: 'Interviews', icon: Calendar },
    { to: '/candidate/profile', label: 'My Profile & Resume', icon: UserCircle },
  ],
  recruiter: [
    { to: '/recruiter', label: 'Hiring Overview', icon: LayoutDashboard, end: true },
    { to: '/recruiter/company', label: 'Company Profile', icon: Building2 },
    { to: '/recruiter/jobs', label: 'Manage Jobs', icon: Briefcase },
    { to: '/recruiter/applicants', label: 'All Applicants', icon: Users },
    { to: '/recruiter/interviews', label: 'Interviews & Reviews', icon: Calendar },
    { to: '/account', label: 'Account Settings', icon: UserCircle },
  ],
  admin: [
    { to: '/admin', label: 'Platform Analytics', icon: LayoutDashboard, end: true },
    { to: '/admin/companies', label: 'Company Verification', icon: Building2 },
    { to: '/admin/users', label: 'User Management', icon: Users },
    { to: '/admin/jobs', label: 'Job Moderation', icon: ShieldCheck },
    { to: '/admin/reports', label: 'Reports', icon: Flag },
    { to: '/admin/logs', label: 'Activity Logs', icon: Activity },
  ],
};

export default function DashboardLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const { items: notifications, unreadCount } = useSelector((state) => state.notifications);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const navItems = ROLE_NAV[user?.role] || [];

  const handleLogout = () => {
    dispatch(logout());
    dispatch(clearNotifications());
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-slate-900 text-slate-100 flex flex-col transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-5 h-16 border-b border-slate-800">
          <Link to="/" className="flex items-center gap-2.5 font-bold text-lg tracking-tight">
            <div className="w-8 h-8 rounded-lg bg-indigo-500 flex items-center justify-center text-white">
              <Briefcase className="w-4 h-4" />
            </div>
            <span>HireSphere</span>
          </Link>
          <button
            type="button"
            className="lg:hidden text-slate-400 hover:text-white"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 py-3 border-b border-slate-800/80">
          <p className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
            {user?.role} workspace
          </p>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-indigo-500/20 text-indigo-300 flex items-center justify-center font-semibold text-sm">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
              <p className="text-xs text-slate-400 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-800 hover:bg-rose-600/90 text-slate-200 hover:text-white text-sm font-medium transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link to="/jobs" className="text-sm font-medium text-slate-600 hover:text-indigo-600">
              Job Board
            </Link>
          </div>

          <div className="flex items-center gap-3 relative">
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              className="relative p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-4.5 h-4.5 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <span className="font-semibold text-sm text-slate-900">
                    Notifications ({unreadCount} unread)
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => dispatch(markAllNotificationsRead())}
                      className="text-xs text-indigo-600 hover:text-indigo-700 font-medium flex items-center gap-1"
                    >
                      <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-sm text-slate-500">
                      No notifications yet.
                    </div>
                  ) : (
                    notifications.slice(0, 15).map((n) => (
                      <div
                        key={n._id}
                        onClick={() => {
                          if (!n.isRead) dispatch(markNotificationRead(n._id));
                          setNotifOpen(false);
                          if (n.link) navigate(n.link);
                        }}
                        className={`p-3.5 cursor-pointer hover:bg-slate-50 transition-colors ${
                          !n.isRead ? 'bg-indigo-50/50' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                          {!n.isRead && (
                            <span className="w-2 h-2 rounded-full bg-indigo-600 mt-1.5 shrink-0" />
                          )}
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                        <p className="text-[11px] text-slate-400 mt-1">
                          {new Date(n.createdAt).toLocaleString()}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
