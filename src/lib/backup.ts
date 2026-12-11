import { Capacitor } from '@capacitor/core';
import type { AppData } from '../types';
import { BACKUP_FORMAT, BACKUP_VERSION } from './defaults';
import {
  parseBackupFile,
  type BackupFile,
  type ValidationResult,
} from './validation';

export function createBackupFile(data: AppData): BackupFile {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    data: {
      projects: data.projects,
      sessions: data.sessions,
      settings: data.settings,
      activeProjectId: data.activeProjectId,
    },
  };
}

export function backupFilename(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = `${now.getMonth() + 1}`.padStart(2, '0');
  const day = `${now.getDate()}`.padStart(2, '0');
  return `pomodoro-focus-backup-${year}-${month}-${day}.json`;
}

function triggerDownload(json: string, filename: string): void {
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2_000);
}

/**
 * Exporta o backup como arquivo. Em Android tenta a folha de compartilhamento
 * nativa primeiro; no desktop/navegador baixa o .json diretamente.
 */
export async function saveBackupFile(
  data: AppData,
): Promise<'shared' | 'downloaded'> {
  const json = JSON.stringify(createBackupFile(data), null, 2);
  const filename = backupFilename();

  try {
    const file = new File([json], filename, { type: 'application/json' });
    const canShareFiles =
      Capacitor.isNativePlatform() &&
      typeof navigator !== 'undefined' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] });

    if (canShareFiles) {
      await navigator.share({
        title: 'Backup do Pomodoro Focus',
        files: [file],
      });
      return 'shared';
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return 'shared';
    }
    console.warn('[pomodoro] Compartilhamento indisponível, baixando arquivo.', error);
  }

  triggerDownload(json, filename);
  return 'downloaded';
}

export function parseBackupText(text: string): ValidationResult<AppData> {
  if (text.length > 10 * 1024 * 1024) {
    return { ok: false, error: 'O arquivo de backup é muito grande.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: 'Arquivo JSON inválido ou corrompido.' };
  }
  return parseBackupFile(parsed);
}
