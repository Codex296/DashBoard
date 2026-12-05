import React, { useEffect, useState } from 'react';
import { Radio, RefreshCw, Wifi, WifiOff, Clock, Activity, Presentation, FlaskConical } from 'lucide-react';
import { BackendConnectionStatus } from '../types/alert';
import { formatTimeShort } from '../utils/formatters';

export type DashboardTab = 'operations' | 'analytics' | 'history' | 'status' | 'judge';

interface HeaderProps {
  backendStatus: BackendConnectionStatus;
  lastRefreshMs: number | null;
  isPolling: boolean;
  activeTab: DashboardTab;
  onTabChange: (tab: DashboardTab) => void;
  onManualRefresh: () => void;
  totalAlerts: number;
  judgeDemoEnabled: boolean;
  onToggleJudgeDemo: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  backendStatus,
  lastRefreshMs,
  isPolling,
  activeTab,
  onTabChange,
  onManualRefresh,
  totalAlerts,
  judgeDemoEnabled,
  onToggleJudgeDemo,
}) => {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const currentDateTime = new Date(nowMs).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const statusConfig = {
    connected: {
      label: 'Backend Connected',
      classes: 'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/40',
      dot: 'bg-[#22C55E]',
      Icon: Wifi,
    },
    checking: {
      label: 'Checking Backend...',
      classes: 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/40',
      dot: 'bg-[#F59E0B]',
      Icon: Activity,
    },
    disconnected: {
      label: 'Backend Disconnected',
      classes: 'bg-[#EF4444]/15 text-[#EF4444] border-[#EF4444]/40',
      dot: 'bg-[#EF4444]',
      Icon: WifiOff,
    },
  }[backendStatus];

  const StatusIcon = statusConfig.Icon;

  const tabs: { id: DashboardTab; label: string; badge?: number; highlight?: boolean }[] = [
    { id: 'operations', label: 'Command Map' },
    { id: 'analytics', label: 'Analytics' },
    { id: 'history', label: 'Alert History', badge: totalAlerts },
    { id: 'status', label: 'System Status' },
    { id: 'judge', label: 'Judge Mode', highlight: true },
  ];

  return (
    <header className="bg-[#111C2E] border-b border-slate-800 px-4 lg:px-6 py-3">
      <div className="max-w-[1600px] mx-auto flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#EF4444]/15 border border-[#EF4444]/40 flex items-center justify-center text-[#EF4444]">
              <Radio className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-wider text-[#F8FAFC]">HOPLINK</h1>
                <span className="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-[#38BDF8]/15 text-[#38BDF8] border border-[#38BDF8]/30">
                  Prototype
                </span>
              </div>
              <p className="text-xs text-[#94A3B8]">Emergency Dispatch Dashboard</p>
            </div>
          </div>

          {/* Status & Clock */}
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div
              data-testid="backend-status-badge"
              className={`flex items-center gap-2 px-3 py-1.5 rounded-md border font-medium ${statusConfig.classes}`}
            >
              <span className={`w-2 h-2 rounded-full ${statusConfig.dot}`} />
              <StatusIcon className="w-3.5 h-3.5" />
              <span>{statusConfig.label}</span>
            </div>

            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#17243A] border border-slate-700/70 text-[#94A3B8]">
              <Activity className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>{isPolling ? 'Polling: 2s' : 'Polling Stopped'}</span>
            </div>

            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#17243A] border border-slate-700/70 text-[#94A3B8]">
              <RefreshCw className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>Last Refresh: {formatTimeShort(lastRefreshMs)}</span>
            </div>

            <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#17243A] border border-slate-700/70 text-[#F8FAFC] font-mono">
              <Clock className="w-3.5 h-3.5 text-[#94A3B8]" />
              <span>{currentDateTime}</span>
            </div>

            <button
              type="button"
              onClick={onManualRefresh}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#17243A] hover:bg-slate-700/80 border border-slate-700 text-[#F8FAFC] transition-colors cursor-pointer"
              title="Refresh alerts now"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex items-center gap-1 border-t border-slate-800/80 pt-2 overflow-x-auto">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`nav-tab-${tab.id}`}
                onClick={() => onTabChange(tab.id)}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                  isActive
                    ? tab.highlight
                      ? 'bg-[#F59E0B]/20 text-[#F59E0B] border border-[#F59E0B]/50'
                      : 'bg-[#38BDF8]/15 text-[#38BDF8] border border-[#38BDF8]/40'
                    : tab.highlight
                      ? 'text-[#F59E0B] hover:bg-[#F59E0B]/10 border border-[#F59E0B]/30'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#17243A]'
                }`}
              >
                {tab.highlight && <Presentation className="w-3.5 h-3.5" />}
                <span>{tab.label}</span>
                {typeof tab.badge === 'number' && (
                  <span className="px-1.5 py-0.2 rounded bg-slate-800 text-[#F8FAFC] text-[10px]">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}

          {activeTab !== 'judge' && (
            <button
              type="button"
              data-testid="toggle-judge-map-demo"
              onClick={onToggleJudgeDemo}
              className={`ml-auto px-3 py-1.5 rounded-md text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer border ${
                judgeDemoEnabled
                  ? 'bg-[#F59E0B] text-[#071018] border-[#F59E0B]'
                  : 'bg-[#17243A] text-[#F59E0B] border-[#F59E0B]/40 hover:bg-[#F59E0B]/10'
              }`}
              title="Toggle simulated SOS alerts on the Map, Feed, Analytics, and History without writing to the database"
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>{judgeDemoEnabled ? 'Judge Map Demo: ON' : 'Judge Map Demo: OFF'}</span>
            </button>
          )}
        </nav>
      </div>
    </header>
  );
};
