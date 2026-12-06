import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { SosAlert } from '../../types/alert';
import { formatTimestamp, getEffectiveCoordinates } from '../../utils/formatters';

interface AnalyticsPanelProps {
  alerts: SosAlert[];
}

export const AnalyticsPanel: React.FC<AnalyticsPanelProps> = ({ alerts }) => {
  const { timelineData, hopData, gpsData, recentActivity } = useMemo(() => {
    const timeBuckets = new Map<string, { label: string; count: number; sortKey: number }>();
    for (const alert of alerts) {
      const date = new Date(alert.createdAtMs);
      const bucketDate = new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate(),
        date.getHours(),
        0,
        0,
        0
      );
      const sortKey = bucketDate.getTime();
      const label = bucketDate.toLocaleTimeString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
      });
      const existing = timeBuckets.get(String(sortKey));
      if (existing) {
        existing.count += 1;
      } else {
        timeBuckets.set(String(sortKey), { label, count: 1, sortKey });
      }
    }
    const timeline = Array.from(timeBuckets.values()).sort((a, b) => a.sortKey - b.sortKey);

    const hopMap = new Map<number, number>();
    for (const alert of alerts) {
      hopMap.set(alert.hopCount, (hopMap.get(alert.hopCount) ?? 0) + 1);
    }
    const hops = Array.from(hopMap.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([hopCount, count]) => ({
        hops: `${hopCount} ${hopCount === 1 ? 'hop' : 'hops'}`,
        count,
      }));

    let withGps = 0;
    let withoutGps = 0;
    for (const alert of alerts) {
      if (getEffectiveCoordinates(alert)) {
        withGps += 1;
      } else {
        withoutGps += 1;
      }
    }
    const gps = [
      { name: 'With GPS', value: withGps, color: '#22C55E' },
      { name: 'Without GPS', value: withoutGps, color: '#A3A3A3' },
    ];

    const recent = alerts.slice(0, 5);

    return {
      timelineData: timeline,
      hopData: hops,
      gpsData: gps,
      recentActivity: recent,
    };
  }, [alerts]);

  if (alerts.length === 0) {
    return (
      <div className="bg-[#202020] border border-[#383838] rounded-lg p-10 flex flex-col items-center justify-center text-center">
        <BarChart3 className="w-10 h-10 text-[#A3A3A3]/50 mb-3" />
        <h2 className="text-base font-semibold text-[#F0EDE8]">No Analytics Data Yet</h2>
        <p className="text-xs text-[#A3A3A3] mt-1 max-w-md">
          Charts are computed directly from live backend SOS packets. Once alerts arrive, this
          panel will display timeline trends, hop distributions, and GPS availability.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="bg-[#202020] border border-[#383838] rounded-lg p-4">
        <h3 className="text-sm font-semibold text-[#F0EDE8] mb-1">SOS Alerts Over Time</h3>
        <p className="text-xs text-[#A3A3A3] mb-4">Grouped by original creation hour</p>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={timelineData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#383838" />
              <XAxis dataKey="label" stroke="#A3A3A3" fontSize={11} />
              <YAxis stroke="#A3A3A3" fontSize={11} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#343434',
                  borderColor: '#383838',
                  color: '#F0EDE8',
                  fontSize: '12px',
                }}
              />
              <Area
                type="monotone"
                dataKey="count"
                stroke="#E5484D"
                fill="#E5484D"
                fillOpacity={0.2}
                name="Alerts"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-[#202020] border border-[#383838] rounded-lg p-4">
        <h3 className="text-sm font-semibold text-[#F0EDE8] mb-1">Alerts by Hop Count</h3>
        <p className="text-xs text-[#A3A3A3] mb-4">Distribution of mesh relay hops</p>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={hopData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#383838" />
              <XAxis dataKey="hops" stroke="#A3A3A3" fontSize={11} />
              <YAxis stroke="#A3A3A3" fontSize={11} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#343434',
                  borderColor: '#383838',
                  color: '#F0EDE8',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="count" fill="#F97316" radius={[4, 4, 0, 0]} name="Alerts" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-[#202020] border border-[#383838] rounded-lg p-4">
        <h3 className="text-sm font-semibold text-[#F0EDE8] mb-1">GPS Coordinate Availability</h3>
        <p className="text-xs text-[#A3A3A3] mb-4">
          Alerts with valid coordinates vs. alerts without GPS
        </p>
        <div className="h-64 flex items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={gpsData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={85}
                paddingAngle={3}
              >
                {gpsData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: '#343434',
                  borderColor: '#383838',
                  color: '#F0EDE8',
                  fontSize: '12px',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="flex justify-center gap-6 text-xs mt-1">
          {gpsData.map((entry) => (
            <div key={entry.name} className="flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              <span className="text-[#A3A3A3]">
                {entry.name}: <strong className="text-[#F0EDE8]">{entry.value}</strong>
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-[#202020] border border-[#383838] rounded-lg p-4">
        <h3 className="text-sm font-semibold text-[#F0EDE8] mb-1">Recent Relay Activity</h3>
        <p className="text-xs text-[#A3A3A3] mb-3">Latest 5 SOS packets uploaded by gateways</p>
        <div className="space-y-2.5">
          {recentActivity.map((alert) => (
            <div
              key={alert.packetId}
              className="bg-[#343434] border border-[#383838] rounded-md p-3 flex items-center justify-between gap-3 text-xs"
            >
              <div className="min-w-0">
                <p className="font-semibold text-[#F0EDE8] truncate">
                  {alert.senderName} → {alert.gatewayName}
                </p>
                <p className="text-[#A3A3A3] truncate mt-0.5">{alert.message}</p>
              </div>
              <div className="text-right shrink-0">
                <span className="text-[#F97316] font-mono block">{alert.hopCount} hops</span>
                <span className="text-[10px] text-[#A3A3A3]">
                  {formatTimestamp(alert.receivedAtMs ?? alert.uploadedAtMs)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
