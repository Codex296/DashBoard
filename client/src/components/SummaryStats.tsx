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
      accent: 'text-[#E5484D]',
      border: 'border-[#383838]',
    },
    {
      label: 'Alerts Received Today',
      value: String(summary.alertsToday),
      icon: Calendar,
      accent: 'text-[#EAB308]',
      border: 'border-[#383838]',
    },
    {
      label: 'With GPS Location',
      value: String(summary.withGps),
      icon: MapPin,
      accent: 'text-[#22C55E]',
      border: 'border-[#383838]',
    },
    {
      label: 'Without GPS',
      value: String(summary.withoutGps),
      icon: MapPinOff,
      accent: 'text-[#A3A3A3]',
      border: 'border-[#383838]',
    },
    {
      label: 'Average Hop Count',
      value: summary.averageHopCount !== null ? String(summary.averageHopCount) : 'No alerts',
      icon: GitBranch,
      accent: 'text-[#F97316]',
      border: 'border-[#383838]',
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
            className={`bg-[#202020] border ${card.border} rounded-lg px-4 py-3 flex items-center justify-between`}
          >
            <div>
              <p className="text-xs text-[#A3A3A3] font-medium">{card.label}</p>
              <p className="text-xl font-bold text-[#F0EDE8] mt-1">{card.value}</p>
            </div>
            <div className={`p-2 rounded-md bg-[#343434] ${card.accent}`}>
              <Icon className="w-4 h-4" />
            </div>
          </div>
        );
      })}
    </section>
  );
};
