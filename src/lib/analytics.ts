import type { FocusSession, Project } from '../types';

export const WEEKDAY_LABELS = [
  'Seg',
  'Ter',
  'Qua',
  'Qui',
  'Sex',
  'Sáb',
  'Dom',
] as const;

const WEEKDAY_SHORT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MONTH_SHORT = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
];

export interface WeekDay {
  key: string;
  date: Date;
  label: string;
  dayNumber: number;
  minutes: number;
  sessions: number;
  isToday: boolean;
  isFuture: boolean;
}

export interface ProjectWeekStat {
  projectId: string;
  name: string;
  color: string;
  minutes: number;
  sessions: number;
  goalMinutes: number | null;
  goalProgress: number | null;
}

export interface WeekSummary {
  weekStart: Date;
  days: WeekDay[];
  totalMinutes: number;
  totalSessions: number;
  projectStats: ProjectWeekStat[];
  weekSessions: FocusSession[];
}

export interface TodayStats {
  minutes: number;
  sessions: number;
}

export function startOfDay(date: Date): Date {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

export function addDays(date: Date, amount: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

/** Semana de segunda a domingo, independentemente do locale do sistema. */
export function startOfWeek(date: Date): Date {
  const start = startOfDay(date);
  const weekday = start.getDay(); // 0 = domingo
  const diff = weekday === 0 ? -6 : 1 - weekday;
  start.setDate(start.getDate() + diff);
  return start;
}

export function toDateKey(dateOrTimestamp: Date | number): string {
  const date =
    typeof dateOrTimestamp === 'number'
      ? new Date(dateOrTimestamp)
      : dateOrTimestamp;
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDuration(minutes: number): string {
  const total = Math.max(0, Math.round(Number.isFinite(minutes) ? minutes : 0));
  if (total < 60) return `${total}min`;
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}min`;
}

function timeLabel(timestamp: number): string {
  const date = new Date(timestamp);
  return `${`${date.getHours()}`.padStart(2, '0')}:${`${date.getMinutes()}`.padStart(2, '0')}`;
}

export function formatWeekRange(weekStart: Date): string {
  const end = addDays(weekStart, 6);
  const sameYear = weekStart.getFullYear() === end.getFullYear();
  const sameMonth = weekStart.getMonth() === end.getMonth() && sameYear;
  const startDay = `${weekStart.getDate()}`;
  const endDay = `${end.getDate()} ${MONTH_SHORT[end.getMonth()]}`;

  if (sameMonth) {
    return `${startDay} – ${endDay} ${end.getFullYear()}`;
  }
  if (sameYear) {
    return `${startDay} ${MONTH_SHORT[weekStart.getMonth()]} – ${endDay} ${end.getFullYear()}`;
  }
  return `${startDay} ${MONTH_SHORT[weekStart.getMonth()]} ${weekStart.getFullYear()} – ${endDay} ${end.getFullYear()}`;
}

export function formatSessionMoment(
  timestamp: number,
  now: Date = new Date(),
): string {
  const date = new Date(timestamp);
  const todayStart = startOfDay(now);
  const yesterdayStart = addDays(todayStart, -1);
  const dayStart = startOfDay(date);
  const time = timeLabel(timestamp);

  if (dayStart.getTime() === todayStart.getTime()) return `Hoje · ${time}`;
  if (dayStart.getTime() === yesterdayStart.getTime()) {
    return `Ontem · ${time}`;
  }
  return `${WEEKDAY_SHORT[date.getDay()]}, ${date.getDate()} ${MONTH_SHORT[date.getMonth()]} · ${time}`;
}

function buildProjectStats(
  weekSessions: FocusSession[],
  projects: Project[],
): ProjectWeekStat[] {
  const projectById = new Map(projects.map((project) => [project.id, project]));
  const totals = new Map<string, { minutes: number; sessions: number }>();

  for (const session of weekSessions) {
    const current = totals.get(session.projectId) ?? {
      minutes: 0,
      sessions: 0,
    };
    current.minutes += session.durationMinutes;
    current.sessions += 1;
    totals.set(session.projectId, current);
  }

  const ids = new Set<string>([
    ...projects.map((project) => project.id),
    ...totals.keys(),
  ]);

  const stats: ProjectWeekStat[] = [];
  for (const projectId of ids) {
    const project = projectById.get(projectId);
    const total = totals.get(projectId) ?? { minutes: 0, sessions: 0 };
    const goalMinutes =
      project?.weeklyGoalMinutes && project.weeklyGoalMinutes > 0
        ? project.weeklyGoalMinutes
        : null;

    if (!project && total.minutes <= 0) continue;
    if (project && total.minutes <= 0 && goalMinutes === null) continue;

    stats.push({
      projectId,
      name: project?.name ?? 'Projeto removido',
      color: project?.color ?? '#64748b',
      minutes: total.minutes,
      sessions: total.sessions,
      goalMinutes,
      goalProgress:
        goalMinutes === null
          ? null
          : Math.min(1, total.minutes / goalMinutes),
    });
  }

  return stats.sort((a, b) => {
    if (b.minutes !== a.minutes) return b.minutes - a.minutes;
    return a.name.localeCompare(b.name, 'pt-BR');
  });
}

export function getWeekSummary(
  sessions: FocusSession[],
  projects: Project[],
  anchor: Date = new Date(),
  now: Date = new Date(),
): WeekSummary {
  const weekStart = startOfWeek(anchor);
  const endExclusive = addDays(weekStart, 7);
  const todayKey = toDateKey(now);

  const weekSessions = sessions.filter(
    (session) =>
      session.durationMinutes > 0 &&
      session.endedAt >= weekStart.getTime() &&
      session.endedAt < endExclusive.getTime(),
  );

  const dayMap = new Map(
    Array.from({ length: 7 }, (_, index) => {
      const date = addDays(weekStart, index);
      const key = toDateKey(date);
      return [
        key,
        {
          key,
          date,
          label: WEEKDAY_LABELS[index],
          dayNumber: date.getDate(),
          minutes: 0,
          sessions: 0,
          isToday: key === todayKey,
          isFuture: date.getTime() > startOfDay(now).getTime(),
        } satisfies WeekDay,
      ];
    }),
  );

  for (const session of weekSessions) {
    const key = toDateKey(session.endedAt);
    const day = dayMap.get(key);
    if (!day) continue;
    day.minutes += session.durationMinutes;
    day.sessions += 1;
  }

  const days = Array.from(dayMap.values());
  const totalMinutes = days.reduce((sum, day) => sum + day.minutes, 0);

  return {
    weekStart,
    days,
    totalMinutes,
    totalSessions: weekSessions.length,
    projectStats: buildProjectStats(weekSessions, projects),
    weekSessions,
  };
}

export function getTodayStats(
  sessions: FocusSession[],
  now: Date = new Date(),
): TodayStats {
  const start = startOfDay(now);
  const end = addDays(start, 1);
  return sessions.reduce<TodayStats>(
    (totals, session) => {
      if (
        session.durationMinutes > 0 &&
        session.endedAt >= start.getTime() &&
        session.endedAt < end.getTime()
      ) {
        totals.minutes += session.durationMinutes;
        totals.sessions += 1;
      }
      return totals;
    },
    { minutes: 0, sessions: 0 },
  );
}

/**
 * Dias consecutivos com foco, contando a partir de hoje (ou ontem, caso hoje
 * ainda não tenha sessão). Uma sequência quebrada zera.
 */
export function calculateStreak(
  sessions: FocusSession[],
  now: Date = new Date(),
): number {
  const activeDays = new Set(
    sessions
      .filter((session) => session.durationMinutes > 0)
      .map((session) => toDateKey(session.endedAt)),
  );
  if (activeDays.size === 0) return 0;

  let cursor = startOfDay(now);
  if (!activeDays.has(toDateKey(cursor))) {
    cursor = addDays(cursor, -1);
    if (!activeDays.has(toDateKey(cursor))) return 0;
  }

  let streak = 0;
  while (activeDays.has(toDateKey(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}
