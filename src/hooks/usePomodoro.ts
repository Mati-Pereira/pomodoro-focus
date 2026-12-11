import { useCallback, useEffect, useRef, useState } from 'react';
import type { PhaseCompletion, Settings, TimerMode, TimerSnapshot } from '../types';
import { loadTimerSnapshot, saveTimerSnapshot } from '../lib/storage';
import {
  canFinishEarly as canFinishEarlyHelper,
  cycleNumber,
  durationMsForMode,
  focusedMinutesFromMs,
  nextCompletedInSet,
  nextModeAfter,
  progressRatio,
  timerDocumentTitle,
} from '../lib/timer';

interface UsePomodoroOptions {
  settings: Settings;
  onPhaseComplete: (completion: PhaseCompletion) => void;
}

export interface PomodoroTimer {
  mode: TimerMode;
  isRunning: boolean;
  remainingMs: number;
  totalMs: number;
  elapsedMs: number;
  progress: number;
  completedInSet: number;
  currentCycle: number;
  canFinishEarly: boolean;
  toggle: () => void;
  reset: () => void;
  resetAll: () => void;
  skip: () => void;
  finishEarly: () => void;
}

function idleSnapshot(
  mode: TimerMode,
  settings: Settings,
  completedInSet = 0,
): TimerSnapshot {
  const totalMs = durationMsForMode(mode, settings);
  return {
    mode,
    isRunning: false,
    endTime: null,
    remainingMs: totalMs,
    totalMs,
    elapsedMs: 0,
    segmentStartedAt: null,
    sessionStartedAt: null,
    completedInSet,
  };
}

function transitionSnapshot(
  mode: TimerMode,
  totalMs: number,
  completedInSet: number,
  autoStart: boolean,
  now: number,
): TimerSnapshot {
  return {
    mode,
    isRunning: autoStart,
    endTime: autoStart ? now + totalMs : null,
    remainingMs: totalMs,
    totalMs,
    elapsedMs: 0,
    segmentStartedAt: autoStart ? now : null,
    sessionStartedAt: autoStart && mode === 'focus' ? now : null,
    completedInSet,
  };
}

function initialSnapshot(settings: Settings): TimerSnapshot {
  const restored = loadTimerSnapshot();
  if (!restored) return idleSnapshot('focus', settings);

  // Um timer parado e sem tempo decorrido deve adotar as configurações atuais.
  if (!restored.isRunning && restored.elapsedMs === 0) {
    const totalMs = durationMsForMode(restored.mode, settings);
    return {
      ...restored,
      totalMs,
      remainingMs: totalMs,
    };
  }
  return restored;
}

export function usePomodoro({
  settings,
  onPhaseComplete,
}: UsePomodoroOptions): PomodoroTimer {
  const [snapshot, setSnapshot] = useState<TimerSnapshot>(() =>
    initialSnapshot(settings),
  );
  const [now, setNow] = useState<number>(() => Date.now());
  const processedEndTimeRef = useRef<number | null>(null);
  const optionsRef = useRef({ onPhaseComplete });
  const settingsRef = useRef(settings);

  useEffect(() => {
    optionsRef.current = { onPhaseComplete };
  }, [onPhaseComplete]);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const { focusMinutes, shortBreakMinutes, longBreakMinutes } = settings;

  // Atualiza um timer ocioso e recém-resetado quando as durações mudam.
  useEffect(() => {
    setSnapshot((previous) => {
      if (previous.isRunning || previous.elapsedMs > 0) return previous;
      const totalMs = durationMsForMode(previous.mode, settingsRef.current);
      if (
        previous.totalMs === totalMs &&
        previous.remainingMs === totalMs
      ) {
        return previous;
      }
      return { ...previous, totalMs, remainingMs: totalMs };
    });
  }, [focusMinutes, shortBreakMinutes, longBreakMinutes]);

  useEffect(() => {
    saveTimerSnapshot(snapshot);
  }, [snapshot]);

  useEffect(() => {
    if (!snapshot.isRunning) return;
    const interval = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(interval);
  }, [snapshot.isRunning]);

  // Ao voltar de segundo plano, recalcula imediatamente com base no endTime.
  useEffect(() => {
    const sync = () => setNow(Date.now());
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('focus', sync);
    return () => {
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('focus', sync);
    };
  }, []);

  const completePhase = useCallback((current: TimerSnapshot) => {
    const endedAt = current.endTime ?? Date.now();
    const elapsedMs = Math.min(
      current.totalMs,
      current.elapsedMs +
        (current.segmentStartedAt === null
          ? 0
          : Math.max(0, endedAt - current.segmentStartedAt)),
    );
    const currentSettings = settingsRef.current;
    const nextMode = nextModeAfter(
      current.mode,
      current.completedInSet,
      currentSettings.cyclesBeforeLongBreak,
    );
    const completedInSet = nextCompletedInSet(
      current.mode,
      current.completedInSet,
    );
    const autoStart =
      nextMode === 'focus'
        ? currentSettings.autoStartFocus
        : currentSettings.autoStartBreaks;
    const totalMs = durationMsForMode(nextMode, currentSettings);
    const timestamp = Date.now();

    setNow(timestamp);
    setSnapshot(
      transitionSnapshot(
        nextMode,
        totalMs,
        completedInSet,
        autoStart,
        timestamp,
      ),
    );

    try {
      optionsRef.current.onPhaseComplete({
        completedMode: current.mode,
        nextMode,
        startedAt:
          current.mode === 'focus'
            ? (current.sessionStartedAt ?? endedAt - elapsedMs)
            : null,
        endedAt,
        elapsedMs,
        durationMinutes:
          current.mode === 'focus' ? focusedMinutesFromMs(elapsedMs) : 0,
      });
    } catch (error) {
      console.error('[pomodoro] Erro ao registrar a fase concluída.', error);
    }
  }, []);

  useEffect(() => {
    if (!snapshot.isRunning || snapshot.endTime === null) return;
    if (now < snapshot.endTime) return;
    if (processedEndTimeRef.current === snapshot.endTime) return;
    processedEndTimeRef.current = snapshot.endTime;
    completePhase(snapshot);
  }, [now, snapshot, completePhase]);

  const toggle = useCallback(() => {
    const timestamp = Date.now();
    setNow(timestamp);
    setSnapshot((previous) => {
      if (previous.isRunning) {
        const remainingMs = Math.max(
          0,
          (previous.endTime ?? timestamp) - timestamp,
        );
        const elapsedMs = Math.min(
          previous.totalMs,
          previous.elapsedMs +
            (previous.segmentStartedAt === null
              ? 0
              : Math.max(0, timestamp - previous.segmentStartedAt)),
        );
        return {
          ...previous,
          isRunning: false,
          endTime: null,
          remainingMs,
          elapsedMs,
          segmentStartedAt: null,
        };
      }

      const remainingMs =
        previous.remainingMs > 0 ? previous.remainingMs : previous.totalMs;
      return {
        ...previous,
        isRunning: true,
        endTime: timestamp + remainingMs,
        remainingMs,
        segmentStartedAt: timestamp,
        sessionStartedAt:
          previous.mode === 'focus'
            ? (previous.sessionStartedAt ?? timestamp)
            : null,
      };
    });
  }, []);

  const reset = useCallback(() => {
    processedEndTimeRef.current = null;
    const timestamp = Date.now();
    setNow(timestamp);
    setSnapshot((previous) => {
      const totalMs = durationMsForMode(
        previous.mode,
        settingsRef.current,
      );
      return {
        mode: previous.mode,
        isRunning: false,
        endTime: null,
        remainingMs: totalMs,
        totalMs,
        elapsedMs: 0,
        segmentStartedAt: null,
        sessionStartedAt: null,
        completedInSet: previous.completedInSet,
      };
    });
  }, []);

  const resetAll = useCallback(() => {
    processedEndTimeRef.current = null;
    const timestamp = Date.now();
    setNow(timestamp);
    setSnapshot(idleSnapshot('focus', settingsRef.current));
  }, []);

  const skip = useCallback(() => {
    processedEndTimeRef.current = null;
    const timestamp = Date.now();
    setNow(timestamp);
    setSnapshot((previous) => {
      const nextMode: TimerMode =
        previous.mode === 'focus' ? 'shortBreak' : 'focus';
      const completedInSet =
        previous.mode === 'longBreak' ? 0 : previous.completedInSet;
      const totalMs = durationMsForMode(nextMode, settingsRef.current);
      return transitionSnapshot(
        nextMode,
        totalMs,
        completedInSet,
        false,
        timestamp,
      );
    });
  }, []);

  const finishEarly = useCallback(() => {
    const current = snapshot;
    if (current.mode !== 'focus') return;

    const timestamp = Date.now();
    const elapsedMs = Math.min(
      current.totalMs,
      current.elapsedMs +
        (current.segmentStartedAt === null
          ? 0
          : Math.max(0, timestamp - current.segmentStartedAt)),
    );
    if (elapsedMs < 60_000) return;

    const currentSettings = settingsRef.current;
    const nextMode = nextModeAfter(
      'focus',
      current.completedInSet,
      currentSettings.cyclesBeforeLongBreak,
    );
    const completedInSet = nextCompletedInSet(
      'focus',
      current.completedInSet,
    );
    const totalMs = durationMsForMode(nextMode, currentSettings);

    processedEndTimeRef.current = null;
    setNow(timestamp);
    setSnapshot({
      mode: nextMode,
      isRunning: false,
      endTime: null,
      remainingMs: totalMs,
      totalMs,
      elapsedMs: 0,
      segmentStartedAt: null,
      sessionStartedAt: null,
      completedInSet,
    });

    try {
      optionsRef.current.onPhaseComplete({
        completedMode: 'focus',
        nextMode,
        startedAt: current.sessionStartedAt ?? timestamp - elapsedMs,
        endedAt: timestamp,
        elapsedMs,
        durationMinutes: focusedMinutesFromMs(elapsedMs),
      });
    } catch (error) {
      console.error('[pomodoro] Erro ao registrar foco antecipado.', error);
    }
  }, [snapshot]);

  const remainingMs = Math.min(
    snapshot.totalMs,
    Math.max(
      0,
      snapshot.isRunning && snapshot.endTime !== null
        ? snapshot.endTime - now
        : snapshot.remainingMs,
    ),
  );
  const elapsedMs = Math.min(
    snapshot.totalMs,
    Math.max(
      0,
      snapshot.elapsedMs +
        (snapshot.segmentStartedAt === null
          ? 0
          : Math.max(0, now - snapshot.segmentStartedAt)),
    ),
  );
  const title = timerDocumentTitle(
    remainingMs,
    snapshot.mode,
    snapshot.isRunning,
  );

  useEffect(() => {
    document.title = title;
  }, [title]);

  return {
    mode: snapshot.mode,
    isRunning: snapshot.isRunning,
    remainingMs,
    totalMs: snapshot.totalMs,
    elapsedMs,
    progress: progressRatio(elapsedMs, snapshot.totalMs),
    completedInSet: snapshot.completedInSet,
    currentCycle: cycleNumber(
      snapshot.mode,
      snapshot.completedInSet,
      settings.cyclesBeforeLongBreak,
    ),
    canFinishEarly: canFinishEarlyHelper(snapshot.mode, elapsedMs),
    toggle,
    reset,
    resetAll,
    skip,
    finishEarly,
  };
}
