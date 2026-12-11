import { describe, expect, it } from 'vitest';
import type { FocusSession, Project } from '../../types';
import {
  calculateStreak,
  formatDuration,
  formatWeekRange,
  getTodayStats,
  getWeekSummary,
  startOfWeek,
} from '../analytics';

const NOW = new Date(2026, 11, 10, 18, 0, 0); // quinta-feira, 10 dez 2026

function makeProject(
  id: string,
  name: string,
  color: string,
  weeklyGoalMinutes?: number,
): Project {
  return {
    id,
    name,
    color,
    weeklyGoalMinutes,
    createdAt: NOW.getTime(),
  };
}

function makeSession(
  id: string,
  projectId: string,
  endedAt: number,
  durationMinutes: number,
): FocusSession {
  return {
    id,
    projectId,
    startedAt: endedAt - durationMinutes * 60_000,
    endedAt,
    durationMinutes,
  };
}

const studies = makeProject('p-estudos', 'Estudos', '#8b5cf6', 300);
const work = makeProject('p-trabalho', 'Trabalho', '#0ea5e9');

const sessions: FocusSession[] = [
  makeSession('s1', 'p-estudos', new Date(2026, 11, 7, 9, 0).getTime(), 25),
  makeSession('s2', 'p-estudos', new Date(2026, 11, 7, 10, 0).getTime(), 50),
  makeSession('s3', 'p-trabalho', new Date(2026, 11, 9, 14, 0).getTime(), 25),
  makeSession('s4', 'p-estudos', new Date(2026, 11, 13, 11, 0).getTime(), 30),
  // Fora da semana atual:
  makeSession('s5', 'p-estudos', new Date(2026, 11, 6, 8, 0).getTime(), 60),
  makeSession('s6', 'p-trabalho', new Date(2026, 11, 14, 8, 0).getTime(), 40),
];

describe('startOfWeek', () => {
  it('retorna a segunda-feira da semana para qualquer dia', () => {
    const thursday = new Date(2026, 11, 10, 15, 30);
    const sunday = new Date(2026, 11, 13, 23, 59);
    const monday = new Date(2026, 11, 7, 0, 0);

    expect(startOfWeek(thursday).getTime()).toBe(monday.getTime());
    expect(startOfWeek(sunday).getTime()).toBe(monday.getTime());
    expect(startOfWeek(monday).getTime()).toBe(monday.getTime());
  });

  it('atravessa a virada do ano corretamente', () => {
    const start = startOfWeek(new Date(2027, 0, 2, 12, 0)); // sábado
    expect(start.getFullYear()).toBe(2026);
    expect(start.getMonth()).toBe(11);
    expect(start.getDate()).toBe(28);
  });
});

describe('getWeekSummary', () => {
  const summary = getWeekSummary(sessions, [studies, work], NOW, NOW);

  it('agrega apenas a semana de segunda a domingo', () => {
    expect(summary.days).toHaveLength(7);
    expect(summary.totalMinutes).toBe(130);
    expect(summary.totalSessions).toBe(4);
    expect(summary.days.map((day) => day.minutes)).toEqual([
      75, 0, 25, 0, 0, 0, 30,
    ]);
  });

  it('marca hoje e dias futuros', () => {
    const thursday = summary.days[3];
    const friday = summary.days[4];
    expect(thursday.isToday).toBe(true);
    expect(thursday.isFuture).toBe(false);
    expect(friday.isFuture).toBe(true);
  });

  it('distribui por projeto e calcula a meta semanal', () => {
    expect(summary.projectStats).toHaveLength(2);
    const [first, second] = summary.projectStats;

    expect(first.projectId).toBe('p-estudos');
    expect(first.minutes).toBe(105);
    expect(first.sessions).toBe(3);
    expect(first.goalMinutes).toBe(300);
    expect(first.goalProgress).toBeCloseTo(0.35);

    expect(second.projectId).toBe('p-trabalho');
    expect(second.minutes).toBe(25);
    expect(second.goalMinutes).toBeNull();
    expect(second.goalProgress).toBeNull();
  });

  it('inclui projetos com meta mesmo sem foco na semana', () => {
    const emptyGoal = makeProject('p-leitura', 'Leitura', '#10b981', 120);
    const result = getWeekSummary([], [emptyGoal], NOW, NOW);
    expect(result.totalMinutes).toBe(0);
    expect(result.projectStats).toHaveLength(1);
    expect(result.projectStats[0].minutes).toBe(0);
    expect(result.projectStats[0].goalProgress).toBe(0);
  });
});

describe('calculateStreak', () => {
  it('conta dias consecutivos até hoje', () => {
    const streakSessions = [
      makeSession('a', 'p', new Date(2026, 11, 10, 9, 0).getTime(), 25),
      makeSession('b', 'p', new Date(2026, 11, 9, 9, 0).getTime(), 25),
      makeSession('c', 'p', new Date(2026, 11, 8, 9, 0).getTime(), 25),
      makeSession('d', 'p', new Date(2026, 11, 7, 9, 0).getTime(), 25),
      makeSession('e', 'p', new Date(2026, 11, 5, 9, 0).getTime(), 25),
    ];
    expect(calculateStreak(streakSessions, NOW)).toBe(4);
  });

  it('aceita sequência que termina ontem', () => {
    const streakSessions = [
      makeSession('a', 'p', new Date(2026, 11, 9, 9, 0).getTime(), 25),
      makeSession('b', 'p', new Date(2026, 11, 8, 9, 0).getTime(), 25),
    ];
    expect(calculateStreak(streakSessions, NOW)).toBe(2);
  });

  it('zera quando o último foco foi antes de ontem', () => {
    const streakSessions = [
      makeSession('a', 'p', new Date(2026, 11, 8, 9, 0).getTime(), 25),
    ];
    expect(calculateStreak(streakSessions, NOW)).toBe(0);
  });

  it('ignora sessões futuras e lida com histórico vazio', () => {
    expect(calculateStreak([], NOW)).toBe(0);
    const future = [
      makeSession('a', 'p', new Date(2026, 11, 11, 9, 0).getTime(), 25),
    ];
    expect(calculateStreak(future, NOW)).toBe(0);
  });
});

describe('getTodayStats', () => {
  it('soma apenas as sessões encerradas hoje', () => {
    expect(getTodayStats(sessions, NOW)).toEqual({
      minutes: 0,
      sessions: 0,
    });

    const withToday = [
      ...sessions,
      makeSession('hoje', 'p-estudos', new Date(2026, 11, 10, 12, 0).getTime(), 45),
    ];
    expect(getTodayStats(withToday, NOW)).toEqual({
      minutes: 45,
      sessions: 1,
    });
  });
});

describe('formatação', () => {
  it('formata durações de forma compacta', () => {
    expect(formatDuration(0)).toBe('0min');
    expect(formatDuration(59)).toBe('59min');
    expect(formatDuration(60)).toBe('1h');
    expect(formatDuration(125)).toBe('2h 5min');
    expect(formatDuration(59.6)).toBe('1h');
  });

  it('formata o intervalo da semana', () => {
    const start = startOfWeek(NOW);
    expect(formatWeekRange(start)).toBe('7 – 13 dez 2026');
  });

  it('inclui os dois anos quando a semana cruza o ano', () => {
    const start = startOfWeek(new Date(2027, 0, 2, 12, 0));
    expect(formatWeekRange(start)).toBe('28 dez 2026 – 3 jan 2027');
  });
});
