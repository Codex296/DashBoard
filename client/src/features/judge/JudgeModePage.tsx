import React, { useEffect, useMemo, useState } from 'react';
import { Maximize2, Minimize2, Presentation, Radio, AlertCircle } from 'lucide-react';
import { SosAlert } from '../../types/alert';
import { getEffectiveCoordinates } from '../../utils/formatters';
import {
  PRESET_SOS_MESSAGES,
  SCENARIOS,
  SIMULATED_COORDINATES,
} from './scenarios';
import { buildRecordedReplayModel, computeSimulatedRoute } from './routeEngine';
import { JudgeSubMode, ScenarioId, SimLink, SimNode } from './types';
import { useRouteAnimation } from './useRouteAnimation';
import { NetworkTopology } from './NetworkTopology';
import { SimulationControls } from './SimulationControls';
import { ScenarioSelector } from './ScenarioSelector';
import { RealAlertSelector } from './RealAlertSelector';
import { InspectedPacket, PacketInspector } from './PacketInspector';
import { SimulationResults } from './SimulationResults';

interface JudgeModePageProps {
  alerts: SosAlert[];
  presentationMode: boolean;
  onTogglePresentationMode: () => void;
}

export const JudgeModePage: React.FC<JudgeModePageProps> = ({
  alerts,
  presentationMode,
  onTogglePresentationMode,
}) => {
  const [subMode, setSubMode] = useState<JudgeSubMode>('mock');
  const [scenarioId, setScenarioId] = useState<ScenarioId>('multi_hop');

  // Mock topology state (completely isolated from real alerts / SQLite)
  const [simNodes, setSimNodes] = useState<SimNode[]>(() =>
    SCENARIOS.multi_hop.nodes.map((n) => ({ ...n }))
  );
  const [simLinks, setSimLinks] = useState<SimLink[]>(() =>
    SCENARIOS.multi_hop.links.map((l) => ({ ...l }))
  );
  const [simMessage, setSimMessage] = useState<string>(PRESET_SOS_MESSAGES[0]);
  const [simGpsEnabled, setSimGpsEnabled] = useState<boolean>(true);
  const [simCreatedAtMs, setSimCreatedAtMs] = useState<number>(() => Date.now());
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>('node-a');

  // Real SOS replay selection
  const [selectedRealPacketId, setSelectedRealPacketId] = useState<string | null>(
    () => alerts[0]?.packetId ?? null
  );

  // Keep a valid real alert selected if alerts load after mount
  useEffect(() => {
    if (!selectedRealPacketId && alerts.length > 0) {
      setSelectedRealPacketId(alerts[0].packetId);
    }
  }, [alerts, selectedRealPacketId]);

  const handleSelectScenario = (id: ScenarioId) => {
    const def = SCENARIOS[id];
    setScenarioId(id);
    setSimNodes(def.nodes.map((n) => ({ ...n })));
    setSimLinks(def.links.map((l) => ({ ...l })));
    setSelectedNodeId(def.defaultSenderId);
    setSimCreatedAtMs(Date.now());
  };

  const handleResetTopology = () => {
    handleSelectScenario(scenarioId);
  };

  const handleMoveNode = (nodeId: string, x: number, y: number) => {
    setSimNodes((prev) => prev.map((n) => (n.id === nodeId ? { ...n, x, y } : n)));
  };

  const handleUpdateNode = (
    nodeId: string,
    patch: Partial<Pick<SimNode, 'role' | 'online' | 'hasInternet'>>
  ) => {
    setSimNodes((prev) => prev.map((n) => (n.id === nodeId ? { ...n, ...patch } : n)));
  };

  const handleAddNode = () => {
    const count = simNodes.filter((n) => n.role !== 'dashboard').length;
    const code = String.fromCharCode(65 + Math.min(25, count));
    const newId = `sim-node-${Date.now()}`;
    const newNode: SimNode = {
      id: newId,
      code,
      name: `Phone ${code}`,
      role: 'relay',
      online: true,
      hasInternet: false,
      batteryPct: 80,
      x: 450,
      y: 120,
      coverageRadius: 90,
    };
    setSimNodes((prev) => [...prev, newNode]);
    setSelectedNodeId(newId);
  };

  const handleRemoveNode = (nodeId: string) => {
    setSimNodes((prev) => prev.filter((n) => n.id !== nodeId));
    setSimLinks((prev) => prev.filter((l) => l.from !== nodeId && l.to !== nodeId));
    if (selectedNodeId === nodeId) {
      setSelectedNodeId(null);
    }
  };

  const handleAddLink = (fromId: string, toId: string) => {
    const exists = simLinks.some(
      (l) => (l.from === fromId && l.to === toId) || (l.from === toId && l.to === fromId)
    );
    if (exists) return;
    setSimLinks((prev) => [
      ...prev,
      { id: `sim-link-${fromId}-${toId}-${Date.now()}`, from: fromId, to: toId },
    ]);
  };

  const handleRemoveLink = (linkId: string) => {
    setSimLinks((prev) => prev.filter((l) => l.id !== linkId));
  };

  // Compute route for Mock Mode
  const senderId = SCENARIOS[scenarioId].defaultSenderId;
  const mockComputation = useMemo(
    () => computeSimulatedRoute(simNodes, simLinks, senderId),
    [simNodes, simLinks, senderId]
  );

  // Compute model for Real SOS Route Replay
  const selectedRealAlert = useMemo(
    () => alerts.find((a) => a.packetId === selectedRealPacketId) ?? null,
    [alerts, selectedRealPacketId]
  );

  const replayModel = useMemo(
    () => (selectedRealAlert ? buildRecordedReplayModel(selectedRealAlert) : null),
    [selectedRealAlert]
  );

  const activeNodes = subMode === 'mock' ? simNodes : replayModel?.nodes ?? [];
  const activeLinks = subMode === 'mock' ? simLinks : replayModel?.links ?? [];
  const activeComputation =
    subMode === 'mock'
      ? mockComputation
      : replayModel?.computation ?? {
          steps: [],
          routeNodeIds: [],
          gatewayNodeId: null,
          finalState: 'READY' as const,
          hopCount: 0,
          blockedAtNodeId: null,
          blockedReason: null,
          hasAlternateRoute: false,
        };

  const resetKey =
    subMode === 'mock'
      ? `mock:${scenarioId}:${simNodes.map((n) => `${n.id}-${n.online}-${n.hasInternet}`).join(',')}:${simLinks.map((l) => l.id).join(',')}`
      : `replay:${selectedRealPacketId ?? 'none'}`;

  const animation = useRouteAnimation(activeComputation.steps, resetKey);

  // Build inspected packet view
  const inspectedPacket: InspectedPacket = useMemo(() => {
    const nodesMap = new Map(activeNodes.map((n) => [n.id, n]));
    const currentNodeName = animation.hasStarted && animation.currentStep
      ? nodesMap.get(animation.currentStep.currentNodeId)?.name ?? animation.currentStep.currentNodeId
      : activeNodes[0]?.name ?? 'Unavailable';

    if (subMode === 'mock') {
      const senderNode = nodesMap.get(senderId);
      const gwNode = activeComputation.gatewayNodeId
        ? nodesMap.get(activeComputation.gatewayNodeId)
        : null;
      const hopPathNames = activeComputation.routeNodeIds
        .filter((id) => id !== 'dashboard')
        .map((id) => nodesMap.get(id)?.name ?? id);

      return {
        packetId: `sim-${scenarioId}-001`,
        senderName: senderNode?.name ?? 'Phone A',
        senderNodeId: senderNode?.id ?? 'node-a',
        message: simMessage,
        createdAtMs: simCreatedAtMs,
        currentNodeName,
        currentHop: animation.hasStarted ? animation.currentStep?.hopNumber ?? 0 : 0,
        totalHops: activeComputation.hopCount,
        hopPath: hopPathNames,
        gatewayName: gwNode?.name ?? 'None reachable',
        deliveryState: animation.hasStarted
          ? animation.currentStep?.deliveryState ?? 'IN_TRANSIT'
          : 'READY',
        gpsAvailable: simGpsEnabled,
        latitude: simGpsEnabled ? SIMULATED_COORDINATES.latitude : null,
        longitude: simGpsEnabled ? SIMULATED_COORDINATES.longitude : null,
        accuracyMeters: simGpsEnabled ? SIMULATED_COORDINATES.accuracyMeters : null,
        isSimulated: true,
      };
    }

    // Real SOS Route Replay
    if (!selectedRealAlert) {
      return {
        packetId: 'None selected',
        senderName: 'Unavailable',
        senderNodeId: 'Unavailable',
        message: 'Select a real SOS alert above to inspect and replay its recorded route.',
        createdAtMs: Date.now(),
        currentNodeName: 'Unavailable',
        currentHop: 0,
        totalHops: 0,
        hopPath: [],
        gatewayName: 'Unavailable',
        deliveryState: 'READY',
        gpsAvailable: false,
        latitude: null,
        longitude: null,
        accuracyMeters: null,
        isSimulated: false,
      };
    }

    const coords = getEffectiveCoordinates(selectedRealAlert);
    return {
      packetId: selectedRealAlert.packetId,
      senderName: selectedRealAlert.senderName,
      senderNodeId: selectedRealAlert.senderNodeId,
      message: selectedRealAlert.message,
      createdAtMs: selectedRealAlert.createdAtMs,
      currentNodeName,
      currentHop: animation.hasStarted ? animation.currentStep?.hopNumber ?? 0 : 0,
      totalHops: selectedRealAlert.hopCount,
      hopPath: selectedRealAlert.hopPath,
      gatewayName: selectedRealAlert.gatewayName,
      deliveryState: animation.hasStarted
        ? animation.currentStep?.deliveryState ?? 'IN_TRANSIT'
        : 'READY',
      gpsAvailable: coords !== null,
      latitude: coords?.latitude ?? null,
      longitude: coords?.longitude ?? null,
      accuracyMeters: selectedRealAlert.accuracyMeters,
      isSimulated: false,
    };
  }, [
    subMode,
    activeNodes,
    animation.hasStarted,
    animation.currentStep,
    senderId,
    activeComputation,
    scenarioId,
    simMessage,
    simCreatedAtMs,
    simGpsEnabled,
    selectedRealAlert,
  ]);

  const selectedNode = useMemo(
    () => activeNodes.find((n) => n.id === selectedNodeId) ?? null,
    [activeNodes, selectedNodeId]
  );

  return (
    <div
      data-testid="judge-mode-page"
      className={
        presentationMode
          ? 'fixed inset-0 z-50 bg-[#121212] overflow-y-auto p-4 lg:p-6 space-y-4'
          : 'space-y-4'
      }
    >
      {/* Top Banner & Mode Selector */}
      <div className="bg-[#202020] border border-[#383838] rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <Presentation className="w-5 h-5 text-[#F97316]" />
            <h2 className="text-base font-bold text-[#F0EDE8]">
              Judge Mode — Multi-Hop SOS Network Demonstration
            </h2>
          </div>
          <p className="text-xs text-[#A3A3A3] mt-1">
            Interactive visualization of how offline HopLink devices relay SOS packets to an
            internet-connected gateway, or replay recorded routes from actual received alerts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Sub-mode switcher */}
          <div className="flex items-center rounded-md overflow-hidden border border-[#383838]">
            <button
              type="button"
              onClick={() => setSubMode('mock')}
              data-testid="mode-btn-mock"
              className={`px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                subMode === 'mock'
                  ? 'bg-[#EAB308] text-[#121212]'
                  : 'bg-[#343434] text-[#A3A3A3] hover:text-[#F0EDE8]'
              }`}
            >
              MOCK NETWORK DEMO
            </button>
            <button
              type="button"
              onClick={() => setSubMode('replay')}
              data-testid="mode-btn-replay"
              className={`px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                subMode === 'replay'
                  ? 'bg-[#F97316] text-[#121212]'
                  : 'bg-[#343434] text-[#A3A3A3] hover:text-[#F0EDE8]'
              }`}
            >
              REAL SOS ROUTE REPLAY
            </button>
          </div>

          <button
            type="button"
            onClick={onTogglePresentationMode}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#343434] hover:bg-[#383838] border border-[#383838] text-xs text-[#F0EDE8] cursor-pointer"
          >
            {presentationMode ? (
              <>
                <Minimize2 className="w-3.5 h-3.5 text-[#F97316]" />
                Exit Presentation
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5 text-[#F97316]" />
                Presentation Mode
              </>
            )}
          </button>
        </div>
      </div>

      {/* Scenario or Real Alert Selector */}
      {subMode === 'mock' ? (
        <ScenarioSelector
          selectedScenarioId={scenarioId}
          onSelectScenario={handleSelectScenario}
        />
      ) : (
        <RealAlertSelector
          alerts={alerts}
          selectedPacketId={selectedRealPacketId}
          onSelectAlert={(id) => {
            setSelectedRealPacketId(id);
            setSelectedNodeId('rec-node-0');
          }}
        />
      )}

      {/* Recorded Route Unavailable Notice */}
      {subMode === 'replay' && selectedRealAlert && replayModel && !replayModel.hasRecordedRoute ? (
        <div className="bg-[#202020] border border-[#EAB308]/40 rounded-lg p-8 text-center space-y-2">
          <AlertCircle className="w-8 h-8 text-[#EAB308] mx-auto" />
          <h3 className="text-sm font-semibold text-[#F0EDE8]">Recorded route unavailable</h3>
          <p className="text-xs text-[#A3A3A3] max-w-md mx-auto">
            Packet <span className="font-mono text-[#F0EDE8]">{selectedRealAlert.packetId}</span>{' '}
            has an empty <code className="text-[#F97316]">hopPath</code>. No intermediate nodes
            are fabricated.
          </p>
        </div>
      ) : subMode === 'replay' && !selectedRealAlert ? (
        <div className="bg-[#202020] border border-[#383838] rounded-lg p-8 text-center space-y-2">
          <Radio className="w-8 h-8 text-[#A3A3A3]/50 mx-auto" />
          <h3 className="text-sm font-semibold text-[#F0EDE8]">No Real SOS Alert Selected</h3>
          <p className="text-xs text-[#A3A3A3]">
            Once a gateway uploads an SOS packet to <code className="text-[#F97316]">POST /api/sos</code>, select it above to replay its recorded route.
          </p>
        </div>
      ) : (
        /* Main Topology + Inspector Workspace */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-8 space-y-4">
            <NetworkTopology
              nodes={activeNodes}
              links={activeLinks}
              computation={activeComputation}
              currentStep={animation.currentStep}
              stepProgress={animation.stepProgress}
              hasStarted={animation.hasStarted}
              selectedNodeId={selectedNodeId}
              onSelectNode={setSelectedNodeId}
              editable={subMode === 'mock'}
              onMoveNode={handleMoveNode}
              onAddNode={handleAddNode}
              onAddLink={handleAddLink}
              onRemoveLink={handleRemoveLink}
              onResetTopology={handleResetTopology}
              modeBadge={subMode === 'mock' ? 'SIMULATED' : 'RECORDED ROUTE REPLAY'}
            />

            <SimulationControls
              isPlaying={animation.isPlaying}
              hasStarted={animation.hasStarted}
              isComplete={animation.isComplete}
              steps={activeComputation.steps}
              currentStepIndex={animation.currentStepIndex}
              stepProgress={animation.stepProgress}
              speed={animation.speed}
              totalHops={activeComputation.hopCount}
              onPlay={animation.play}
              onPause={animation.pause}
              onResume={animation.resume}
              onReplay={animation.replay}
              onReset={animation.reset}
              onPrevStep={animation.prevStep}
              onNextStep={animation.nextStep}
              onSpeedChange={animation.setSpeed}
              onJumpToStep={animation.jumpToStep}
            />

            <SimulationResults
              mode={subMode}
              computation={activeComputation}
              nodes={activeNodes}
              senderName={inspectedPacket.senderName}
              gpsEnabled={inspectedPacket.gpsAvailable}
              isComplete={animation.isComplete}
              hasStarted={animation.hasStarted}
            />
          </div>

          <div className="lg:col-span-4">
            <PacketInspector
              packet={inspectedPacket}
              canEditMessage={subMode === 'mock' && !animation.isPlaying}
              onMessageChange={setSimMessage}
              gpsEnabled={simGpsEnabled}
              onToggleGps={setSimGpsEnabled}
              selectedNode={selectedNode}
              canEditNodes={subMode === 'mock'}
              onUpdateNode={handleUpdateNode}
              onRemoveNode={handleRemoveNode}
            />
          </div>
        </div>
      )}

      {subMode === 'replay' && (
        <p className="text-[11px] text-[#A3A3A3] text-center">
          RECORDED ROUTE REPLAY: This visualization replays the recorded{' '}
          <code className="text-[#F97316]">hopPath</code> metadata from the stored packet; it is
          not a live capture or historical timing recording of Bluetooth radio transmissions.
        </p>
      )}
    </div>
  );
};
