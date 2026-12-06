import React, { useMemo, useRef, useState } from 'react';
import { Plus, RotateCcw, Link2, Radio } from 'lucide-react';
import {
  RouteComputation,
  SimLink,
  SimNode,
  SimulationStep,
} from './types';

interface NetworkTopologyProps {
  nodes: SimNode[];
  links: SimLink[];
  computation: RouteComputation;
  currentStep: SimulationStep | null;
  stepProgress: number;
  hasStarted: boolean;
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string) => void;
  editable: boolean;
  onMoveNode?: (nodeId: string, x: number, y: number) => void;
  onAddNode?: () => void;
  onAddLink?: (fromId: string, toId: string) => void;
  onRemoveLink?: (linkId: string) => void;
  onResetTopology?: () => void;
  modeBadge: 'SIMULATED' | 'RECORDED ROUTE REPLAY';
}

const ROLE_LABELS: Record<SimNode['role'], string> = {
  sender: 'Citizen / Sender',
  relay: 'Relay',
  bridge: 'Bridge',
  gateway: 'Internet Gateway',
  responder: 'Volunteer / Responder',
  dashboard: 'Dispatch Server',
};

export const NetworkTopology: React.FC<NetworkTopologyProps> = ({
  nodes,
  links,
  computation,
  currentStep,
  stepProgress,
  hasStarted,
  selectedNodeId,
  onSelectNode,
  editable,
  onMoveNode,
  onAddNode,
  onAddLink,
  onRemoveLink,
  onResetTopology,
  modeBadge,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [linkSourceId, setLinkSourceId] = useState<string | null>(null);
  const [isLinkingMode, setIsLinkingMode] = useState(false);

  const nodesMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  // Determine which links are part of the selected route and which have been traversed
  const traversedLinkIds = useMemo(() => {
    const set = new Set<string>();
    if (!hasStarted || !currentStep) return set;
    for (let i = 0; i <= currentStep.stepIndex; i++) {
      const step = computation.steps[i];
      if (step?.linkId) {
        set.add(step.linkId);
      }
    }
    return set;
  }, [hasStarted, currentStep, computation.steps]);

  const routeLinkIds = useMemo(() => {
    const set = new Set<string>();
    const path = computation.routeNodeIds;
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i];
      const b = path[i + 1];
      const link = links.find(
        (l) => (l.from === a && l.to === b) || (l.from === b && l.to === a)
      );
      if (link) set.add(link.id);
    }
    return set;
  }, [computation.routeNodeIds, links]);

  // Compute animated packet coordinates
  const packetPos = useMemo(() => {
    if (!hasStarted || !currentStep) return null;
    const fromNode = nodesMap.get(currentStep.fromNodeId);
    const toNode = nodesMap.get(currentStep.toNodeId);
    if (!fromNode) return null;

    if (currentStep.type === 'transmit' && toNode) {
      const t = Math.max(0, Math.min(1, stepProgress));
      return {
        x: fromNode.x + (toNode.x - fromNode.x) * t,
        y: fromNode.y + (toNode.y - fromNode.y) * t,
      };
    }

    const activeNode = nodesMap.get(currentStep.currentNodeId) ?? fromNode;
    return { x: activeNode.x, y: activeNode.y };
  }, [hasStarted, currentStep, stepProgress, nodesMap]);

  const toSvgCoords = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 450, y: 230 };
    const rect = svg.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 900;
    const y = ((clientY - rect.top) / rect.height) * 460;
    return {
      x: Math.max(45, Math.min(855, Math.round(x))),
      y: Math.max(45, Math.min(415, Math.round(y))),
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!editable || !draggingId || !onMoveNode) return;
    const coords = toSvgCoords(e.clientX, e.clientY);
    onMoveNode(draggingId, coords.x, coords.y);
  };

  const handlePointerUp = () => {
    setDraggingId(null);
  };

  const handleNodeClick = (nodeId: string) => {
    if (editable && isLinkingMode && onAddLink) {
      if (!linkSourceId) {
        setLinkSourceId(nodeId);
      } else if (linkSourceId !== nodeId) {
        onAddLink(linkSourceId, nodeId);
        setLinkSourceId(null);
        setIsLinkingMode(false);
      }
      return;
    }
    onSelectNode(nodeId);
  };

  return (
    <div className="bg-[#181818] border border-[#383838] rounded-lg overflow-hidden flex flex-col">
      {/* Canvas Top Bar */}
      <div className="px-4 py-2.5 bg-[#202020] border-b border-[#383838] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Radio className="w-4 h-4 text-[#F97316]" />
          <span className="text-xs font-semibold text-[#F0EDE8] tracking-wide">
            Mesh Network Topology
          </span>
          <span
            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${
              modeBadge === 'SIMULATED'
                ? 'bg-[#EAB308]/15 text-[#EAB308] border-[#EAB308]/40'
                : 'bg-[#F97316]/15 text-[#F97316] border-[#F97316]/40'
            }`}
          >
            {modeBadge}
          </span>
        </div>

        {editable && (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            {onAddNode && (
              <button
                type="button"
                onClick={onAddNode}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#343434] hover:bg-[#383838] border border-[#383838] text-[#F0EDE8] cursor-pointer"
              >
                <Plus className="w-3 h-3 text-[#22C55E]" />
                Add Node
              </button>
            )}
            {onAddLink && (
              <button
                type="button"
                onClick={() => {
                  setIsLinkingMode((v) => !v);
                  setLinkSourceId(null);
                }}
                className={`flex items-center gap-1 px-2.5 py-1 rounded border cursor-pointer ${
                  isLinkingMode
                    ? 'bg-[#F97316]/20 border-[#F97316] text-[#F97316]'
                    : 'bg-[#343434] hover:bg-[#383838] border-[#383838] text-[#F0EDE8]'
                }`}
              >
                <Link2 className="w-3 h-3" />
                {isLinkingMode
                  ? linkSourceId
                    ? 'Click Target Node'
                    : 'Click Source Node'
                  : 'Add Link'}
              </button>
            )}
            {onResetTopology && (
              <button
                type="button"
                onClick={() => {
                  setIsLinkingMode(false);
                  setLinkSourceId(null);
                  onResetTopology();
                }}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#343434] hover:bg-[#383838] border border-[#383838] text-[#A3A3A3] hover:text-[#F0EDE8] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset Topology
              </button>
            )}
          </div>
        )}
      </div>

      {/* SVG Canvas */}
      <div className="relative w-full aspect-[900/460] min-h-[340px] select-none">
        <svg
          ref={svgRef}
          viewBox="0 0 900 460"
          className="w-full h-full block"
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        >
          <defs>
            <pattern
              id="hoplink-dot-grid"
              width="24"
              height="24"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="2" cy="2" r="1" fill="#383838" opacity="0.6" />
            </pattern>
          </defs>

          {/* Background & Dotted Grid */}
          <rect width="900" height="460" fill="#121212" />
          <rect width="900" height="460" fill="url(#hoplink-dot-grid)" />

          {/* Simulated Wireless Coverage Circles (Illustrative Only) */}
          {nodes.map((node) => {
            if (!node.coverageRadius || node.role === 'dashboard') return null;
            return (
              <g key={`cov-${node.id}`} pointerEvents="none">
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={node.coverageRadius}
                  fill={node.online ? 'rgba(249, 115, 22, 0.04)' : 'rgba(229, 72, 77, 0.04)'}
                  stroke={node.online ? 'rgba(249, 115, 22, 0.22)' : 'rgba(229, 72, 77, 0.22)'}
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
              </g>
            );
          })}

          {/* Connections / Links */}
          {links.map((link) => {
            const fromNode = nodesMap.get(link.from);
            const toNode = nodesMap.get(link.to);
            if (!fromNode || !toNode) return null;

            const isEndpointOffline = !fromNode.online || !toNode.online;
            const isTraversed = traversedLinkIds.has(link.id);
            const isActiveNow = currentStep?.linkId === link.id && hasStarted;
            const isPlannedRoute = routeLinkIds.has(link.id);

            let stroke = '#383838';
            let strokeWidth = 2;
            let dashArray: string | undefined = '6 5';

            if (isEndpointOffline) {
              stroke = '#E5484D';
              strokeWidth = 2;
              dashArray = '5 5';
            } else if (isActiveNow) {
              stroke = '#F97316';
              strokeWidth = 4;
              dashArray = undefined;
            } else if (isTraversed) {
              stroke = '#22C55E';
              strokeWidth = 3;
              dashArray = undefined;
            } else if (isPlannedRoute) {
              stroke = '#F97316';
              strokeWidth = 2.5;
              dashArray = '6 4';
            }

            return (
              <g key={link.id}>
                <line
                  x1={fromNode.x}
                  y1={fromNode.y}
                  x2={toNode.x}
                  y2={toNode.y}
                  stroke={stroke}
                  strokeWidth={strokeWidth}
                  strokeDasharray={dashArray}
                  strokeLinecap="round"
                  opacity={isEndpointOffline ? 0.65 : 0.95}
                />
                {editable && onRemoveLink && (
                  <g
                    className="cursor-pointer opacity-60 hover:opacity-100"
                    onClick={() => onRemoveLink(link.id)}
                  >
                    <circle
                      cx={(fromNode.x + toNode.x) / 2}
                      cy={(fromNode.y + toNode.y) / 2}
                      r={8}
                      fill="#181818"
                      stroke="#383838"
                      strokeWidth="1"
                    />
                    <text
                      x={(fromNode.x + toNode.x) / 2}
                      y={(fromNode.y + toNode.y) / 2 + 3.5}
                      textAnchor="middle"
                      fontSize="10"
                      fill="#A3A3A3"
                    >
                      ×
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Device Nodes */}
          {nodes.map((node) => {
            const isSelected = node.id === selectedNodeId;
            const isCurrent = hasStarted && currentStep?.currentNodeId === node.id;
            const isTarget =
              hasStarted &&
              currentStep?.type === 'transmit' &&
              currentStep.toNodeId === node.id;
            const isBlocked =
              hasStarted &&
              currentStep?.deliveryState === 'BLOCKED' &&
              currentStep.currentNodeId === node.id;
            const isWaiting =
              hasStarted &&
              currentStep?.deliveryState === 'WAITING_FOR_GATEWAY' &&
              currentStep.currentNodeId === node.id;
            const isDelivered =
              hasStarted &&
              currentStep?.deliveryState === 'DELIVERED' &&
              node.role === 'dashboard';

            let ringColor = '#383838';
            let fillColor = '#202020';
            if (!node.online) {
              ringColor = '#E5484D';
              fillColor = '#261818';
            } else if (isBlocked) {
              ringColor = '#E5484D';
            } else if (isWaiting) {
              ringColor = '#EAB308';
            } else if (isDelivered || (isCurrent && node.role === 'dashboard')) {
              ringColor = '#22C55E';
            } else if (isCurrent || isTarget) {
              ringColor = '#F97316';
            } else if (node.role === 'sender') {
              ringColor = '#E5484D';
            } else if (node.hasInternet) {
              ringColor = '#22C55E';
            }

            const radius = node.role === 'dashboard' ? 30 : 25;

            return (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                className={editable ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  if (editable && !isLinkingMode) {
                    setDraggingId(node.id);
                  }
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  handleNodeClick(node.id);
                }}
                data-testid={`topology-node-${node.id}`}
              >
                {/* Receiving / Active Pulse Halo */}
                {(isCurrent || isDelivered) && (
                  <circle
                    r={radius + 10}
                    fill="none"
                    stroke={isBlocked ? '#E5484D' : isWaiting ? '#EAB308' : '#F97316'}
                    strokeWidth="2"
                    opacity="0.65"
                  />
                )}

                {/* Selection Ring */}
                {isSelected && (
                  <circle
                    r={radius + 6}
                    fill="none"
                    stroke="#F0EDE8"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                  />
                )}

                {/* Main Node Circle */}
                <circle
                  r={radius}
                  fill={fillColor}
                  stroke={ringColor}
                  strokeWidth="3"
                />

                {/* Node Code */}
                <text
                  y="4"
                  textAnchor="middle"
                  fontSize={node.role === 'dashboard' ? '13' : '14'}
                  fontWeight="700"
                  fill="#F0EDE8"
                >
                  {node.code}
                </text>

                {/* Internet Badge */}
                {node.hasInternet && node.online && node.role !== 'dashboard' && (
                  <g transform={`translate(${radius - 4}, ${-radius + 4})`}>
                    <circle r="7" fill="#22C55E" stroke="#121212" strokeWidth="2" />
                    <text y="3" textAnchor="middle" fontSize="8" fontWeight="700" fill="#121212">
                      IN
                    </text>
                  </g>
                )}

                {/* Offline X Badge */}
                {!node.online && (
                  <g transform={`translate(${radius - 4}, ${-radius + 4})`}>
                    <circle r="7" fill="#E5484D" stroke="#121212" strokeWidth="2" />
                    <text y="3" textAnchor="middle" fontSize="9" fontWeight="700" fill="#F0EDE8">
                      !
                    </text>
                  </g>
                )}

                {/* Labels below node */}
                <text
                  y={radius + 16}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="600"
                  fill="#F0EDE8"
                >
                  {node.name}
                </text>
                <text
                  y={radius + 29}
                  textAnchor="middle"
                  fontSize="9.5"
                  fill={node.online ? '#A3A3A3' : '#E5484D'}
                >
                  {node.online ? ROLE_LABELS[node.role] : 'OFFLINE'}
                  {typeof node.batteryPct === 'number' && node.role !== 'dashboard'
                    ? ` • ${node.batteryPct}%`
                    : ''}
                </text>
              </g>
            );
          })}

          {/* Animated SOS Packet */}
          {packetPos && (
            <g
              transform={`translate(${packetPos.x}, ${packetPos.y})`}
              pointerEvents="none"
              data-testid="animated-packet"
            >
              <circle r="11" fill="rgba(229, 72, 77, 0.25)" />
              <circle r="7" fill="#E5484D" stroke="#F0EDE8" strokeWidth="2" />
              <text
                y="-15"
                textAnchor="middle"
                fontSize="9"
                fontWeight="700"
                fill="#F0EDE8"
              >
                SOS
              </text>
            </g>
          )}
        </svg>

        {/* Legend & Illustrative Range Note */}
        <div className="px-4 py-2 bg-[#181818] border-t border-[#383838] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#A3A3A3]">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#E5484D]" />
              SOS / Sender
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E]" />
              Internet Gateway / Traversed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F97316]" />
              Active Transmission
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 border-t-2 border-dashed border-[#A3A3A3]" />
              Inactive / Simulated Range
            </span>
          </div>
          <span className="text-[10px] text-[#A3A3A3]">
            Coverage circles are illustrative visual simulations, not real Bluetooth measurements.
          </span>
        </div>
      </div>
    </div>
  );
};
