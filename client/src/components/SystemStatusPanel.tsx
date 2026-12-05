import React from 'react';
import { Server, Database, Activity, RefreshCw, Layers, Info } from 'lucide-react';
import { BackendConnectionStatus } from '../types/alert';
import { formatTimestamp } from '../utils/formatters';

interface SystemStatusPanelProps {
  backendStatus: BackendConnectionStatus;
  databaseStatus: 'connected' | 'unavailable' | 'unknown';
  isPolling: boolean;
  lastRefreshMs: number | null;
  totalAlerts: number;
  errorMessage: string | null;
}

export const SystemStatusPanel: React.FC<SystemStatusPanelProps> = ({
  backendStatus,
  databaseStatus,
  isPolling,
  lastRefreshMs,
  totalAlerts,
  errorMessage,
}) => {
  const items = [
    {
      label: 'Backend API Health',
      value:
        backendStatus === 'connected'
          ? 'Healthy (HTTP 200)'
          : backendStatus === 'checking'
            ? 'Checking...'
            : 'Disconnected',
      ok: backendStatus === 'connected',
      Icon: Server,
    },
    {
      label: 'SQLite Database Health',
      value:
        databaseStatus === 'connected'
          ? 'Connected (better-sqlite3)'
          : databaseStatus === 'unavailable'
            ? 'Unavailable'
            : 'Unknown',
      ok: databaseStatus === 'connected',
      Icon: Database,
    },
    {
      label: 'API Polling Status',
      value: isPolling ? 'Active (Every 2 seconds)' : 'Stopped',
      ok: isPolling,
      Icon: Activity,
    },
    {
      label: 'Last Successful Refresh',
      value: lastRefreshMs ? formatTimestamp(lastRefreshMs) : 'Never',
      ok: lastRefreshMs !== null,
      Icon: RefreshCw,
    },
    {
      label: 'Total Alerts Loaded',
      value: `${totalAlerts} alert${totalAlerts === 1 ? '' : 's'}`,
      ok: true,
      Icon: Layers,
    },
  ];

  return (
    <div className="bg-[#111C2E] border border-slate-800 rounded-lg p-5 space-y-4">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div>
          <h2 className="text-base font-semibold text-[#F8FAFC]">System Status</h2>
          <p className="text-xs text-[#94A3B8]">
            Backend service, SQLite persistence, and polling diagnostics
          </p>
        </div>
      </div>

      {errorMessage && (
        <div className="bg-[#EF4444]/10 border border-[#EF4444]/40 text-[#EF4444] rounded-md px-3 py-2 text-xs">
          Last polling error: {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {items.map((item) => {
          const Icon = item.Icon;
          return (
            <div
              key={item.label}
              className="bg-[#17243A] border border-slate-700/60 rounded-lg p-4 flex items-start gap-3"
            >
              <div
                className={`p-2 rounded-md ${
                  item.ok ? 'bg-[#22C55E]/15 text-[#22C55E]' : 'bg-[#EF4444]/15 text-[#EF4444]'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs text-[#94A3B8]">{item.label}</p>
                <p className="text-sm font-semibold text-[#F8FAFC] mt-0.5">{item.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-[#17243A]/70 border border-slate-700/60 rounded-lg p-3.5 flex items-start gap-2.5 text-xs text-[#94A3B8]">
        <Info className="w-4 h-4 text-[#38BDF8] shrink-0 mt-0.5" />
        <p>
          <strong className="text-[#F8FAFC]">Network Scope Notice:</strong> Backend connectivity
          only reflects the dispatch server and SQLite database. This website cannot directly
          observe the offline Android mesh network or guarantee message delivery.
        </p>
      </div>
    </div>
  );
};
