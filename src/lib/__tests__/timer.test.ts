import { describe, expect, it } from 'vitest';
import type { Settings } from '../../types';
import { DEFAULT_SETTINGS } from '../settings';
import {
  canFinishEarly,
  cycleNumber,
  durationMsForMode,
  focusedMinutesFromMs,
  formatTime,
  modeLabel,
  nextCompletedInSet,
  nextModeAfter,
  progressRatio,
  timerDocumentTitle,
} from '../timer';

const settings: Settings = {
  ...DEFAULT_SETTINGS,
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  cyclesBeforeLongBreak: 4,
};

describe('formatTime', () => {
  it('formata minutos e segundos com dois dígitos', () => {
    expect(formatTime(25 * 60_000)).toBe('25:00');
    expect(formatTime(65_000)).toBe('01:05');
    expect(formatTime(0)).toBe('00:00');
    expect(formatTime(-10_000)).toBe('00:00');
  });

  it('usa horas quando a duração passa de 60 minutos', () => {
    expect(formatTime(60 * 60_000)).toBe('1:00:00');
    expect(formatTime(90 * 60_000 + 5_000)).toBe('1:30:05');
  });

  it('arredonda para cima para não exibir 00:00 antes do fim', () => {
    expect(formatTime(999)).toBe('00:01');
    expect(formatTime(59_001)).toBe('01:00');
  });
});

describe('progressRatio', () => {
  it('representa a fração decorrida', () => {
    expect(progressRatio(0, 60_000)).toBe(0);
    expect(progressRatio(30_000, 60_000)).toBe(0.5);
    expect(progressRatio(60_000, 60_000)).toBe(1);
  });

  it('protege contra valores inválidos', () => {
    expect(progressRatio(10, 0)).toBe(0);
    expect(progressRatio(-10, 60_000)).toBe(0);
    expect(progressRatio(90_000, 60_000)).toBe(1);
  });
});

describe('transições de ciclo', () => {
  it('alterna foco e pausas respeitando o conjunto de ciclos', () => {
    expect(nextModeAfter('focus', 0, 4)).toBe('shortBreak');
    expect(nextModeAfter('focus', 2, 4)).toBe('shortBreak');
    expect(nextModeAfter('focus', 3, 4)).toBe('longBreak');
    expect(nextModeAfter('shortBreak', 2, 4)).toBe('focus');
    expect(nextModeAfter('longBreak', 4, 4)).toBe('focus');
  });

  it('conta focos concluídos e zera apenas ao sair da pausa longa', () => {
    expect(nextCompletedInSet('focus', 0)).toBe(1);
    expect(nextCompletedInSet('focus', 3)).toBe(4);
    expect(nextCompletedInSet('shortBreak', 3)).toBe(3);
    expect(nextCompletedInSet('longBreak', 4)).toBe(0);
  });

  it('normaliza ciclos mínimos', () => {
    expect(nextModeAfter('focus', 0, 1)).toBe('longBreak');
    expect(nextModeAfter('focus', 0, 0)).toBe('longBreak');
  });
});

describe('duração por modo', () => {
  it('converte minutos das configurações em milissegundos', () => {
    expect(durationMsForMode('focus', settings)).toBe(25 * 60_000);
    expect(durationMsForMode('shortBreak', settings)).toBe(5 * 60_000);
    expect(durationMsForMode('longBreak', settings)).toBe(15 * 60_000);
  });
});

describe('conclusão antecipada', () => {
  it('só permite no foco com pelo menos um minuto', () => {
    expect(canFinishEarly('focus', 59_999)).toBe(false);
    expect(canFinishEarly('focus', 60_000)).toBe(true);
    expect(canFinishEarly('shortBreak', 120_000)).toBe(false);
  });

  it('converte o tempo focado para minutos inteiros', () => {
    expect(focusedMinutesFromMs(59_000)).toBe(1);
    expect(focusedMinutesFromMs(60_000)).toBe(1);
    expect(focusedMinutesFromMs(90_000)).toBe(2);
    expect(focusedMinutesFromMs(25 * 60_000)).toBe(25);
  });
});

describe('título e rótulos', () => {
  it('mostra o tempo restante no título enquanto roda', () => {
    expect(timerDocumentTitle(65_000, 'focus', true)).toBe(
      '01:05 · Foco',
    );
    expect(timerDocumentTitle(65_000, 'shortBreak', true)).toBe(
      '01:05 · Pausa curta',
    );
    expect(timerDocumentTitle(65_000, 'focus', false)).toBe(
      'Pomodoro Focus',
    );
  });

  it('rotula os modos e o ciclo atual', () => {
    expect(modeLabel('focus')).toBe('Foco');
    expect(modeLabel('shortBreak')).toBe('Pausa curta');
    expect(modeLabel('longBreak')).toBe('Pausa longa');
    expect(cycleNumber('focus', 0, 4)).toBe(1);
    expect(cycleNumber('focus', 3, 4)).toBe(4);
    expect(cycleNumber('shortBreak', 2, 4)).toBe(2);
  });
});
