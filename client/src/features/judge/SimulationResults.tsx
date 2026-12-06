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
      classes: 'bg-[#EAB308]/15 text-[#EAB308] border-[#EAB308]/40',
      Icon: Clock,
    },
    BLOCKED: {
      label: 'BLOCKED',
      classes: 'bg-[#E5484D]/15 text-[#E5484D] border-[#E5484D]/40',
      Icon: AlertTriangle,
    },
    READY: {
      label: 'READY',
      classes: 'bg-[#343434] text-[#A3A3A3] border-[#383838]',
      Icon: ShieldAlert,
    },
    IN_TRANSIT: {
      label: 'IN TRANSIT',
      classes: 'bg-[#F97316]/15 text-[#F97316] border-[#F97316]/40',
      Icon: Clock,
    },
  }[computation.finalState];

  const StatusIcon = statusBadge.Icon;
  const relayCount = Math.max(0, computation.hopCount - (gatewayNode && gatewayNode.name !== senderName ? 1 : 0));

  return (
    <div
      data-testid="simulation-results-panel"
      className="bg-[#202020] border border-[#383838] rounded-lg p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#383838] pb-2.5">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-[#F0EDE8]">
            {mode === 'mock' ? 'Simulation Results' : 'Recorded Route Replay Summary'}
          </h3>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#343434] text-[#A3A3A3]">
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

      <div className="bg-[#121212] border border-[#383838] rounded-md p-2.5 text-xs">
        <span className="text-[#A3A3A3] mr-2">Route:</span>
        <span className="font-mono text-[#F0EDE8]">{routeNames}</span>
      </div>

      {(computation.finalState === 'BLOCKED' || computation.finalState === 'WAITING_FOR_GATEWAY') && (
        <div className="bg-[#E5484D]/10 border border-[#E5484D]/30 rounded-md p-3 text-xs space-y-1">
          <p className="font-semibold text-[#E5484D]">
            Stopped at:{' '}
            {computation.blockedAtNodeId
              ? nodesMap.get(computation.blockedAtNodeId)?.name ?? computation.blockedAtNodeId
              : 'Unknown'}
          </p>
          <p className="text-[#F0EDE8]/90">{computation.blockedReason}</p>
          <p className="text-[#A3A3A3]">
            Alternate route available: {computation.hasAlternateRoute ? 'Yes' : 'No'}
          </p>
        </div>
      )}
    </div>
  );
};

const ResultField: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="bg-[#343434] border border-[#383838] rounded p-2.5">
    <span className="text-[10px] text-[#A3A3A3] block">{label}</span>
    <span className="text-xs font-semibold text-[#F0EDE8] mt-0.5 block truncate">{value}</span>
  </div>
);
