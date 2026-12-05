import React from 'react';
import { MapPin, MapPinOff, Cpu, Trash2, Wifi, WifiOff, Globe } from 'lucide-react';
import { formatTimestamp } from '../../utils/formatters';
import { PRESET_SOS_MESSAGES, SIMULATED_COORDINATES } from './scenarios';
import { DeliveryState, NodeRole, SimNode } from './types';

export interface InspectedPacket {
  packetId: string;
  senderName: string;
  senderNodeId: string;
  message: string;
  createdAtMs: number;
  currentNodeName: string;
  currentHop: number;
  totalHops: number;
  hopPath: string[];
  gatewayName: string;
  deliveryState: DeliveryState;
  gpsAvailable: boolean;
  latitude: number | null;
  longitude: number | null;
  accuracyMeters: number | null;
  isSimulated: boolean;
}

interface PacketInspectorProps {
  packet: InspectedPacket;
  canEditMessage: boolean;
  onMessageChange?: (message: string) => void;
  gpsEnabled?: boolean;
  onToggleGps?: (enabled: boolean) => void;
  selectedNode: SimNode | null;
  canEditNodes: boolean;
  onUpdateNode?: (
    nodeId: string,
    patch: Partial<Pick<SimNode, 'role' | 'online' | 'hasInternet'>>
  ) => void;
  onRemoveNode?: (nodeId: string) => void;
}

export const PacketInspector: React.FC<PacketInspectorProps> = ({
  packet,
  canEditMessage,
  onMessageChange,
  gpsEnabled,
  onToggleGps,
  selectedNode,
  canEditNodes,
  onUpdateNode,
  onRemoveNode,
}) => {
  return (
    <div className="bg-[#111C2E] border border-slate-800 rounded-lg p-4 space-y-4 text-xs h-full overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
        <h3 className="text-sm font-semibold text-[#F8FAFC]">Packet Inspector</h3>
        <span
          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${
            packet.isSimulated
              ? 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/40'
              : 'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/40'
          }`}
        >
          {packet.isSimulated ? 'SIMULATED' : 'REAL ALERT'}
        </span>
      </div>

      {/* Editable Simulated Message & GPS Toggle (Mock Mode) */}
      {packet.isSimulated && onMessageChange && onToggleGps && (
        <div className="space-y-2.5 bg-[#0B1220]/80 border border-slate-800 rounded-md p-3">
          <div className="flex items-center justify-between">
            <label
              htmlFor="sim-sos-message"
              className="text-[11px] font-semibold text-[#94A3B8] uppercase"
            >
              Simulated SOS Message
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] text-[#F8FAFC]">
              <input
                type="checkbox"
                checked={Boolean(gpsEnabled)}
                onChange={(e) => onToggleGps(e.target.checked)}
                className="accent-[#22C55E]"
              />
              <span>Simulated GPS</span>
            </label>
          </div>

          <textarea
            id="sim-sos-message"
            rows={2}
            disabled={!canEditMessage}
            value={packet.message}
            onChange={(e) => onMessageChange(e.target.value)}
            className="w-full bg-[#111C2E] border border-slate-700 rounded px-2.5 py-1.5 text-xs text-[#F8FAFC] disabled:opacity-60 focus:outline-none focus:border-[#38BDF8]"
          />

          {canEditMessage && (
            <div className="flex flex-wrap gap-1">
              {PRESET_SOS_MESSAGES.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onMessageChange(preset)}
                  className="text-[10px] px-2 py-0.5 rounded bg-[#17243A] hover:bg-slate-700 text-[#94A3B8] hover:text-[#F8FAFC] border border-slate-700/70 cursor-pointer"
                >
                  Preset {idx + 1}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Packet Fields */}
      <div className="space-y-2">
        <div className="bg-[#0B1220]/70 border border-slate-800 rounded p-2.5">
          <span className="text-[10px] text-[#94A3B8] block">Delivery State</span>
          <span
            data-testid="inspector-delivery-state"
            className={`text-xs font-bold mt-0.5 block ${
              packet.deliveryState === 'DELIVERED'
                ? 'text-[#22C55E]'
                : packet.deliveryState === 'BLOCKED'
                  ? 'text-[#EF4444]'
                  : packet.deliveryState === 'WAITING_FOR_GATEWAY'
                    ? 'text-[#F59E0B]'
                    : 'text-[#38BDF8]'
            }`}
          >
            {packet.deliveryState.replace(/_/g, ' ')}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <InspectorField label="Current Node" value={packet.currentNodeName} />
          <InspectorField
            label="Hop Progress"
            value={`${packet.currentHop} / ${packet.totalHops}`}
            mono
          />
          <InspectorField label="Original Sender" value={packet.senderName} />
          <InspectorField label="Gateway" value={packet.gatewayName} />
        </div>

        <InspectorField label="Packet ID" value={packet.packetId} mono />
        <InspectorField label="Sender Node ID" value={packet.senderNodeId} mono />
        <InspectorField label="Created At" value={formatTimestamp(packet.createdAtMs)} />

        {!packet.isSimulated && (
          <div className="bg-[#0B1220]/70 border border-slate-800 rounded p-2.5">
            <span className="text-[10px] text-[#94A3B8] block">Recorded Message</span>
            <p className="text-xs text-[#F8FAFC] mt-0.5 break-words">{packet.message}</p>
          </div>
        )}

        <div className="bg-[#0B1220]/70 border border-slate-800 rounded p-2.5">
          <span className="text-[10px] text-[#94A3B8] block">Hop Path</span>
          <span className="text-xs font-mono text-[#F8FAFC] mt-0.5 block break-words">
            {packet.hopPath.length > 0 ? packet.hopPath.join(' → ') : 'Unavailable'}
          </span>
        </div>

        {/* GPS Status */}
        <div className="bg-[#0B1220]/70 border border-slate-800 rounded p-2.5">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] text-[#94A3B8]">GPS Availability</span>
            {packet.gpsAvailable ? (
              <span className="inline-flex items-center gap-1 text-[10px] text-[#22C55E] font-semibold">
                <MapPin className="w-3 h-3" />
                {packet.isSimulated ? 'SIMULATED GPS' : 'AVAILABLE'}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] text-[#94A3B8]">
                <MapPinOff className="w-3 h-3" />
                Unavailable
              </span>
            )}
          </div>
          {packet.gpsAvailable && packet.latitude !== null && packet.longitude !== null ? (
            <div className="font-mono text-[11px] text-[#F8FAFC]">
              {packet.latitude.toFixed(4)}, {packet.longitude.toFixed(4)}
              {packet.isSimulated && (
                <span className="text-[#F59E0B] ml-1.5">(Simulated)</span>
              )}
              <span className="block text-[10px] text-[#94A3B8] mt-0.5">
                Accuracy:{' '}
                {packet.accuracyMeters !== null
                  ? `${packet.accuracyMeters} m`
                  : 'Accuracy unavailable'}
              </span>
            </div>
          ) : (
            <span className="text-xs text-[#94A3B8]">GPS location unavailable</span>
          )}
        </div>
      </div>

      {/* Selected Node Simulation Controls */}
      {selectedNode && (
        <div className="border-t border-slate-800 pt-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#F8FAFC] flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-[#38BDF8]" />
              Node: {selectedNode.name} ({selectedNode.code})
            </span>
            {canEditNodes &&
              onRemoveNode &&
              selectedNode.role !== 'dashboard' &&
              selectedNode.role !== 'sender' && (
                <button
                  type="button"
                  onClick={() => onRemoveNode(selectedNode.id)}
                  className="text-[#EF4444] hover:text-red-300 p-1 cursor-pointer"
                  title="Remove simulated node"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
          </div>

          {canEditNodes && onUpdateNode && selectedNode.role !== 'dashboard' ? (
            <div className="space-y-2 bg-[#17243A]/60 border border-slate-700/60 rounded p-2.5">
              <div>
                <label className="text-[10px] text-[#94A3B8] block mb-1">
                  Simulated Role
                </label>
                <select
                  value={selectedNode.role}
                  onChange={(e) =>
                    onUpdateNode(selectedNode.id, { role: e.target.value as NodeRole })
                  }
                  className="w-full bg-[#0B1220] border border-slate-700 rounded px-2 py-1 text-xs text-[#F8FAFC]"
                >
                  <option value="sender">Citizen / Original Sender</option>
                  <option value="relay">Relay</option>
                  <option value="bridge">Bridge</option>
                  <option value="gateway">Internet Gateway</option>
                  <option value="responder">Volunteer / Responder</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateNode(selectedNode.id, { online: !selectedNode.online })
                  }
                  className={`flex items-center justify-center gap-1.5 px-2 py-1.5 rounded border text-[11px] font-medium cursor-pointer ${
                    selectedNode.online
                      ? 'bg-[#22C55E]/15 border-[#22C55E]/40 text-[#22C55E]'
                      : 'bg-[#EF4444]/15 border-[#EF4444]/40 text-[#EF4444]'
                  }`}
                >
                  {selectedNode.online ? (
                    <>
                      <Wifi className="w-3 h-3" /> Online
                    </>
                  ) : (
                    <>
                      <WifiOff className="w-3 h-3" /> Offline
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onUpdateNode(selectedNode.id, { hasInternet: !selectedNode.hasInternet })
                  }
                  className={`flex items-center justify-center gap-1.5 px-2 py-1.5 rounded border text-[11px] font-medium cursor-pointer ${
                    selectedNode.hasInternet
                      ? 'bg-[#38BDF8]/15 border-[#38BDF8]/40 text-[#38BDF8]'
                      : 'bg-slate-800 border-slate-700 text-[#94A3B8]'
                  }`}
                >
                  <Globe className="w-3 h-3" />
                  {selectedNode.hasInternet ? 'Internet On' : 'No Internet'}
                </button>
              </div>
              <p className="text-[10px] text-[#94A3B8]">
                Simulation-only controls. Does not affect real Android devices.
              </p>
            </div>
          ) : (
            <p className="text-[11px] text-[#94A3B8]">
              Role: {selectedNode.role} • Status: {selectedNode.online ? 'Online' : 'Offline'}
            </p>
          )}
        </div>
      )}

      {packet.isSimulated && packet.gpsAvailable && (
        <p className="text-[10px] text-[#94A3B8]">
          Simulated coordinates ({SIMULATED_COORDINATES.latitude},{' '}
          {SIMULATED_COORDINATES.longitude}) are for demo display only.
        </p>
      )}
    </div>
  );
};

const InspectorField: React.FC<{ label: string; value: string; mono?: boolean }> = ({
  label,
  value,
  mono,
}) => (
  <div className="bg-[#0B1220]/70 border border-slate-800 rounded p-2 min-w-0">
    <span className="text-[10px] text-[#94A3B8] block">{label}</span>
    <span
      className={`text-xs text-[#F8FAFC] break-all block mt-0.5 ${mono ? 'font-mono' : ''}`}
    >
      {value}
    </span>
  </div>
);
