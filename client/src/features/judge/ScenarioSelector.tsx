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
    <div className="bg-[#202020] border border-[#383838] rounded-lg p-3 space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#A3A3A3]">
          Simulation Scenarios
        </h3>
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#EAB308]/15 text-[#EAB308] border border-[#EAB308]/30">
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
                  ? 'bg-[#343434] border-[#F97316] text-[#F0EDE8]'
                  : 'bg-[#121212]/70 border-[#383838] text-[#A3A3A3] hover:border-[#F97316]/50 hover:text-[#F0EDE8]'
              }`}
            >
              <p className="text-xs font-semibold truncate">{scenario.title}</p>
              <p className="text-[10px] text-[#F97316] mt-0.5 truncate">{scenario.subtitle}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
};
