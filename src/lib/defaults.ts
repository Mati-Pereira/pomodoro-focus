import type { AppData, Project } from '../types';
import { DEFAULT_SETTINGS } from './settings';

export const STORAGE_KEY = 'pomodoro-focus:v1';
export const TIMER_STORAGE_KEY = 'pomodoro-focus:timer:v1';
export const APP_DATA_VERSION = 1;
export const BACKUP_FORMAT = 'pomodoro-focus-backup';
export const BACKUP_VERSION = 1;

/** Paleta curada usada no seletor de cor dos projetos. */
export const PROJECT_COLORS = [
  '#e8684a',
  '#f59e0b',
  '#84cc16',
  '#10b981',
  '#14b8a6',
  '#0ea5e9',
  '#6366f1',
  '#8b5cf6',
  '#ec4899',
  '#64748b',
] as const;

export const FOCUS_PRESETS = [
  {
    id: 'classic',
    label: '25 / 5',
    description: 'Clássico',
    focusMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
  },
  {
    id: 'deep',
    label: '50 / 10',
    description: 'Sessão profunda',
    focusMinutes: 50,
    shortBreakMinutes: 10,
    longBreakMinutes: 20,
  },
] as const;

export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function seedProjects(now = Date.now()): Project[] {
  return [
    {
      id: 'proj-estudos',
      name: 'Estudos',
      color: '#8b5cf6',
      createdAt: now,
    },
    {
      id: 'proj-trabalho',
      name: 'Trabalho',
      color: '#0ea5e9',
      createdAt: now,
    },
    {
      id: 'proj-pessoal',
      name: 'Projeto Pessoal',
      color: '#10b981',
      createdAt: now,
    },
  ];
}

export function createDefaultAppData(): AppData {
  const projects = seedProjects();
  return {
    version: APP_DATA_VERSION,
    projects,
    sessions: [],
    settings: { ...DEFAULT_SETTINGS },
    activeProjectId: projects[0]?.id ?? null,
  };
}
