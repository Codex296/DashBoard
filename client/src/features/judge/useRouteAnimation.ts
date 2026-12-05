import { useCallback, useEffect, useRef, useState } from 'react';
import { PlaybackSpeed, SimulationStep } from './types';

const BASE_STEP_DURATION_MS: Record<SimulationStep['type'], number> = {
  create: 700,
  transmit: 1150,
  receive: 650,
  forward: 600,
  gateway_upload: 750,
  delivered: 800,
  waiting: 800,
  blocked: 800,
};

export interface UseRouteAnimationResult {
  isPlaying: boolean;
  hasStarted: boolean;
  isComplete: boolean;
  currentStepIndex: number;
  stepProgress: number;
  speed: PlaybackSpeed;
  currentStep: SimulationStep | null;
  play: () => void;
  pause: () => void;
  resume: () => void;
  replay: () => void;
  reset: () => void;
  prevStep: () => void;
  nextStep: () => void;
  setSpeed: (speed: PlaybackSpeed) => void;
  jumpToStep: (index: number) => void;
}

export function useRouteAnimation(
  steps: SimulationStep[],
  resetKey: string
): UseRouteAnimationResult {
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [stepProgress, setStepProgress] = useState(0);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);

  const rafIdRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number | null>(null);
  const progressRef = useRef<number>(0);
  const stepIndexRef = useRef<number>(0);

  const cancelLoop = useCallback(() => {
    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    lastFrameTimeRef.current = null;
  }, []);

  // Reset animation cleanly whenever scenario/mode/route changes
  useEffect(() => {
    cancelLoop();
    setIsPlaying(false);
    setHasStarted(false);
    setCurrentStepIndex(0);
    setStepProgress(0);
    stepIndexRef.current = 0;
    progressRef.current = 0;
  }, [resetKey, cancelLoop]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cancelLoop();
    };
  }, [cancelLoop]);

  const totalSteps = steps.length;
  const isComplete =
    totalSteps > 0 && currentStepIndex === totalSteps - 1 && stepProgress >= 1;

  useEffect(() => {
    if (!isPlaying || totalSteps === 0) {
      cancelLoop();
      return;
    }

    const tick = (now: number) => {
      if (lastFrameTimeRef.current === null) {
        lastFrameTimeRef.current = now;
      }
      const deltaMs = now - lastFrameTimeRef.current;
      lastFrameTimeRef.current = now;

      const idx = stepIndexRef.current;
      const step = steps[idx];
      if (!step) {
        setIsPlaying(false);
        return;
      }

      const duration = BASE_STEP_DURATION_MS[step.type] / speed;
      const nextProgress = progressRef.current + deltaMs / duration;

      if (nextProgress >= 1) {
        if (idx < totalSteps - 1) {
          stepIndexRef.current = idx + 1;
          progressRef.current = 0;
          setCurrentStepIndex(idx + 1);
          setStepProgress(0);
        } else {
          progressRef.current = 1;
          setStepProgress(1);
          setIsPlaying(false);
          cancelLoop();
          return;
        }
      } else {
        progressRef.current = nextProgress;
        setStepProgress(nextProgress);
      }

      rafIdRef.current = window.requestAnimationFrame(tick);
    };

    rafIdRef.current = window.requestAnimationFrame(tick);
    return () => cancelLoop();
  }, [isPlaying, speed, steps, totalSteps, cancelLoop]);

  const play = useCallback(() => {
    if (totalSteps === 0) return;
    if (isComplete) {
      stepIndexRef.current = 0;
      progressRef.current = 0;
      setCurrentStepIndex(0);
      setStepProgress(0);
    }
    setHasStarted(true);
    setIsPlaying(true);
  }, [totalSteps, isComplete]);

  const pause = useCallback(() => {
    setIsPlaying(false);
  }, []);

  const resume = useCallback(() => {
    if (totalSteps === 0 || isComplete) return;
    setHasStarted(true);
    setIsPlaying(true);
  }, [totalSteps, isComplete]);

  const replay = useCallback(() => {
    if (totalSteps === 0) return;
    cancelLoop();
    stepIndexRef.current = 0;
    progressRef.current = 0;
    setCurrentStepIndex(0);
    setStepProgress(0);
    setHasStarted(true);
    setIsPlaying(true);
  }, [totalSteps, cancelLoop]);

  const reset = useCallback(() => {
    cancelLoop();
    stepIndexRef.current = 0;
    progressRef.current = 0;
    setIsPlaying(false);
    setHasStarted(false);
    setCurrentStepIndex(0);
    setStepProgress(0);
  }, [cancelLoop]);

  const prevStep = useCallback(() => {
    if (totalSteps === 0) return;
    cancelLoop();
    setIsPlaying(false);
    setHasStarted(true);
    const nextIdx = Math.max(0, stepIndexRef.current - 1);
    stepIndexRef.current = nextIdx;
    progressRef.current = 0;
    setCurrentStepIndex(nextIdx);
    setStepProgress(0);
  }, [totalSteps, cancelLoop]);

  const nextStep = useCallback(() => {
    if (totalSteps === 0) return;
    cancelLoop();
    setIsPlaying(false);
    setHasStarted(true);
    const nextIdx = Math.min(totalSteps - 1, stepIndexRef.current + 1);
    stepIndexRef.current = nextIdx;
    const isLast = nextIdx === totalSteps - 1;
    progressRef.current = isLast ? 1 : 0;
    setCurrentStepIndex(nextIdx);
    setStepProgress(isLast ? 1 : 0);
  }, [totalSteps, cancelLoop]);

  const jumpToStep = useCallback(
    (index: number) => {
      if (totalSteps === 0) return;
      cancelLoop();
      setIsPlaying(false);
      setHasStarted(true);
      const clamped = Math.max(0, Math.min(totalSteps - 1, index));
      stepIndexRef.current = clamped;
      progressRef.current = clamped === totalSteps - 1 ? 1 : 0;
      setCurrentStepIndex(clamped);
      setStepProgress(progressRef.current);
    },
    [totalSteps, cancelLoop]
  );

  const currentStep = totalSteps > 0 ? steps[currentStepIndex] ?? null : null;

  return {
    isPlaying,
    hasStarted,
    isComplete,
    currentStepIndex,
    stepProgress,
    speed,
    currentStep,
    play,
    pause,
    resume,
    replay,
    reset,
    prevStep,
    nextStep,
    setSpeed,
    jumpToStep,
  };
}
