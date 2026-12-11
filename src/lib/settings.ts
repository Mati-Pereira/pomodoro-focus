import type { Settings, ThemePreference } from '../types';

export const SETTINGS_LIMITS = {
  focusMinutes: { min: 1, max: 180 },
  shortBreakMinutes: { min: 1, max: 60 },
  longBreakMinutes: { min: 1, max: 90 },
  cyclesBeforeLongBreak: { min: 1, max: 12 },
} as const;

export const DEFAULT_SETTINGS: Settings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  cyclesBeforeLongBreak: 4,
  autoStartBreaks: false,
  autoStartFocus: false,
  soundEnabled: true,
  notificationsEnabled: true,
  theme: 'dark',
};

const THEMES: ThemePreference[] = ['light', 'dark', 'system'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function clampNumber(
  value: number,
  min: number,
  max: number,
): number {
  return Math.min(max, Math.max(min, value));
}

function numberOr(
  value: unknown,
  fallback: number,
  min: number,
  max: number,
): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return clampNumber(Math.round(value), min, max);
}

function booleanOr(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

/** Normaliza qualquer objeto parcial de configurações, aplicando limites seguros. */
export function sanitizeSettings(input: unknown): Settings {
  const raw = isRecord(input) ? input : {};
  const theme = THEMES.includes(raw.theme as ThemePreference)
    ? (raw.theme as ThemePreference)
    : DEFAULT_SETTINGS.theme;

  return {
    focusMinutes: numberOr(
      raw.focusMinutes,
      DEFAULT_SETTINGS.focusMinutes,
      SETTINGS_LIMITS.focusMinutes.min,
      SETTINGS_LIMITS.focusMinutes.max,
    ),
    shortBreakMinutes: numberOr(
      raw.shortBreakMinutes,
      DEFAULT_SETTINGS.shortBreakMinutes,
      SETTINGS_LIMITS.shortBreakMinutes.min,
      SETTINGS_LIMITS.shortBreakMinutes.max,
    ),
    longBreakMinutes: numberOr(
      raw.longBreakMinutes,
      DEFAULT_SETTINGS.longBreakMinutes,
      SETTINGS_LIMITS.longBreakMinutes.min,
      SETTINGS_LIMITS.longBreakMinutes.max,
    ),
    cyclesBeforeLongBreak: numberOr(
      raw.cyclesBeforeLongBreak,
      DEFAULT_SETTINGS.cyclesBeforeLongBreak,
      SETTINGS_LIMITS.cyclesBeforeLongBreak.min,
      SETTINGS_LIMITS.cyclesBeforeLongBreak.max,
    ),
    autoStartBreaks: booleanOr(
      raw.autoStartBreaks,
      DEFAULT_SETTINGS.autoStartBreaks,
    ),
    autoStartFocus: booleanOr(
      raw.autoStartFocus,
      DEFAULT_SETTINGS.autoStartFocus,
    ),
    soundEnabled: booleanOr(
      raw.soundEnabled,
      DEFAULT_SETTINGS.soundEnabled,
    ),
    notificationsEnabled: booleanOr(
      raw.notificationsEnabled,
      DEFAULT_SETTINGS.notificationsEnabled,
    ),
    theme,
  };
}
