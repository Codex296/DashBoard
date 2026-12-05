import React from 'react';
import { MapPin, MapPinOff, GitCommitHorizontal, Radio, ShieldAlert, X, Trash2 } from 'lucide-react';
import { SosAlert } from '../../types/alert';
import { formatTimestamp, getEffectiveCoordinates } from '../../utils/formatters';

interface AlertDetailPanelProps {
  alert: SosAlert | null;
  onClose?: () => void;
  onDismiss?: (packetId: string) => void;
}

export const AlertDetailPanel: React.FC<AlertDetailPanelProps> = ({
  alert,
  onClose,
  onDismiss,
}) => {
  if (!alert) {
    return (
      <div className="bg-[#111C2E] border border-slate-800 rounded-lg p-5 flex flex-col items-center justify-center text-center min-h-[260px]">
        <Radio className="w-7 h-7 text-slate-600 mb-2" />
        <p className="text-sm font-medium text-[#F8FAFC]">No Alert Selected</p>
        <p className="text-xs text-[#94A3B8] mt-1 max-w-xs">
          Select an SOS alert from the Live Feed, Map, or Alert History to inspect its full
          packet metadata and hop path.
        </p>
      </div>
    );
  }

  const coords = getEffectiveCoordinates(alert);

  return (
    <div
      data-testid="alert-detail-panel"
      className="bg-[#111C2E] border border-slate-800 rounded-lg overflow-hidden"
    >
      <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between bg-[#17243A]/60">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444] shrink-0" />
          <h3 className="text-sm font-semibold text-[#F8FAFC] truncate">
            Alert Detail — {alert.senderName}
          </h3>
        </div>
        <div className="flex items-center gap-2">
          {onDismiss && (
            <button
              type="button"
              onClick={() => onDismiss(alert.packetId)}
              className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded bg-[#EF4444]/15 hover:bg-[#EF4444]/25 text-[#EF4444] border border-[#EF4444]/40 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Alert
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="text-[#94A3B8] hover:text-[#F8FAFC] p-1 rounded cursor-pointer"
              aria-label="Close detail panel"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="p-4 space-y-4 text-xs">
        {/* Emergency Message */}
        <div className="bg-[#0B1220] border border-[#EF4444]/30 rounded-md p-3">
          <p className="text-[11px] uppercase tracking-wider text-[#EF4444] font-semibold mb-1">
            Emergency Message
          </p>
          <p className="text-sm text-[#F8FAFC] whitespace-pre-wrap break-words">{alert.message}</p>
        </div>

        {/* Location Status */}
        <div className="bg-[#17243A] border border-slate-700/60 rounded-md p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] uppercase tracking-wider text-[#94A3B8] font-semibold">
              Original Sender Location
            </span>
            {coords ? (
              <span className="inline-flex items-center gap-1 text-[11px] text-[#22C55E] font-medium">
                <MapPin className="w-3.5 h-3.5" />
                {coords.source === 'loc_text' ? 'Parsed from LOC text' : 'Explicit GPS'}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] text-[#94A3B8]">
                <MapPinOff className="w-3.5 h-3.5" />
                Location unavailable
              </span>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2 font-mono text-[11px]">
            <div>
              <span className="text-[#94A3B8] block">latitude</span>
              <span className="text-[#F8FAFC]">
                {alert.latitude !== null
                  ? alert.latitude.toFixed(6)
                  : coords
                    ? `${coords.latitude.toFixed(6)} (LOC)`
                    : 'null'}
              </span>
            </div>
            <div>
              <span className="text-[#94A3B8] block">longitude</span>
              <span className="text-[#F8FAFC]">
                {alert.longitude !== null
                  ? alert.longitude.toFixed(6)
                  : coords
                    ? `${coords.longitude.toFixed(6)} (LOC)`
                    : 'null'}
              </span>
            </div>
            <div>
              <span className="text-[#94A3B8] block">accuracyMeters</span>
              <span className="text-[#F8FAFC]">
                {alert.accuracyMeters !== null ? `${alert.accuracyMeters} m` : 'Accuracy unavailable'}
              </span>
            </div>
          </div>
        </div>

        {/* Hop Path */}
        <div>
          <p className="text-[11px] uppercase tracking-wider text-[#94A3B8] font-semibold mb-2">
            Mesh Hop Path ({alert.hopCount} {alert.hopCount === 1 ? 'hop' : 'hops'})
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            {alert.hopPath.length > 0 ? (
              alert.hopPath.map((node, index) => (
                <React.Fragment key={`${node}-${index}`}>
                  <span className="px-2 py-1 rounded bg-[#17243A] border border-slate-700 text-[#F8FAFC] font-medium">
                    {node}
                    {index === 0 && (
                      <span className="ml-1 text-[10px] text-[#EF4444]">(Sender)</span>
                    )}
                    {index === alert.hopPath.length - 1 && index > 0 && (
                      <span className="ml-1 text-[10px] text-[#38BDF8]">(Gateway)</span>
                    )}
                  </span>
                  {index < alert.hopPath.length - 1 && (
                    <GitCommitHorizontal className="w-3.5 h-3.5 text-[#38BDF8]" />
                  )}
                </React.Fragment>
              ))
            ) : (
              <span className="text-[#94A3B8]">No hop path recorded</span>
            )}
          </div>
        </div>

        {/* Complete Packet Metadata */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-800">
          <MetadataField label="packetId" value={alert.packetId} mono />
          <MetadataField label="senderNodeId" value={alert.senderNodeId} mono />
          <MetadataField label="senderName" value={alert.senderName} />
          <MetadataField label="gatewayName" value={alert.gatewayName} />
          <MetadataField label="gatewayNodeId" value={alert.gatewayNodeId} mono />
          <MetadataField label="hopCount" value={String(alert.hopCount)} mono />
          <MetadataField
            label="createdAtMs"
            value={`${formatTimestamp(alert.createdAtMs)} (${alert.createdAtMs})`}
          />
          <MetadataField
            label="uploadedAtMs"
            value={`${formatTimestamp(alert.uploadedAtMs)} (${alert.uploadedAtMs})`}
          />
        </div>

        <div className="flex items-start gap-2 text-[11px] text-[#94A3B8] bg-[#17243A]/50 border border-slate-800 rounded p-2.5">
          <ShieldAlert className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
          <span>
            Prototype display only. This dashboard logs gateway-relayed SOS packets and does not
            confirm emergency-services dispatch or guaranteed delivery.
          </span>
        </div>
      </div>
    </div>
  );
};

const MetadataField: React.FC<{ label: string; value: string; mono?: boolean }> = ({
  label,
  value,
  mono,
}) => (
  <div className="bg-[#0B1220]/70 border border-slate-800/80 rounded px-2.5 py-2 min-w-0">
    <span className="text-[10px] text-[#94A3B8] block">{label}</span>
    <span
      className={`text-xs text-[#F8FAFC] break-all block mt-0.5 ${mono ? 'font-mono' : ''}`}
    >
      {value}
    </span>
  </div>
);
