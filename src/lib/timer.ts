import type { Settings, TimerMode } from '../types';

export const TIMER_MODES: TimerMode[] = ['focus', 'shortBreak', 'longBreak'];

export function isTimerMode(value: unknown): value is TimerMode {
  return (
    value === 'focus' || value === 'shortBreak' || value === 'longBreak'
  );
}

export function durationMsForMode(mode: TimerMode, settings: Settings): number {
  const minutes =
    mode === 'focus'
      ? settings.focusMinutes
      : mode === 'shortBreak'
        ? settings.shortBreakMinutes
        : settings.longBreakMinutes;
  return Math.max(1, Math.round(minutes)) * 60_000;
}

export function modeLabel(mode: TimerMode): string {
  switch (mode) {
    case 'focus':
      return 'Foco';
    case 'shortBreak':
      return 'Pausa curta';
    case 'longBreak':
      return 'Pausa longa';
  }
}

export function modeHint(mode: TimerMode): string {
  switch (mode) {
    case 'focus':
      return 'Uma coisa de cada vez.';
    case 'shortBreak':
      return 'Respire, alongue, beba água.';
    case 'longBreak':
      return 'Recarregue de verdade.';
  }
}

export function pad2(value: number): string {
  return value.toString().padStart(2, '0');
}

/**
 * Formata milissegundos como mm:ss (ou h:mm:ss).
 * Usa arredondamento para cima para o relógio não começar em 24:59.
 */
export function formatTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${pad2(minutes)}:${pad2(seconds)}`;
  }
  return `${pad2(minutes)}:${pad2(seconds)}`;
}

export function progressRatio(elapsedMs: number, totalMs: number): number {
  if (!Number.isFinite(totalMs) || totalMs <= 0) return 0;
  return Math.min(1, Math.max(0, elapsedMs / totalMs));
}

/**
 * Próximo modo depois de concluir (ou pular) o modo atual.
 * Após o último foco do conjunto, a pausa é longa.
 */
export function nextModeAfter(
  mode: TimerMode,
  completedInSet: number,
  cyclesBeforeLongBreak: number,
): TimerMode {
  if (mode !== 'focus') return 'focus';
  const cycles = Math.max(1, Math.round(cyclesBeforeLongBreak));
  return completedInSet + 1 >= cycles ? 'longBreak' : 'shortBreak';
}

/** Quantos focos concluídos contam para a próxima pausa longa. */
export function nextCompletedInSet(
  mode: TimerMode,
  completedInSet: number,
): number {
  if (mode === 'focus') return Math.max(0, completedInSet) + 1;
  if (mode === 'longBreak') return 0;
  return Math.max(0, completedInSet);
}

export function canFinishEarly(mode: TimerMode, elapsedMs: number): boolean {
  return mode === 'focus' && elapsedMs >= 60_000;
}

export function focusedMinutesFromMs(elapsedMs: number): number {
  return Math.max(1, Math.round(Math.max(0, elapsedMs) / 60_000));
}

export function timerDocumentTitle(
  remainingMs: number,
  mode: TimerMode,
  isRunning: boolean,
): string {
  return isRunning
    ? `${formatTime(remainingMs)} · ${modeLabel(mode)}`
    : 'Pomodoro Focus';
}

export function cycleNumber(
  mode: TimerMode,
  completedInSet: number,
  cyclesBeforeLongBreak: number,
): number {
  const cycles = Math.max(1, cyclesBeforeLongBreak);
  const base = mode === 'focus' ? completedInSet + 1 : completedInSet;
  return Math.min(cycles, Math.max(1, base));
}
