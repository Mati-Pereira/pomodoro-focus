import { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Layers,
  Timer,
  Trash2,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { FocusSession, Project } from '../types';
import {
  addDays,
  calculateStreak,
  formatDuration,
  formatSessionMoment,
  formatWeekRange,
  getWeekSummary,
  startOfWeek,
} from '../lib/analytics';
import { ConfirmDialog } from './ConfirmDialog';

interface SummaryViewProps {
  sessions: FocusSession[];
  projects: Project[];
  onDeleteSession: (sessionId: string) => void;
  onGoToFocus: () => void;
}

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: string;
  hint: string;
  icon: LucideIcon;
}) {
  return (
    <div className="card p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <span className="eyebrow">{label}</span>
        <Icon className="size-4 text-muted" strokeWidth={1.9} />
      </div>
      <p className="mt-2.5 text-2xl font-semibold tracking-tight sm:text-3xl">
        {value}
      </p>
      <p className="mt-1 text-xs text-muted">{hint}</p>
    </div>
  );
}

export function SummaryView({
  sessions,
  projects,
  onDeleteSession,
  onGoToFocus,
}: SummaryViewProps) {
  const currentWeekStart = startOfWeek(new Date());
  const [weekStart, setWeekStart] = useState<Date>(currentWeekStart);
  const [deleting, setDeleting] = useState<FocusSession | null>(null);

  const summary = useMemo(
    () => getWeekSummary(sessions, projects, weekStart, new Date()),
    [sessions, projects, weekStart],
  );
  const streak = useMemo(
    () => calculateStreak(sessions, new Date()),
    [sessions],
  );
  const maxDayMinutes = Math.max(
    60,
    ...summary.days.map((day) => day.minutes),
  );
  const maxProjectMinutes = Math.max(
    1,
    ...summary.projectStats.map((stat) => stat.minutes),
  );
  const recentSessions = useMemo(
    () =>
      [...sessions]
        .sort((a, b) => b.endedAt - a.endedAt)
        .slice(0, 12),
    [sessions],
  );
  const projectById = new Map(
    projects.map((project) => [project.id, project]),
  );
  const isCurrentWeek = weekStart.getTime() === currentWeekStart.getTime();
  const deletingProject = deleting
    ? projectById.get(deleting.projectId)
    : undefined;

  return (
    <div className="mx-auto w-full max-w-5xl">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Resumo semanal</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
            Seu ritmo
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            Foco acumulado de segunda a domingo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isCurrentWeek ? (
            <button
              type="button"
              className="btn btn-ghost h-9 px-3 text-xs"
              onClick={() => setWeekStart(currentWeekStart)}
            >
              Semana atual
            </button>
          ) : null}
          <div className="flex items-center gap-1 rounded-full border border-line bg-panel p-1">
            <button
              type="button"
              className="icon-btn size-8"
              onClick={() => setWeekStart((current) => addDays(current, -7))}
              aria-label="Semana anterior"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="min-w-[9.5rem] px-1 text-center text-xs font-medium">
              {formatWeekRange(weekStart)}
            </span>
            <button
              type="button"
              className="icon-btn size-8"
              onClick={() => setWeekStart((current) => addDays(current, 7))}
              disabled={isCurrentWeek}
              aria-label="Próxima semana"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      </header>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <StatCard
          label="Tempo focado"
          value={formatDuration(summary.totalMinutes)}
          hint={
            summary.totalSessions === 1
              ? '1 sessão nesta semana'
              : `${summary.totalSessions} sessões nesta semana`
          }
          icon={Clock}
        />
        <StatCard
          label="Média diária"
          value={formatDuration(
            summary.totalMinutes /
              Math.max(
                1,
                summary.days.filter(
                  (day) => !day.isFuture && day.minutes > 0,
                ).length,
              ),
          )}
          hint="por dia com foco"
          icon={Layers}
        />
        <StatCard
          label="Sequência"
          value={`${streak} ${streak === 1 ? 'dia' : 'dias'}`}
          hint="dias consecutivos com foco"
          icon={Flame}
        />
      </div>

      <section className="card mt-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold">Minutos por dia</h2>
            <p className="mt-0.5 text-xs text-muted">
              Segunda a domingo · {formatWeekRange(weekStart)}
            </p>
          </div>
          <span className="rounded-full bg-panel-soft px-3 py-1.5 text-xs font-medium text-muted">
            {formatDuration(summary.totalMinutes)} no total
          </span>
        </div>

        <div className="mt-5 grid grid-cols-7 gap-1.5 sm:gap-3">
          {summary.days.map((day) => {
            const height =
              day.minutes === 0
                ? 3
                : Math.max(7, (day.minutes / maxDayMinutes) * 100);
            const barColor =
              day.minutes === 0 ? 'var(--line)' : 'var(--accent)';
            return (
              <div key={day.key} className="flex min-w-0 flex-col items-center">
                <span className="h-4 text-[10px] font-medium tabular-nums text-muted">
                  {day.minutes > 0 ? day.minutes : ''}
                </span>
                <div
                  className="flex h-36 w-full items-end justify-center rounded-xl bg-panel-soft px-1.5 pb-0 sm:h-40"
                  title={`${day.label}: ${formatDuration(day.minutes)}`}
                >
                  <div
                    className="w-full max-w-8 rounded-t-md transition-all duration-300"
                    style={{
                      height: `${height}%`,
                      background: barColor,
                      opacity:
                        day.minutes === 0
                          ? 1
                          : day.isToday
                            ? 1
                            : 0.42,
                    }}
                  />
                </div>
                <span
                  className={`mt-2 text-[10px] font-medium ${
                    day.isToday ? 'text-accent' : 'text-muted'
                  }`}
                >
                  {day.label}
                </span>
                <span
                  className={`text-[10px] tabular-nums ${
                    day.isToday ? 'text-accent' : 'text-muted/70'
                  }`}
                >
                  {day.dayNumber}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="card mt-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold">Distribuição por projeto</h2>
            <p className="mt-0.5 text-xs text-muted">
              Onde o seu foco foi investido.
            </p>
          </div>
        </div>

        {summary.projectStats.length === 0 ? (
          <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-line px-6 py-8 text-center">
            <Timer className="size-5 text-muted" />
            <p className="mt-2 text-sm font-medium">
              Nenhum foco nesta semana
            </p>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted">
              Comece uma sessão para ver a distribuição por projeto.
            </p>
            <button
              type="button"
              className="btn btn-secondary mt-4"
              onClick={onGoToFocus}
            >
              Iniciar um foco
            </button>
          </div>
        ) : (
          <div className="mt-4 divide-y divide-line">
            {summary.projectStats.map((stat) => {
              const width =
                stat.minutes === 0
                  ? 0
                  : Math.max(4, (stat.minutes / maxProjectMinutes) * 100);
              const goalReached =
                stat.goalProgress !== null && stat.goalProgress >= 1;
              return (
                <div key={stat.projectId} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="size-2.5 shrink-0 rounded-full"
                        style={{ background: stat.color }}
                      />
                      <span className="truncate text-sm font-medium">
                        {stat.name}
                      </span>
                    </div>
                    <span className="shrink-0 text-xs tabular-nums text-muted">
                      {formatDuration(stat.minutes)} · {stat.sessions}{' '}
                      {stat.sessions === 1 ? 'sessão' : 'sessões'}
                    </span>
                  </div>

                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-panel-soft">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${width}%`,
                        background: stat.color,
                      }}
                    />
                  </div>

                  {stat.goalMinutes !== null &&
                  stat.goalProgress !== null ? (
                    <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-muted">
                      <span>
                        Meta semanal {formatDuration(stat.goalMinutes)}
                      </span>
                      <span
                        className={
                          goalReached
                            ? 'inline-flex items-center gap-1 font-medium text-success'
                            : 'tabular-nums'
                        }
                      >
                        {goalReached ? (
                          <>
                            <Check className="size-3" /> meta atingida
                          </>
                        ) : (
                          `${Math.round(stat.goalProgress * 100)}%`
                        )}
                      </span>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="card mt-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold">Histórico recente</h2>
            <p className="mt-0.5 text-xs text-muted">
              Sessões de foco registradas.
            </p>
          </div>
          <span className="text-xs text-muted">
            {sessions.length} no total
          </span>
        </div>

        {recentSessions.length === 0 ? (
          <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-line px-6 py-8 text-center">
            <Clock className="size-5 text-muted" />
            <p className="mt-2 text-sm font-medium">Nenhuma sessão ainda</p>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted">
              Suas sessões concluídas aparecem aqui automaticamente.
            </p>
            <button
              type="button"
              className="btn btn-secondary mt-4"
              onClick={onGoToFocus}
            >
              Começar agora
            </button>
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {recentSessions.map((session) => {
              const project = projectById.get(session.projectId);
              return (
                <li
                  key={session.id}
                  className="flex items-start gap-3 py-3.5 first:pt-3 last:pb-1"
                >
                  <span
                    className="mt-1.5 size-2.5 shrink-0 rounded-full"
                    style={{
                      background: project?.color ?? 'var(--muted)',
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {project?.name ?? 'Projeto removido'}
                          <span className="ml-2 text-xs font-normal text-muted">
                            {formatDuration(session.durationMinutes)}
                          </span>
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted">
                          {formatSessionMoment(session.endedAt)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <span className="rounded-full bg-panel-soft px-2 py-1 text-[10px] font-medium text-muted">
                          {session.durationMinutes} min
                        </span>
                        <button
                          type="button"
                          className="icon-btn size-8 hover:text-danger"
                          onClick={() => setDeleting(session)}
                          aria-label="Excluir registro"
                          title="Excluir registro"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>
                    {session.note ? (
                      <p className="mt-1.5 text-xs leading-relaxed text-muted">
                        “{session.note}”
                      </p>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {sessions.length > recentSessions.length ? (
          <p className="mt-4 text-[11px] text-muted">
            Mostrando os {recentSessions.length} registros mais recentes.
          </p>
        ) : null}
      </section>

      {deleting ? (
        <ConfirmDialog
          title="Excluir registro?"
          description={`Esta sessão de ${formatDuration(
            deleting.durationMinutes,
          )} em ${
            deletingProject?.name ?? 'projeto removido'
          } será apagada do histórico. Essa ação não pode ser desfeita.`}
          onCancel={() => setDeleting(null)}
          onConfirm={() => {
            onDeleteSession(deleting.id);
            setDeleting(null);
          }}
        />
      ) : null}
    </div>
  );
}
