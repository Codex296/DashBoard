import { useMemo, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { Header, DashboardTab } from './components/Header';
import { SummaryStats } from './components/SummaryStats';
import { SystemStatusPanel } from './components/SystemStatusPanel';
import { LiveAlertFeed } from './features/alerts/LiveAlertFeed';
import { AlertDetailPanel } from './features/alerts/AlertDetailPanel';
import { AlertHistory } from './features/alerts/AlertHistory';
import { AnalyticsPanel } from './features/analytics/AnalyticsPanel';
import { SosMap } from './features/map/SosMap';
import { useSosDashboard } from './hooks/useSosDashboard';
import { computeSummaryStats } from './utils/formatters';
import { SosAlert } from './types/alert';

export function App() {
  const {
    alerts,
    backendStatus,
    databaseStatus,
    lastRefreshMs,
    errorMessage,
    isPolling,
    refreshNow,
  } = useSosDashboard();

  const [activeTab, setActiveTab] = useState<DashboardTab>('operations');
  const [selectedPacketId, setSelectedPacketId] = useState<string | null>(null);
  const [focusRequestTick, setFocusRequestTick] = useState<number>(0);

  const summary = useMemo(() => computeSummaryStats(alerts), [alerts]);

  const selectedAlert = useMemo(() => {
    if (!selectedPacketId) return null;
    return alerts.find((a) => a.packetId === selectedPacketId) ?? null;
  }, [alerts, selectedPacketId]);

  const handleSelectAlert = (alert: SosAlert) => {
    setSelectedPacketId(alert.packetId);
    setFocusRequestTick((t) => t + 1);
    if (activeTab !== 'operations') {
      setActiveTab('operations');
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Header
        backendStatus={backendStatus}
        lastRefreshMs={lastRefreshMs}
        isPolling={isPolling}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onManualRefresh={refreshNow}
        totalAlerts={alerts.length}
      />

      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 lg:px-6 py-4 space-y-4">
        {backendStatus === 'disconnected' && (
          <div
            role="alert"
            className="bg-[#EF4444]/10 border border-[#EF4444]/40 rounded-lg px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-[#EF4444]"
          >
            <div className="flex items-center gap-2">
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>
                <strong>Backend Disconnected:</strong> Unable to reach dispatch API. Existing
                loaded alerts are preserved while retrying every 2 seconds.
              </span>
            </div>
            {errorMessage && <span className="hidden md:inline font-mono">{errorMessage}</span>}
          </div>
        )}

        <SummaryStats summary={summary} />

        {activeTab === 'operations' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <div className="lg:col-span-8 min-h-[460px] lg:h-[580px]">
                <SosMap
                  alerts={alerts}
                  selectedPacketId={selectedPacketId}
                  focusRequestTick={focusRequestTick}
                  onSelectAlert={handleSelectAlert}
                />
              </div>
              <div className="lg:col-span-4 min-h-[380px] lg:h-[580px]">
                <LiveAlertFeed
                  alerts={alerts}
                  selectedPacketId={selectedPacketId}
                  onSelectAlert={handleSelectAlert}
                />
              </div>
            </div>

            <AlertDetailPanel
              alert={selectedAlert}
              onClose={() => setSelectedPacketId(null)}
            />
          </div>
        )}

        {activeTab === 'analytics' && <AnalyticsPanel alerts={alerts} />}

        {activeTab === 'history' && (
          <AlertHistory
            alerts={alerts}
            selectedPacketId={selectedPacketId}
            onSelectAlert={handleSelectAlert}
          />
        )}

        {activeTab === 'status' && (
          <SystemStatusPanel
            backendStatus={backendStatus}
            databaseStatus={databaseStatus}
            isPolling={isPolling}
            lastRefreshMs={lastRefreshMs}
            totalAlerts={alerts.length}
            errorMessage={errorMessage}
          />
        )}
      </main>
    </div>
  );
}

export default App;
