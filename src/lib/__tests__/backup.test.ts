import { describe, expect, it } from 'vitest';
import type { AppData } from '../../types';
import { createBackupFile } from '../backup';
import { parseBackupText } from '../backup';
import { DEFAULT_SETTINGS } from '../settings';

const data: AppData = {
  version: 1,
  projects: [
    {
      id: 'p1',
      name: 'Estudos',
      color: '#8b5cf6',
      weeklyGoalMinutes: 300,
      createdAt: 1_700_000_000_000,
    },
  ],
  sessions: [
    {
      id: 's1',
      projectId: 'p1',
      startedAt: 1_700_000_000_000,
      endedAt: 1_700_001_500_000,
      durationMinutes: 25,
      note: 'Capítulo 3',
    },
  ],
  settings: { ...DEFAULT_SETTINGS },
  activeProjectId: 'p1',
};

describe('backup JSON', () => {
  it('exporta e importa um backup válido', () => {
    const backup = createBackupFile(data);
    const result = parseBackupText(JSON.stringify(backup));

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.projects).toHaveLength(1);
    expect(result.value.sessions[0].note).toBe('Capítulo 3');
    expect(result.value.activeProjectId).toBe('p1');
  });

  it('rejeita JSON inválido', () => {
    const result = parseBackupText('{ não é json');
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toMatch(/JSON inválido/i);
  });

  it('rejeita arquivos de outra origem', () => {
    const result = parseBackupText(JSON.stringify({ hello: 'world' }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toMatch(/não é um backup/i);
  });

  it('rejeita sessões com duração inválida', () => {
    const backup = createBackupFile(data);
    backup.data.sessions[0].durationMinutes = -5;
    const result = parseBackupText(JSON.stringify(backup));
    expect(result.ok).toBe(false);
  });

  it('rejeita projetos com cor inválida', () => {
    const backup = createBackupFile(data);
    backup.data.projects[0].color = 'red';
    const result = parseBackupText(JSON.stringify(backup));
    expect(result.ok).toBe(false);
  });
});
