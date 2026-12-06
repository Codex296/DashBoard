import { useMemo, useState } from 'react';
import { WifiOff, FlaskConical } from 'lucide-react';
import { Header, DashboardTab } from './components/Header';
import { SummaryStats } from './components/SummaryStats';
import { SystemStatusPanel } from './components/SystemStatusPanel';
import { LiveAlertFeed } from './features/alerts/LiveAlertFeed';
import { AlertDetailPanel } from './features/alerts/AlertDetailPanel';
import { AlertHistory } from './features/alerts/AlertHistory';
import { AnalyticsPanel } from './features/analytics/AnalyticsPanel';
import { SosMap } from './features/map/SosMap';
import { JudgeModePage } from './features/judge/JudgeModePage';
import { createJudgeDemoAlerts } from './features/judge/demoAlerts';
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
    dismissAlert,
    clearQueue,
  } = useSosDashboard();

  const [activeTab, setActiveTab] = useState<DashboardTab>('operations');
  const [presentationMode, setPresentationMode] = useState<boolean>(false);
  const [judgeDemoEnabled, setJudgeDemoEnabled] = useState<boolean>(false);
  const [demoAlerts, setDemoAlerts] = useState<SosAlert[]>(() => createJudgeDemoAlerts());
  const [selectedPacketId, setSelectedPacketId] = useState<string | null>(null);
  const [focusRequestTick, setFocusRequestTick] = useState<number>(0);

  const displayedAlerts = judgeDemoEnabled ? demoAlerts : alerts;
  const summary = useMemo(() => computeSummaryStats(displayedAlerts), [displayedAlerts]);

  const selectedAlert = useMemo(() => {
    if (!selectedPacketId) return null;
    return displayedAlerts.find((a) => a.packetId === selectedPacketId) ?? null;
  }, [displayedAlerts, selectedPacketId]);

  const handleSelectAlert = (alert: SosAlert) => {
    setSelectedPacketId(alert.packetId);
    setFocusRequestTick((t) => t + 1);
    if (activeTab !== 'operations') {
      setActiveTab('operations');
    }
  };

  const handleDismissAlert = async (packetId: string) => {
    if (judgeDemoEnabled) {
      setDemoAlerts((prev) => prev.filter((a) => a.packetId !== packetId));
    } else {
      await dismissAlert(packetId);
    }
    if (selectedPacketId === packetId) {
      setSelectedPacketId(null);
    }
  };

  const handleClearQueue = async () => {
    if (judgeDemoEnabled) {
      setDemoAlerts([]);
    } else {
      await clearQueue();
    }
    setSelectedPacketId(null);
  };

  return (
    <div className="min-h-screen bg-[#121212] text-[#F0EDE8] flex flex-col">
      <Header
        backendStatus={backendStatus}
        lastRefreshMs={lastRefreshMs}
        isPolling={isPolling}
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          if (tab !== 'judge') setPresentationMode(false);
        }}
        onManualRefresh={refreshNow}
        totalAlerts={displayedAlerts.length}
        judgeDemoEnabled={judgeDemoEnabled}
        onToggleJudgeDemo={() => {
          setJudgeDemoEnabled((prev) => !prev);
          setSelectedPacketId(null);
        }}
      />

      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 lg:px-6 py-4 space-y-4">
        {judgeDemoEnabled && activeTab !== 'judge' && (
          <div
            data-testid="judge-demo-banner"
            className="bg-[#EAB308]/15 border border-[#EAB308]/40 rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#EAB308]"
          >
            <div className="flex items-center gap-2">
              <FlaskConical className="w-4 h-4 shrink-0" />
              <span>
                <strong>SIMULATED JUDGE DATA ACTIVE:</strong> Displaying 5 local demo SOS alerts
                (explicit GPS, null accuracy, LOC fallback, direct 0-hop, and no-GPS) on the Map,
                Feed, Analytics, and History. Real SQLite database is untouched.
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setJudgeDemoEnabled(false);
                setSelectedPacketId(null);
              }}
              className="px-2.5 py-1 rounded bg-[#EAB308] text-[#121212] font-semibold cursor-pointer"
            >
              Exit Demo Data (Show Live Data)
            </button>
          </div>
        )}
        {backendStatus === 'disconnected' && (
          <div
            role="alert"
            className="bg-[#E5484D]/10 border border-[#E5484D]/40 rounded-lg px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-[#E5484D]"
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

        {activeTab !== 'judge' && <SummaryStats summary={summary} />}

        {activeTab === 'operations' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <div className="lg:col-span-8 min-h-[460px] lg:h-[580px]">
                <SosMap
                  alerts={displayedAlerts}
                  selectedPacketId={selectedPacketId}
                  focusRequestTick={focusRequestTick}
                  onSelectAlert={handleSelectAlert}
                />
              </div>
              <div className="lg:col-span-4 min-h-[380px] lg:h-[580px]">
                <LiveAlertFeed
                  alerts={displayedAlerts}
                  selectedPacketId={selectedPacketId}
                  onSelectAlert={handleSelectAlert}
                  onDismissAlert={handleDismissAlert}
                  onClearQueue={handleClearQueue}
                />
              </div>
            </div>

            <AlertDetailPanel
              alert={selectedAlert}
              onClose={() => setSelectedPacketId(null)}
              onDismiss={handleDismissAlert}
            />
          </div>
        )}

        {activeTab === 'analytics' && <AnalyticsPanel alerts={displayedAlerts} />}

        {activeTab === 'history' && (
          <AlertHistory
            alerts={displayedAlerts}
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

        {activeTab === 'judge' && (
          <JudgeModePage
            alerts={alerts}
            presentationMode={presentationMode}
            onTogglePresentationMode={() => setPresentationMode((v) => !v)}
          />
        )}
      </main>
    </div>
  );
}

export default App;
