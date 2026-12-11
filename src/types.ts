export type TimerMode = 'focus' | 'shortBreak' | 'longBreak';

export type ThemePreference = 'light' | 'dark' | 'system';

export interface Project {
  id: string;
  name: string;
  color: string;
  weeklyGoalMinutes?: number;
  createdAt: number;
}

export interface FocusSession {
  id: string;
  projectId: string;
  startedAt: number;
  endedAt: number;
  durationMinutes: number;
  note?: string;
}

export interface Settings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  cyclesBeforeLongBreak: number;
  autoStartBreaks: boolean;
  autoStartFocus: boolean;
  soundEnabled: boolean;
  notificationsEnabled: boolean;
  theme: ThemePreference;
}

export interface AppData {
  version: number;
  projects: Project[];
  sessions: FocusSession[];
  settings: Settings;
  activeProjectId: string | null;
}

/**
 * Estado serializável do timer. `endTime` é a fonte da verdade enquanto roda,
 * então fechar/minimizar o app não atrasa a contagem.
 */
export interface TimerSnapshot {
  mode: TimerMode;
  isRunning: boolean;
  endTime: number | null;
  remainingMs: number;
  totalMs: number;
  elapsedMs: number;
  segmentStartedAt: number | null;
  sessionStartedAt: number | null;
  completedInSet: number;
}

export interface ProjectDraft {
  name: string;
  color: string;
  weeklyGoalMinutes?: number;
}

export interface PhaseCompletion {
  completedMode: TimerMode;
  nextMode: TimerMode;
  startedAt: number | null;
  endedAt: number;
  elapsedMs: number;
  durationMinutes: number;
}
