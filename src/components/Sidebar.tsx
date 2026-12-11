import React from 'react';
import {
  BarChart3,
  Beef,
  ChevronLeft,
  ChevronRight,
  FilePlus2,
  LayoutDashboard,
  LogOut,
  Moon,
  RefreshCw,
  Sun,
  Table2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { DateRange, NavSection, ThemeMode } from '../types';
import { MiniCalendarRange } from './MiniCalendarRange';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  dateRange: DateRange;
  minDate: string;
  maxDate: string;
  activeDates: Set<string>;
  onChangeDateRange: (next: DateRange) => void;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Ringkasan Dashboard', icon: LayoutDashboard },
  { id: 'analytics3d', label: 'Analitik Lanjutan', icon: BarChart3 },
  { id: 'customers', label: 'Performa Customer', icon: Users },
  { id: 'table', label: 'Data Pekerjaan', icon: Table2 },
  { id: 'input', label: 'Input Data Baru', icon: FilePlus2 },
  { id: 'sync', label: 'Sinkronisasi Data', icon: RefreshCw },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelectSection,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  theme,
  onToggleTheme,
  dateRange,
  minDate,
  maxDate,
  activeDates,
  onChangeDateRange,
}) => {
  const { user, logout } = useAuth();

  const initials = (user?.fullName || user?.username || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const renderContent = (isMobileDrawer: boolean) => {
    const isCollapsed = !isMobileDrawer && collapsed;

    return (
      <div className="flex flex-col h-full bg-white dark:bg-[#16181D] text-zinc-700 dark:text-zinc-200 border-r border-zinc-200 dark:border-zinc-800 select-none">
        {/* Top Brand + Collapse Toggle */}
        <div
          className={`flex items-center ${
            isCollapsed ? 'justify-center px-2' : 'justify-between px-4'
          } py-3.5 border-b border-zinc-200 dark:border-zinc-800`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-[#B91C1C] flex items-center justify-center shrink-0">
              <Beef className="h-4 w-4 text-white" />
            </div>
            {!isCollapsed && (
              <div className="min-w-0">
                <div className="text-xs font-semibold text-zinc-900 dark:text-white truncate">
                  Butcher Warehouse
                </div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                  Laporan Operasional
                </div>
              </div>
            )}
          </div>

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Tutup menu"
              className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={isCollapsed ? 'Perlebar sidebar' : 'Ciutkan sidebar'}
              title={isCollapsed ? 'Perlebar sidebar' : 'Ciutkan sidebar'}
              className="hidden lg:inline-flex p-1.5 rounded-md text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto no-scrollbar px-2.5 py-2.5 space-y-0.5">
          {!isCollapsed && (
            <div className="px-2.5 pb-1 text-[11px] font-medium text-zinc-400 dark:text-zinc-500">
              Navigasi
            </div>
          )}

          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={isCollapsed ? item.label : undefined}
                onClick={() => {
                  onSelectSection(item.id);
                  if (isMobileDrawer) onCloseMobile();
                }}
                className={`relative w-full flex items-center ${
                  isCollapsed ? 'justify-center px-2' : 'justify-start px-3'
                } gap-2.5 py-2 rounded-lg text-[13px] transition-colors ${
                  active
                    ? 'bg-zinc-100 dark:bg-zinc-800/90 text-zinc-900 dark:text-white font-semibold'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 font-medium'
                }`}
              >
                {active && !isCollapsed && (
                  <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[#B91C1C]" />
                )}
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-[#B91C1C] dark:text-rose-400' : 'text-zinc-400 dark:text-zinc-500'
                  }`}
                />
                {!isCollapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}

          {/* Embedded Mini Calendar Widget inside Sidebar */}
          {!isCollapsed && (
            <div className="pt-3 mt-3 border-t border-zinc-200 dark:border-zinc-800">
              <MiniCalendarRange
                variant="compact"
                dateRange={dateRange}
                minDate={minDate}
                maxDate={maxDate}
                activeDates={activeDates}
                onChange={onChangeDateRange}
              />
            </div>
          )}
        </nav>

        {/* Bottom User Profile + Theme + Logout */}
        <div className="p-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
            className={`w-full flex items-center ${
              isCollapsed ? 'justify-center px-2' : 'justify-between px-3'
            } py-2 rounded-lg bg-zinc-50 dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300 transition-colors`}
          >
            {!isCollapsed && <span>{theme === 'dark' ? 'Mode Gelap' : 'Mode Terang'}</span>}
            {theme === 'dark' ? (
              <Moon className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
            ) : (
              <Sun className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
            )}
          </button>

          <div
            className={`flex items-center ${
              isCollapsed ? 'justify-center flex-col gap-2' : 'justify-between gap-2'
            } p-2 rounded-lg bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-7 w-7 rounded-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 flex items-center justify-center text-[11px] font-semibold shrink-0">
                {initials}
              </div>
              {!isCollapsed && (
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                    {user?.fullName || user?.username}
                  </div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                    @{user?.username} · {user?.role}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={logout}
              title="Keluar (Logout)"
              aria-label="Keluar (Logout)"
              className="p-1.5 rounded-md text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors shrink-0"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {renderContent(false)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-64 max-w-[85vw] h-full shadow-xl">
            {renderContent(true)}
          </div>
        </div>
      )}
    </>
  );
};
