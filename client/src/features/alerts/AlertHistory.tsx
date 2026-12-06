import React, { useMemo, useState } from 'react';
import { Search, MapPin, MapPinOff, ArrowUpDown } from 'lucide-react';
import { SosAlert } from '../../types/alert';
import { formatTimestamp, getEffectiveCoordinates } from '../../utils/formatters';

interface AlertHistoryProps {
  alerts: SosAlert[];
  selectedPacketId: string | null;
  onSelectAlert: (alert: SosAlert) => void;
}

type GpsFilter = 'all' | 'with_gps' | 'without_gps';
type SortOrder = 'newest' | 'oldest';

export const AlertHistory: React.FC<AlertHistoryProps> = ({
  alerts,
  selectedPacketId,
  onSelectAlert,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [gpsFilter, setGpsFilter] = useState<GpsFilter>('all');
  const [hopFilter, setHopFilter] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');

  const availableHops = useMemo(() => {
    const hops = new Set<number>();
    alerts.forEach((a) => hops.add(a.hopCount));
    return Array.from(hops).sort((a, b) => a - b);
  }, [alerts]);

  const filteredAlerts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = alerts.filter((alert) => {
      if (query) {
        const matchesSender = alert.senderName.toLowerCase().includes(query);
        const matchesPacket = alert.packetId.toLowerCase().includes(query);
        const matchesMessage = alert.message.toLowerCase().includes(query);
        if (!matchesSender && !matchesPacket && !matchesMessage) {
          return false;
        }
      }

      const hasCoords = getEffectiveCoordinates(alert) !== null;
      if (gpsFilter === 'with_gps' && !hasCoords) return false;
      if (gpsFilter === 'without_gps' && hasCoords) return false;

      if (hopFilter !== 'all' && alert.hopCount !== Number(hopFilter)) {
        return false;
      }

      return true;
    });

    return [...filtered].sort((a, b) => {
      const timeA = a.createdAtMs;
      const timeB = b.createdAtMs;
      return sortOrder === 'newest' ? timeB - timeA : timeA - timeB;
    });
  }, [alerts, searchQuery, gpsFilter, hopFilter, sortOrder]);

  return (
    <div className="bg-[#202020] border border-[#383838] rounded-lg overflow-hidden">
      <div className="p-4 border-b border-[#383838] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#F0EDE8]">Alert History</h2>
            <p className="text-xs text-[#A3A3A3]">
              Search and filter all stored SOS packets ({filteredAlerts.length} of {alerts.length})
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#A3A3A3] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search sender, packet ID, message..."
              className="w-full bg-[#121212] border border-[#383838] rounded-md pl-9 pr-3 py-1.5 text-xs text-[#F0EDE8] placeholder:text-[#A3A3A3] focus:outline-none focus:border-[#F97316]"
            />
          </div>

          {/* GPS Filter */}
          <select
            aria-label="Filter by GPS availability"
            value={gpsFilter}
            onChange={(e) => setGpsFilter(e.target.value as GpsFilter)}
            className="bg-[#121212] border border-[#383838] rounded-md px-3 py-1.5 text-xs text-[#F0EDE8] focus:outline-none focus:border-[#F97316]"
          >
            <option value="all">All GPS States</option>
            <option value="with_gps">With GPS Location</option>
            <option value="without_gps">Without GPS</option>
          </select>

          {/* Hop Count Filter */}
          <select
            aria-label="Filter by hop count"
            value={hopFilter}
            onChange={(e) => setHopFilter(e.target.value)}
            className="bg-[#121212] border border-[#383838] rounded-md px-3 py-1.5 text-xs text-[#F0EDE8] focus:outline-none focus:border-[#F97316]"
          >
            <option value="all">All Hop Counts</option>
            {availableHops.map((hop) => (
              <option key={hop} value={String(hop)}>
                {hop} {hop === 1 ? 'Hop' : 'Hops'}
              </option>
            ))}
          </select>

          {/* Sort */}
          <button
            type="button"
            onClick={() => setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))}
            className="flex items-center justify-center gap-2 bg-[#343434] hover:bg-[#343434]/80 border border-[#383838] rounded-md px-3 py-1.5 text-xs text-[#F0EDE8] cursor-pointer"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-[#F97316]" />
            <span>{sortOrder === 'newest' ? 'Sort: Newest First' : 'Sort: Oldest First'}</span>
          </button>
        </div>
      </div>

      {filteredAlerts.length === 0 ? (
        <div className="p-8 text-center text-xs text-[#A3A3A3]">
          {alerts.length === 0
            ? 'No SOS alerts have been recorded yet.'
            : 'No alerts match the current search or filter criteria.'}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#343434]/70 text-[#A3A3A3] border-b border-[#383838]">
                <th className="py-2.5 px-4 font-medium">Sender</th>
                <th className="py-2.5 px-4 font-medium">Message</th>
                <th className="py-2.5 px-4 font-medium">Hops</th>
                <th className="py-2.5 px-4 font-medium">Gateway</th>
                <th className="py-2.5 px-4 font-medium">Location</th>
                <th className="py-2.5 px-4 font-medium">Created At</th>
                <th className="py-2.5 px-4 font-medium">Packet ID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#383838]">
              {filteredAlerts.map((alert) => {
                const coords = getEffectiveCoordinates(alert);
                const isSelected = alert.packetId === selectedPacketId;
                return (
                  <tr
                    key={alert.packetId}
                    onClick={() => onSelectAlert(alert)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-[#343434]' : 'hover:bg-[#343434]/50'
                    }`}
                  >
                    <td className="py-2.5 px-4 font-medium text-[#F0EDE8] whitespace-nowrap">
                      {alert.senderName}
                    </td>
                    <td className="py-2.5 px-4 text-[#F0EDE8]/90 max-w-xs truncate">
                      {alert.message}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[#F97316]">{alert.hopCount}</td>
                    <td className="py-2.5 px-4 text-[#A3A3A3] whitespace-nowrap">
                      {alert.gatewayName}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      {coords ? (
                        <span className="inline-flex items-center gap-1 text-[#22C55E]">
                          <MapPin className="w-3.5 h-3.5" />
                          {coords.latitude.toFixed(4)}, {coords.longitude.toFixed(4)}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#A3A3A3]">
                          <MapPinOff className="w-3.5 h-3.5" />
                          Unavailable
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-[#A3A3A3] whitespace-nowrap">
                      {formatTimestamp(alert.createdAtMs)}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[11px] text-[#A3A3A3]">
                      {alert.packetId.slice(0, 12)}…
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
