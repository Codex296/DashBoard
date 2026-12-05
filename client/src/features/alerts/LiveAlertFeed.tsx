import React, { useState } from 'react';
import { MapPin, MapPinOff, Radio, ArrowRight, Clock, Trash2 } from 'lucide-react';
import { SosAlert } from '../../types/alert';
import { formatTimestamp, getEffectiveCoordinates } from '../../utils/formatters';

interface LiveAlertFeedProps {
  alerts: SosAlert[];
  selectedPacketId: string | null;
  onSelectAlert: (alert: SosAlert) => void;
  onDismissAlert?: (packetId: string) => void;
  onClearQueue?: () => void;
}

export const LiveAlertFeed: React.FC<LiveAlertFeedProps> = ({
  alerts,
  selectedPacketId,
  onSelectAlert,
  onDismissAlert,
  onClearQueue,
}) => {
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  return (
    <div className="bg-[#111C2E] border border-slate-800 rounded-lg flex flex-col h-full overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[#F8FAFC] flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#EF4444]" />
            Live SOS Feed
          </h2>
          <p className="text-[11px] text-[#94A3B8]">
            Emergency-addressed packets via mesh gateways
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onClearQueue && alerts.length > 0 && (
            confirmClearAll ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  data-testid="confirm-clear-queue-btn"
                  onClick={() => {
                    setConfirmClearAll(false);
                    onClearQueue();
                  }}
                  className="text-[11px] font-semibold px-2 py-1 rounded bg-[#EF4444] hover:bg-red-600 text-white cursor-pointer"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="text-[11px] px-2 py-1 rounded bg-slate-800 text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                data-testid="clear-queue-btn"
                onClick={() => setConfirmClearAll(true)}
                className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded bg-[#17243A] hover:bg-[#EF4444]/15 hover:text-[#EF4444] hover:border-[#EF4444]/40 text-[#94A3B8] border border-slate-700/70 transition-colors cursor-pointer"
                title="Clear all addressed SOS alerts from the queue"
              >
                <Trash2 className="w-3 h-3" />
                Clear Queue
              </button>
            )
          )}
          <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#17243A] text-[#94A3B8] border border-slate-700/70">
            {alerts.length}
          </span>
        </div>
      </div>

      {alerts.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-[#94A3B8]">
          <Radio className="w-8 h-8 mb-2 text-slate-600" />
          <p className="text-sm font-medium text-[#F8FAFC]">No SOS alerts received yet</p>
          <p className="text-xs mt-1 max-w-[240px]">
            Waiting for gateway devices to upload SOS packets to{' '}
            <code className="text-[#38BDF8]">POST /api/sos</code>.
          </p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto divide-y divide-slate-800/70">
          {alerts.map((alert) => {
            const coords = getEffectiveCoordinates(alert);
            const isSelected = alert.packetId === selectedPacketId;
            const receivedTime = alert.receivedAtMs ?? alert.uploadedAtMs;

            return (
              <div
                key={alert.packetId}
                role="button"
                tabIndex={0}
                onClick={() => onSelectAlert(alert)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectAlert(alert);
                  }
                }}
                data-testid={`feed-item-${alert.packetId}`}
                className={`w-full text-left p-3.5 transition-colors border-l-4 cursor-pointer ${
                  isSelected
                    ? 'bg-[#17243A] border-l-[#38BDF8]'
                    : 'hover:bg-[#17243A]/60 border-l-[#EF4444]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#F8FAFC] truncate">
                        {alert.senderName}
                      </span>
                      <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-[#EF4444]/15 text-[#EF4444] border border-[#EF4444]/30">
                        SOS
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {coords ? (
                      <span
                        className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded bg-[#22C55E]/15 text-[#22C55E] border border-[#22C55E]/30"
                        title={
                          coords.source === 'loc_text'
                            ? 'Coordinates parsed from LOC text'
                            : 'Explicit GPS coordinates'
                        }
                      >
                        <MapPin className="w-3 h-3" />
                        {coords.source === 'loc_text' ? 'LOC' : 'GPS'}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded bg-slate-800 text-[#94A3B8] border border-slate-700">
                        <MapPinOff className="w-3 h-3" />
                        No GPS
                      </span>
                    )}

                    {onDismissAlert && (
                      <button
                        type="button"
                        data-testid={`dismiss-alert-${alert.packetId}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onDismissAlert(alert.packetId);
                        }}
                        className="p-1 rounded text-[#94A3B8] hover:text-[#EF4444] hover:bg-[#EF4444]/10 cursor-pointer"
                        title="Clear addressed alert"
                        aria-label={`Clear alert from ${alert.senderName}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-xs text-slate-200 mt-1.5 line-clamp-2">{alert.message}</p>

                <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#94A3B8]">
                  <span className="inline-flex items-center gap-1">
                    <ArrowRight className="w-3 h-3 text-[#38BDF8]" />
                    {alert.hopCount} {alert.hopCount === 1 ? 'hop' : 'hops'}
                  </span>
                  <span>GW: {alert.gatewayName}</span>
                </div>

                <div className="mt-1.5 flex flex-col gap-0.5 text-[10px] text-[#94A3B8]">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    Created: {formatTimestamp(alert.createdAtMs)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 text-[#38BDF8]" />
                    Received: {formatTimestamp(receivedTime)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
