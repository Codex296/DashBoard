import React from 'react';
import { SCENARIO_LIST } from './scenarios';
import { ScenarioId } from './types';

interface ScenarioSelectorProps {
  selectedScenarioId: ScenarioId;
  onSelectScenario: (id: ScenarioId) => void;
}

export const ScenarioSelector: React.FC<ScenarioSelectorProps> = ({
  selectedScenarioId,
  onSelectScenario,
}) => {
  return (
    <div className="bg-[#111C2E] border border-slate-800 rounded-lg p-3 space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
          Simulation Scenarios
        </h3>
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#F59E0B]/15 text-[#F59E0B] border border-[#F59E0B]/30">
          SIMULATED
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2">
        {SCENARIO_LIST.map((scenario) => {
          const isSelected = scenario.id === selectedScenarioId;
          return (
            <button
              key={scenario.id}
              type="button"
              onClick={() => onSelectScenario(scenario.id)}
              data-testid={`scenario-btn-${scenario.id}`}
              className={`text-left p-2.5 rounded-md border transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[#17243A] border-[#38BDF8] text-[#F8FAFC]'
                  : 'bg-[#0B1220]/70 border-slate-800 text-[#94A3B8] hover:border-slate-700 hover:text-[#F8FAFC]'
              }`}
            >
              <p className="text-xs font-semibold truncate">{scenario.title}</p>
              <p className="text-[10px] text-[#38BDF8] mt-0.5 truncate">{scenario.subtitle}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
};
