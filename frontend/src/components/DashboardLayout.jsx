import React, { useState, useEffect } from 'react';
import {
  Bell, PanelLeftClose, PanelLeftOpen, Home, ChevronRight,
  Sun, Moon, LogOut, Menu, X, Box
} from 'lucide-react';
import AiAdvisorWidget from './AiAdvisorWidget';

export default function DashboardLayout({
  user,
  onLogout,
  navItems,
  activeNav,
  setActiveNav,
  roleLabel,
  breadcrumbs,
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('theme') === 'dark');

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  const initials = (user?.name || user?.email || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const activeItemObj = navItems.find((n) => n.id === activeNav);

  const SidebarContent = ({ compact = false }) => (
    <div className="flex flex-col h-full">
      {/* Top Brand Header */}
      <div className="h-14 px-4 flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-600/20">
            <Box className="w-4 h-4" />
          </div>
          {!compact && (
            <span className="font-bold text-slate-900 dark:text-white tracking-tight text-[15px] truncate">
              Hirecentive
            </span>
          )}
        </div>
        {!compact && (
          <div className="flex items-center gap-1 text-slate-400">
            <button
              onClick={() => setActiveNav(navItems[0]?.id)}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
              title="Notifications & Overview"
            >
              <Bell className="w-4 h-4" />
            </button>
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="hidden lg:inline-flex p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
              title="Collapse Sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeNav === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveNav(item.id);
                setMobileOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] transition-all ${
                isActive
                  ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 font-semibold shadow-sm shadow-blue-100/40 dark:shadow-none'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-200 font-medium'
              }`}
              title={compact ? item.label : undefined}
            >
              <Icon className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400'}`} />
              {!compact && <span className="truncate">{item.label}</span>}
              {!compact && item.badge !== undefined && item.badge !== null && (
                <span
                  className={`ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    isActive
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom User Card */}
      <div className="p-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
        {compact && (
          <button
            onClick={() => setSidebarOpen(true)}
            className="w-full flex items-center justify-center p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            title="Expand Sidebar"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        )}
        <div className={`flex items-center ${compact ? 'justify-center' : 'justify-between'} gap-2 px-2 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-slate-900 dark:bg-blue-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
              {initials}
            </div>
            {!compact && (
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                  {user?.name || 'User'}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {roleLabel}
                </div>
              </div>
            )}
          </div>
          {!compact && (
            <button
              onClick={onLogout}
              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F7FB] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800 transition-all duration-200 ${
          sidebarOpen ? 'w-60' : 'w-[72px]'
        }`}
      >
        <SidebarContent compact={!sidebarOpen} />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div className="relative w-64 bg-white dark:bg-slate-900 h-full shadow-2xl z-10 flex flex-col">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-3 right-3 p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
            <SidebarContent compact={false} />
          </div>
        </div>
      )}

      {/* Main Content Wrapper */}
      <div className="flex-1 flex flex-col min-w-0 p-2 sm:p-3 lg:p-4">
        <div className="flex-1 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col overflow-hidden">
          {/* Top Breadcrumb Bar */}
          <header className="h-14 px-4 sm:px-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 min-w-0">
              <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-1.5 -ml-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
              >
                <Menu className="w-4 h-4" />
              </button>
              <button
                onClick={() => setActiveNav(navItems[0]?.id)}
                className="hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
              >
                <Home className="w-3.5 h-3.5" />
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 shrink-0" />
              <span className="font-medium text-slate-600 dark:text-slate-300 truncate">{roleLabel}</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 shrink-0" />
              <span className="font-semibold text-slate-900 dark:text-white truncate">
                {breadcrumbs || activeItemObj?.label || 'Dashboard'}
              </span>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {/* Theme Switch Pill */}
              <button
                onClick={() => setDarkMode(!darkMode)}
                className="inline-flex items-center gap-1 p-1 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-500 dark:text-slate-300 transition-colors"
                title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              >
                <span className={`p-1 rounded-full transition-colors ${darkMode ? 'bg-slate-700 text-blue-400' : ''}`}>
                  <Moon className="w-3.5 h-3.5" />
                </span>
                <span className={`p-1 rounded-full transition-colors ${!darkMode ? 'bg-white text-amber-500 shadow-sm' : ''}`}>
                  <Sun className="w-3.5 h-3.5" />
                </span>
              </button>

              {/* User Initials Avatar */}
              <div
                className="w-8 h-8 rounded-full bg-blue-50 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400 border border-blue-200/70 dark:border-blue-800 flex items-center justify-center text-xs font-bold"
                title={`${user?.name} (${user?.email})`}
              >
                {initials}
              </div>

              <button
                onClick={onLogout}
                className="lg:hidden p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Main Workspace Scroll Area */}
          <main className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 bg-[#FAFBFD] dark:bg-slate-900/60">
            {children}
          </main>
        </div>
      </div>

      {/* Floating AI Assistant */}
      <AiAdvisorWidget user={user} />
    </div>
  );
}
