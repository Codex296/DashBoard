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
      classes: 'bg-[#EAB308]/15 text-[#EAB308] border-[#EAB308]/40',
      dot: 'bg-[#EAB308]',
      Icon: Activity,
    },
    disconnected: {
      label: 'Backend Disconnected',
      classes: 'bg-[#E5484D]/15 text-[#E5484D] border-[#E5484D]/40',
      dot: 'bg-[#E5484D]',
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
    <header className="bg-[#181818] border-b border-[#383838] px-4 lg:px-6 py-3">
      <div className="max-w-[1600px] mx-auto flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#E5484D]/15 border border-[#E5484D]/40 flex items-center justify-center text-[#E5484D]">
              <Radio className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-wider text-[#F0EDE8]">HOPLINK</h1>
                <span className="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-[#F97316]/15 text-[#F97316] border border-[#F97316]/40">
                  Prototype
                </span>
              </div>
              <p className="text-xs text-[#A3A3A3]">Emergency Dispatch Dashboard</p>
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

            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#202020] border border-[#383838] text-[#A3A3A3]">
              <Activity className="w-3.5 h-3.5 text-[#F97316]" />
              <span>{isPolling ? 'Polling: 2s' : 'Polling Stopped'}</span>
            </div>

            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#202020] border border-[#383838] text-[#A3A3A3]">
              <RefreshCw className="w-3.5 h-3.5 text-[#F97316]" />
              <span>Last Refresh: {formatTimeShort(lastRefreshMs)}</span>
            </div>

            <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#202020] border border-[#383838] text-[#F0EDE8] font-mono">
              <Clock className="w-3.5 h-3.5 text-[#A3A3A3]" />
              <span>{currentDateTime}</span>
            </div>

            <button
              type="button"
              onClick={onManualRefresh}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#202020] hover:bg-[#343434] border border-[#383838] text-[#F0EDE8] transition-colors cursor-pointer"
              title="Refresh alerts now"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex items-center gap-1 border-t border-[#383838] pt-2 overflow-x-auto">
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
                      ? 'bg-[#F97316]/20 text-[#F97316] border border-[#F97316]/50'
                      : 'bg-[#F97316]/15 text-[#F97316] border border-[#F97316]/40'
                    : tab.highlight
                      ? 'text-[#F97316] hover:bg-[#F97316]/10 border border-[#F97316]/30'
                      : 'text-[#A3A3A3] hover:text-[#F0EDE8] hover:bg-[#202020]'
                }`}
              >
                {tab.highlight && <Presentation className="w-3.5 h-3.5" />}
                <span>{tab.label}</span>
                {typeof tab.badge === 'number' && (
                  <span className="px-1.5 py-0.2 rounded bg-[#343434] text-[#F0EDE8] text-[10px]">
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
                  ? 'bg-[#EAB308] text-[#121212] border-[#EAB308]'
                  : 'bg-[#202020] text-[#EAB308] border-[#EAB308]/40 hover:bg-[#EAB308]/10'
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
