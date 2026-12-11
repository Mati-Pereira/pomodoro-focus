import type { AppData, FocusSession, Project, Settings } from '../types';
import {
  APP_DATA_VERSION,
  BACKUP_FORMAT,
  BACKUP_VERSION,
} from './defaults';
import { sanitizeSettings } from './settings';

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

class SchemaError extends Error {}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function fail(message: string): never {
  throw new SchemaError(message);
}

function readString(
  value: unknown,
  field: string,
  options: { maxLength?: number } = {},
): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    fail(`Campo "${field}" inválido.`);
  }
  const trimmed = value.trim();
  if (options.maxLength && trimmed.length > options.maxLength) {
    fail(`Campo "${field}" muito longo.`);
  }
  return trimmed;
}

function readTimestamp(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    fail(`Campo "${field}" inválido.`);
  }
  return value;
}

function readColor(value: unknown, field: string): string {
  if (typeof value !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(value)) {
    fail(`Cor do campo "${field}" inválida.`);
  }
  return value.toLowerCase();
}

function parseProject(value: unknown, index: number): Project {
  if (!isRecord(value)) fail(`Projeto ${index + 1} inválido.`);

  const weeklyGoal = value.weeklyGoalMinutes;
  let weeklyGoalMinutes: number | undefined;
  if (weeklyGoal !== undefined && weeklyGoal !== null) {
    if (
      typeof weeklyGoal !== 'number' ||
      !Number.isFinite(weeklyGoal) ||
      weeklyGoal < 0 ||
      weeklyGoal > 10_080
    ) {
      fail(`Meta semanal do projeto ${index + 1} inválida.`);
    }
    if (weeklyGoal > 0) weeklyGoalMinutes = Math.round(weeklyGoal);
  }

  return {
    id: readString(value.id, 'projects.id'),
    name: readString(value.name, 'projects.name', { maxLength: 60 }),
    color: readColor(value.color, 'projects.color'),
    weeklyGoalMinutes,
    createdAt: readTimestamp(value.createdAt, 'projects.createdAt'),
  };
}

function parseSession(value: unknown, index: number): FocusSession {
  if (!isRecord(value)) fail(`Sessão ${index + 1} inválida.`);

  const startedAt = readTimestamp(value.startedAt, 'sessions.startedAt');
  const endedAt = readTimestamp(value.endedAt, 'sessions.endedAt');
  if (endedAt < startedAt) fail(`Sessão ${index + 1} com intervalo inválido.`);

  const durationMinutes = value.durationMinutes;
  if (
    typeof durationMinutes !== 'number' ||
    !Number.isFinite(durationMinutes) ||
    durationMinutes <= 0 ||
    durationMinutes > 24 * 60
  ) {
    fail(`Duração da sessão ${index + 1} inválida.`);
  }

  let note: string | undefined;
  if (value.note !== undefined && value.note !== null) {
    if (typeof value.note !== 'string' || value.note.length > 500) {
      fail(`Nota da sessão ${index + 1} inválida.`);
    }
    const trimmed = value.note.trim();
    note = trimmed.length > 0 ? trimmed : undefined;
  }

  return {
    id: readString(value.id, 'sessions.id'),
    projectId: readString(value.projectId, 'sessions.projectId'),
    startedAt,
    endedAt,
    durationMinutes: Math.round(durationMinutes),
    note,
  };
}

function parseDataObject(
  value: Record<string, unknown>,
): AppData {
  if (!Array.isArray(value.projects)) fail('Lista de projetos ausente.');
  if (value.projects.length === 0) {
    fail('O backup precisa ter pelo menos um projeto.');
  }
  if (value.projects.length > 200) fail('Quantidade de projetos inválida.');

  const projects = value.projects.map(parseProject);
  const projectIds = new Set<string>();
  for (const project of projects) {
    if (projectIds.has(project.id)) fail('Existem projetos com IDs duplicados.');
    projectIds.add(project.id);
  }

  if (!Array.isArray(value.sessions)) fail('Lista de sessões ausente.');
  if (value.sessions.length > 100_000) fail('Quantidade de sessões inválida.');

  const sessions = value.sessions.map(parseSession);
  const sessionIds = new Set<string>();
  for (const session of sessions) {
    if (sessionIds.has(session.id)) fail('Existem sessões com IDs duplicados.');
    sessionIds.add(session.id);
  }

  if (!isRecord(value.settings)) fail('Configurações ausentes.');
  const settings: Settings = sanitizeSettings(value.settings);

  const requestedActive =
    typeof value.activeProjectId === 'string' ? value.activeProjectId : null;
  const activeProjectId =
    requestedActive && projectIds.has(requestedActive)
      ? requestedActive
      : (projects[0]?.id ?? null);

  return {
    version: APP_DATA_VERSION,
    projects,
    sessions,
    settings,
    activeProjectId,
  };
}

/** Valida o JSON persistido em localStorage. */
export function parseStoredAppData(value: unknown): ValidationResult<AppData> {
  try {
    if (!isRecord(value)) fail('Formato de dados inválido.');
    if (value.version !== APP_DATA_VERSION) {
      fail('Versão de dados locais não suportada.');
    }
    return { ok: true, value: parseDataObject(value) };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof SchemaError
          ? error.message
          : 'Não foi possível ler os dados locais.',
    };
  }
}

export interface BackupFile {
  format: typeof BACKUP_FORMAT;
  version: typeof BACKUP_VERSION;
  exportedAt: string;
  data: {
    projects: Project[];
    sessions: FocusSession[];
    settings: Settings;
    activeProjectId: string | null;
  };
}

/** Valida um arquivo de backup completo antes de substituir os dados locais. */
export function parseBackupFile(value: unknown): ValidationResult<AppData> {
  try {
    if (!isRecord(value)) fail('Arquivo de backup inválido.');
    if (value.format !== BACKUP_FORMAT) {
      fail('Este arquivo não é um backup do Pomodoro Focus.');
    }
    if (value.version !== BACKUP_VERSION) {
      fail('Versão de backup incompatível com este aplicativo.');
    }
    if (!isRecord(value.data)) fail('Conteúdo do backup ausente.');
    return { ok: true, value: parseDataObject(value.data) };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof SchemaError
          ? error.message
          : 'Não foi possível validar o backup.',
    };
  }
}
