import React from 'react';
import { CheckCircle2, AlertTriangle, Clock, ShieldAlert } from 'lucide-react';
import { RouteComputation, SimNode } from './types';

interface SimulationResultsProps {
  mode: 'mock' | 'replay';
  computation: RouteComputation;
  nodes: SimNode[];
  senderName: string;
  gpsEnabled: boolean;
  isComplete: boolean;
  hasStarted: boolean;
}

export const SimulationResults: React.FC<SimulationResultsProps> = ({
  mode,
  computation,
  nodes,
  senderName,
  gpsEnabled,
  isComplete,
  hasStarted,
}) => {
  if (!hasStarted || !isComplete) {
    return null;
  }

  const nodesMap = new Map(nodes.map((n) => [n.id, n]));
  const gatewayNode = computation.gatewayNodeId
    ? nodesMap.get(computation.gatewayNodeId)
    : null;
  const routeNames = computation.routeNodeIds
    .map((id) => nodesMap.get(id)?.name ?? id)
    .join(' → ');

  const statusBadge = {
    DELIVERED: {
      label: mode === 'mock' ? 'DELIVERED (SIMULATED)' : 'RECORDED ROUTE REPLAY COMPLETE',
      classes: 'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/40',
      Icon: CheckCircle2,
    },
    WAITING_FOR_GATEWAY: {
      label: 'WAITING FOR GATEWAY',
      classes: 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/40',
      Icon: Clock,
    },
    BLOCKED: {
      label: 'BLOCKED',
      classes: 'bg-[#EF4444]/15 text-[#EF4444] border-[#EF4444]/40',
      Icon: AlertTriangle,
    },
    READY: {
      label: 'READY',
      classes: 'bg-slate-800 text-[#94A3B8] border-slate-700',
      Icon: ShieldAlert,
    },
    IN_TRANSIT: {
      label: 'IN TRANSIT',
      classes: 'bg-[#38BDF8]/15 text-[#38BDF8] border-[#38BDF8]/40',
      Icon: Clock,
    },
  }[computation.finalState];

  const StatusIcon = statusBadge.Icon;
  const relayCount = Math.max(0, computation.hopCount - (gatewayNode && gatewayNode.name !== senderName ? 1 : 0));

  return (
    <div
      data-testid="simulation-results-panel"
      className="bg-[#111C2E] border border-slate-800 rounded-lg p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-[#F8FAFC]">
            {mode === 'mock' ? 'Simulation Results' : 'Recorded Route Replay Summary'}
          </h3>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-800 text-[#94A3B8]">
            {mode === 'mock' ? 'SIMULATED' : 'RECORDED ROUTE REPLAY'}
          </span>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold border ${statusBadge.classes}`}
        >
          <StatusIcon className="w-3.5 h-3.5" />
          {statusBadge.label}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
        <ResultField label="Original Sender" value={senderName} />
        <ResultField label="Gateway" value={gatewayNode ? gatewayNode.name : 'None reachable'} />
        <ResultField label="Relay Nodes" value={String(relayCount)} />
        <ResultField label="Total Hops" value={String(computation.hopCount)} />
        <ResultField
          label={mode === 'mock' ? 'Simulated Delivery' : 'Visual Replay Time'}
          value={
            computation.finalState === 'DELIVERED'
              ? `${(computation.steps.length * 0.85).toFixed(1)}s (${mode === 'mock' ? 'simulated' : 'visual replay'})`
              : 'Not delivered'
          }
        />
        <ResultField
          label="GPS Availability"
          value={gpsEnabled ? 'Available' : 'GPS location unavailable'}
        />
      </div>

      <div className="bg-[#0B1220] border border-slate-800 rounded-md p-2.5 text-xs">
        <span className="text-[#94A3B8] mr-2">Route:</span>
        <span className="font-mono text-[#F8FAFC]">{routeNames}</span>
      </div>

      {(computation.finalState === 'BLOCKED' || computation.finalState === 'WAITING_FOR_GATEWAY') && (
        <div className="bg-[#EF4444]/10 border border-[#EF4444]/30 rounded-md p-3 text-xs space-y-1">
          <p className="font-semibold text-[#EF4444]">
            Stopped at:{' '}
            {computation.blockedAtNodeId
              ? nodesMap.get(computation.blockedAtNodeId)?.name ?? computation.blockedAtNodeId
              : 'Unknown'}
          </p>
          <p className="text-slate-200">{computation.blockedReason}</p>
          <p className="text-[#94A3B8]">
            Alternate route available: {computation.hasAlternateRoute ? 'Yes' : 'No'}
          </p>
        </div>
      )}
    </div>
  );
};

const ResultField: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="bg-[#17243A] border border-slate-700/60 rounded p-2.5">
    <span className="text-[10px] text-[#94A3B8] block">{label}</span>
    <span className="text-xs font-semibold text-[#F8FAFC] mt-0.5 block truncate">{value}</span>
  </div>
);
