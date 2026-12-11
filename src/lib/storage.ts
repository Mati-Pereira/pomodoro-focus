import type { AppData, TimerSnapshot } from '../types';
import { createDefaultAppData, TIMER_STORAGE_KEY, STORAGE_KEY } from './defaults';
import { isTimerMode } from './timer';
import { parseStoredAppData } from './validation';

function hasLocalStorage(): boolean {
  try {
    return typeof localStorage !== 'undefined';
  } catch {
    return false;
  }
}

export function loadAppData(): AppData {
  if (!hasLocalStorage()) return createDefaultAppData();

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultAppData();

    const parsed: unknown = JSON.parse(raw);
    const result = parseStoredAppData(parsed);
    return result.ok ? result.value : createDefaultAppData();
  } catch (error) {
    console.warn('[pomodoro] Não foi possível carregar os dados locais.', error);
    return createDefaultAppData();
  }
}

export function saveAppData(data: AppData): void {
  if (!hasLocalStorage()) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.warn('[pomodoro] Não foi possível salvar os dados locais.', error);
  }
}

function finiteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function nonNegative(value: unknown, fallback = 0): number {
  const number = finiteNumber(value);
  return number === null ? fallback : Math.max(0, number);
}

/** Recupera o timer com validação defensiva — um snapshot velho nunca quebra o app. */
export function loadTimerSnapshot(): TimerSnapshot | null {
  if (!hasLocalStorage()) return null;

  try {
    const raw = localStorage.getItem(TIMER_STORAGE_KEY);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return null;

    const rawSnapshot = value as Record<string, unknown>;
    if (!isTimerMode(rawSnapshot.mode)) return null;

    const totalMs = finiteNumber(rawSnapshot.totalMs);
    if (totalMs === null || totalMs <= 0) return null;

    const completedInSet = Math.min(
      100,
      Math.max(0, Math.round(nonNegative(rawSnapshot.completedInSet))),
    );

    const storedRunning = rawSnapshot.isRunning === true;
    const endTime = finiteNumber(rawSnapshot.endTime);
    const segmentStartedAt = finiteNumber(rawSnapshot.segmentStartedAt);
    const canRun =
      storedRunning &&
      endTime !== null &&
      endTime > 0 &&
      segmentStartedAt !== null;

    const elapsedMs = Math.min(totalMs, nonNegative(rawSnapshot.elapsedMs));
    const storedSessionStartedAt = finiteNumber(rawSnapshot.sessionStartedAt);
    const sessionStartedAt =
      storedSessionStartedAt !== null && storedSessionStartedAt > 0
        ? storedSessionStartedAt
        : null;

    if (!canRun) {
      return {
        mode: rawSnapshot.mode,
        isRunning: false,
        endTime: null,
        remainingMs: Math.min(totalMs, nonNegative(rawSnapshot.remainingMs)),
        totalMs,
        elapsedMs,
        segmentStartedAt: null,
        sessionStartedAt,
        completedInSet,
      };
    }

    return {
      mode: rawSnapshot.mode,
      isRunning: true,
      endTime,
      remainingMs: Math.max(0, endTime - Date.now()),
      totalMs,
      elapsedMs,
      segmentStartedAt,
      sessionStartedAt:
        sessionStartedAt !== null && sessionStartedAt > 0
          ? sessionStartedAt
          : null,
      completedInSet,
    };
  } catch (error) {
    console.warn('[pomodoro] Snapshot do timer inválido.', error);
    return null;
  }
}

export function saveTimerSnapshot(snapshot: TimerSnapshot): void {
  if (!hasLocalStorage()) return;
  try {
    localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(snapshot));
  } catch (error) {
    console.warn('[pomodoro] Não foi possível salvar o timer.', error);
  }
}

export function clearTimerSnapshot(): void {
  if (!hasLocalStorage()) return;
  try {
    localStorage.removeItem(TIMER_STORAGE_KEY);
  } catch {
    // Silencioso: o timer é apenas um estado de conveniência.
  }
}
