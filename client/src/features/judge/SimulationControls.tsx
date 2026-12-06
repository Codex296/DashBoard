import React from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  RefreshCw,
} from 'lucide-react';
import { PlaybackSpeed, SimulationStep } from './types';

interface SimulationControlsProps {
  isPlaying: boolean;
  hasStarted: boolean;
  isComplete: boolean;
  steps: SimulationStep[];
  currentStepIndex: number;
  stepProgress: number;
  speed: PlaybackSpeed;
  totalHops: number;
  disabled?: boolean;
  onPlay: () => void;
  onPause: () => void;
  onResume: () => void;
  onReplay: () => void;
  onReset: () => void;
  onPrevStep: () => void;
  onNextStep: () => void;
  onSpeedChange: (speed: PlaybackSpeed) => void;
  onJumpToStep: (index: number) => void;
}

export const SimulationControls: React.FC<SimulationControlsProps> = ({
  isPlaying,
  hasStarted,
  isComplete,
  steps,
  currentStepIndex,
  stepProgress,
  speed,
  totalHops,
  disabled = false,
  onPlay,
  onPause,
  onResume,
  onReplay,
  onReset,
  onPrevStep,
  onNextStep,
  onSpeedChange,
  onJumpToStep,
}) => {
  const currentStep = steps[currentStepIndex] ?? null;
  const totalSteps = steps.length;

  const overallPercent =
    totalSteps > 0
      ? Math.min(
          100,
          Math.round(((currentStepIndex + (isComplete ? 1 : stepProgress)) / totalSteps) * 100)
        )
      : 0;

  const speeds: PlaybackSpeed[] = [0.5, 1, 2];

  return (
    <div className="bg-[#202020] border border-[#383838] rounded-lg p-4 space-y-3">
      {/* Top Row: Controls & Speed */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {!isPlaying && !hasStarted && (
            <button
              type="button"
              disabled={disabled || totalSteps === 0}
              onClick={onPlay}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#22C55E] hover:bg-[#22C55E]/90 disabled:opacity-40 text-[#121212] font-semibold text-xs cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              Play
            </button>
          )}

          {isPlaying && (
            <button
              type="button"
              disabled={disabled}
              onClick={onPause}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#EAB308] hover:bg-[#EAB308]/90 text-[#121212] font-semibold text-xs cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5" />
              Pause
            </button>
          )}

          {!isPlaying && hasStarted && !isComplete && (
            <button
              type="button"
              disabled={disabled}
              onClick={onResume}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#22C55E] hover:bg-[#22C55E]/90 text-[#121212] font-semibold text-xs cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              Resume
            </button>
          )}

          <button
            type="button"
            disabled={disabled || totalSteps === 0}
            onClick={onReplay}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#343434] hover:bg-[#383838] disabled:opacity-40 border border-[#383838] text-[#F0EDE8] text-xs cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#F97316]" />
            Replay
          </button>

          <button
            type="button"
            disabled={disabled || totalSteps === 0}
            onClick={onReset}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#343434] hover:bg-[#383838] disabled:opacity-40 border border-[#383838] text-[#A3A3A3] hover:text-[#F0EDE8] text-xs cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>

          <div className="flex items-center gap-1 ml-1">
            <button
              type="button"
              disabled={disabled || totalSteps === 0 || currentStepIndex === 0}
              onClick={onPrevStep}
              aria-label="Previous step"
              className="p-1.5 rounded-md bg-[#343434] hover:bg-[#383838] disabled:opacity-40 border border-[#383838] text-[#F0EDE8] cursor-pointer"
              title="Previous Step"
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={disabled || totalSteps === 0 || currentStepIndex >= totalSteps - 1}
              onClick={onNextStep}
              aria-label="Next step"
              className="p-1.5 rounded-md bg-[#343434] hover:bg-[#383838] disabled:opacity-40 border border-[#383838] text-[#F0EDE8] cursor-pointer"
              title="Next Step"
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Playback Speed */}
        <div className="flex items-center gap-2 text-xs">
          <span className="text-[#A3A3A3]">Speed:</span>
          <div className="flex items-center rounded-md overflow-hidden border border-[#383838]">
            {speeds.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onSpeedChange(s)}
                className={`px-2.5 py-1 text-xs font-mono cursor-pointer ${
                  speed === s
                    ? 'bg-[#F97316] text-[#121212] font-bold'
                    : 'bg-[#343434] text-[#A3A3A3] hover:text-[#F0EDE8]'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Progress Bar & Status */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-[#F0EDE8]" data-testid="animation-status-text">
            {!hasStarted
              ? 'Ready to start'
              : currentStep
                ? currentStep.title
                : 'No steps'}
          </span>
          <span className="font-mono text-[#F97316]" data-testid="hop-counter-text">
            Hop {currentStep?.hopNumber ?? 0} / {totalHops} • Step{' '}
            {totalSteps > 0 ? currentStepIndex + 1 : 0} / {totalSteps}
          </span>
        </div>

        <div className="w-full h-2 bg-[#121212] rounded-full overflow-hidden border border-[#383838]">
          <div
            className="h-full bg-[#F97316] transition-[width] duration-75"
            style={{ width: `${hasStarted ? overallPercent : 0}%` }}
          />
        </div>

        {hasStarted && currentStep && (
          <p className="text-xs text-[#A3A3A3]">{currentStep.description}</p>
        )}
      </div>

      {/* Step Timeline */}
      {steps.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pt-1">
          {steps.map((step, idx) => {
            const isActive = hasStarted && idx === currentStepIndex;
            const isPast = hasStarted && idx < currentStepIndex;
            return (
              <button
                key={step.stepIndex}
                type="button"
                onClick={() => onJumpToStep(idx)}
                className={`px-2.5 py-1 rounded text-[11px] whitespace-nowrap border cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-[#F97316]/20 border-[#F97316] text-[#F97316] font-semibold'
                    : isPast
                      ? 'bg-[#22C55E]/15 border-[#22C55E]/40 text-[#22C55E]'
                      : 'bg-[#121212] border-[#383838] text-[#A3A3A3] hover:text-[#F0EDE8]'
                }`}
              >
                {idx + 1}. {step.title}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
