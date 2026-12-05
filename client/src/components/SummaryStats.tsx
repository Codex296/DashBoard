import React from 'react';
import { AlertTriangle, Calendar, MapPin, MapPinOff, GitBranch } from 'lucide-react';
import { DashboardSummary } from '../utils/formatters';

interface SummaryStatsProps {
  summary: DashboardSummary;
}

export const SummaryStats: React.FC<SummaryStatsProps> = ({ summary }) => {
  const cards = [
    {
      label: 'Total SOS Alerts',
      value: String(summary.totalAlerts),
      icon: AlertTriangle,
      accent: 'text-[#EF4444]',
      border: 'border-slate-800',
    },
    {
      label: 'Alerts Received Today',
      value: String(summary.alertsToday),
      icon: Calendar,
      accent: 'text-[#F59E0B]',
      border: 'border-slate-800',
    },
    {
      label: 'With GPS Location',
      value: String(summary.withGps),
      icon: MapPin,
      accent: 'text-[#22C55E]',
      border: 'border-slate-800',
    },
    {
      label: 'Without GPS',
      value: String(summary.withoutGps),
      icon: MapPinOff,
      accent: 'text-[#94A3B8]',
      border: 'border-slate-800',
    },
    {
      label: 'Average Hop Count',
      value: summary.averageHopCount !== null ? String(summary.averageHopCount) : 'No alerts',
      icon: GitBranch,
      accent: 'text-[#38BDF8]',
      border: 'border-slate-800',
    },
  ];

  return (
    <section
      aria-label="Summary Statistics"
      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className={`bg-[#111C2E] border ${card.border} rounded-lg px-4 py-3 flex items-center justify-between`}
          >
            <div>
              <p className="text-xs text-[#94A3B8] font-medium">{card.label}</p>
              <p className="text-xl font-bold text-[#F8FAFC] mt-1">{card.value}</p>
            </div>
            <div className={`p-2 rounded-md bg-[#17243A] ${card.accent}`}>
              <Icon className="w-4 h-4" />
            </div>
          </div>
        );
      })}
    </section>
  );
};
