import React from 'react';
import { MapPin, MapPinOff, Radio } from 'lucide-react';
import { SosAlert } from '../../types/alert';
import { formatTimestamp, getEffectiveCoordinates } from '../../utils/formatters';

interface RealAlertSelectorProps {
  alerts: SosAlert[];
  selectedPacketId: string | null;
  onSelectAlert: (packetId: string) => void;
}

export const RealAlertSelector: React.FC<RealAlertSelectorProps> = ({
  alerts,
  selectedPacketId,
  onSelectAlert,
}) => {
  return (
    <div className="bg-[#202020] border border-[#383838] rounded-lg p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#A3A3A3]">
            Select Recorded SOS Alert for Route Replay
          </h3>
          <p className="text-[11px] text-[#A3A3A3] mt-0.5">
            Reads actual alerts from <code className="text-[#F97316]">GET /api/sos</code> without
            modifying database records.
          </p>
        </div>
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#22C55E]/15 text-[#22C55E] border border-[#22C55E]/30">
          REAL ALERT DATA
        </span>
      </div>

      {alerts.length === 0 ? (
        <div className="bg-[#121212] border border-[#383838] rounded-md p-5 text-center text-xs text-[#A3A3A3]">
          <Radio className="w-6 h-6 mx-auto mb-1.5 text-[#A3A3A3]/50" />
          No real SOS alerts have been received by the backend yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 max-h-44 overflow-y-auto pr-1">
          {alerts.map((alert) => {
            const isSelected = alert.packetId === selectedPacketId;
            const coords = getEffectiveCoordinates(alert);
            return (
              <button
                key={alert.packetId}
                type="button"
                onClick={() => onSelectAlert(alert.packetId)}
                data-testid={`real-alert-option-${alert.packetId}`}
                className={`text-left p-2.5 rounded-md border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#343434] border-[#F97316]'
                    : 'bg-[#121212]/70 border-[#383838] hover:border-[#F97316]/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#F0EDE8] truncate">
                    {alert.senderName}
                  </span>
                  {coords ? (
                    <span className="inline-flex items-center gap-1 text-[10px] text-[#22C55E]">
                      <MapPin className="w-3 h-3" />
                      GPS
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] text-[#A3A3A3]">
                      <MapPinOff className="w-3 h-3" />
                      No GPS
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[#F0EDE8]/80 truncate mt-1">{alert.message}</p>
                <div className="flex items-center justify-between text-[10px] text-[#A3A3A3] mt-1.5">
                  <span>
                    {alert.hopCount} {alert.hopCount === 1 ? 'hop' : 'hops'} • GW: {alert.gatewayName}
                  </span>
                  <span>{formatTimestamp(alert.createdAtMs)}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
