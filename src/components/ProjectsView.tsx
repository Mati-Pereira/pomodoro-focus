import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Check, FolderKanban, Pencil, Plus, Trash2 } from 'lucide-react';
import type { FocusSession, Project, ProjectDraft } from '../types';
import { getWeekSummary, formatDuration } from '../lib/analytics';
import { withAlpha } from '../lib/color';
import { PROJECT_COLORS } from '../lib/defaults';
import { ConfirmDialog } from './ConfirmDialog';
import { Modal } from './Modal';

interface ProjectsViewProps {
  projects: Project[];
  sessions: FocusSession[];
  activeProjectId: string | null;
  onCreate: (draft: ProjectDraft) => void;
  onUpdate: (projectId: string, draft: ProjectDraft) => void;
  onDelete: (projectId: string) => void;
}

function goalHoursLabel(minutes?: number): string {
  if (!minutes || minutes <= 0) return '';
  const hours = minutes / 60;
  return Number.isInteger(hours) ? `${hours}` : hours.toFixed(1);
}

function ProjectForm({
  project,
  onCancel,
  onSubmit,
}: {
  project: Project | null;
  onCancel: () => void;
  onSubmit: (draft: ProjectDraft) => void;
}) {
  const [name, setName] = useState(project?.name ?? '');
  const [color, setColor] = useState(project?.color ?? PROJECT_COLORS[0]);
  const [goalHours, setGoalHours] = useState(
    goalHoursLabel(project?.weeklyGoalMinutes),
  );
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Dê um nome para o projeto.');
      return;
    }

    const parsedHours =
      goalHours.trim() === ''
        ? 0
        : Number(goalHours.replace(',', '.').trim());
    if (!Number.isFinite(parsedHours) || parsedHours < 0) {
      setError('Informe uma meta semanal válida em horas.');
      return;
    }
    if (parsedHours > 168) {
      setError('A meta semanal não pode passar de 168 horas.');
      return;
    }

    onSubmit({
      name: trimmedName,
      color,
      weeklyGoalMinutes:
        parsedHours > 0 ? Math.round(parsedHours * 60) : undefined,
    });
  };

  return (
    <Modal
      title={project ? 'Editar projeto' : 'Novo projeto'}
      description="Use matérias, clientes ou frentes de trabalho."
      onClose={onCancel}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="project-name" className="text-xs font-medium text-muted">
            Nome
          </label>
          <input
            id="project-name"
            type="text"
            className="input mt-1.5"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setError(null);
            }}
            placeholder="Ex.: Cálculo, Trabalho, Leitura"
            maxLength={40}
            autoFocus
          />
        </div>

        <div>
          <span className="text-xs font-medium text-muted">Cor</span>
          <div className="mt-2 grid grid-cols-10 gap-1.5">
            {PROJECT_COLORS.map((swatch) => {
              const selected = swatch === color;
              return (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => setColor(swatch)}
                  className="grid aspect-square place-items-center rounded-full transition-transform hover:scale-110"
                  style={{ background: swatch }}
                  aria-label={`Cor ${swatch}`}
                  aria-pressed={selected}
                >
                  {selected ? (
                    <Check className="size-3.5 text-white drop-shadow" />
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="project-goal" className="text-xs font-medium text-muted">
            Meta semanal{' '}
            <span className="font-normal text-muted">(opcional)</span>
          </label>
          <div className="relative mt-1.5">
            <input
              id="project-goal"
              type="number"
              inputMode="decimal"
              className="input pr-20"
              value={goalHours}
              onChange={(event) => {
                setGoalHours(event.target.value);
                setError(null);
              }}
              placeholder="Ex.: 6"
              min={0}
              max={168}
              step={0.5}
            />
            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted">
              horas / semana
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 rounded-2xl bg-panel-soft px-3 py-2.5">
          <span
            className="size-2.5 rounded-full"
            style={{ background: color }}
          />
          <span className="truncate text-xs text-muted">
            {name.trim() || 'Prévia do projeto'}
          </span>
        </div>

        {error ? (
          <p role="alert" className="text-xs font-medium text-danger">
            {error}
          </p>
        ) : null}

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary">
            {project ? 'Salvar projeto' : 'Criar projeto'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function ProjectsView({
  projects,
  sessions,
  activeProjectId,
  onCreate,
  onUpdate,
  onDelete,
}: ProjectsViewProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState<Project | null>(null);

  const weekSummary = useMemo(
    () => getWeekSummary(sessions, projects, new Date()),
    [sessions, projects],
  );
  const statsByProject = new Map(
    weekSummary.projectStats.map((stat) => [stat.projectId, stat]),
  );
  const maxMinutes = Math.max(
    1,
    ...projects.map(
      (project) => statsByProject.get(project.id)?.minutes ?? 0,
    ),
  );

  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
  };

  return (
    <div className="mx-auto w-full max-w-5xl">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Organização</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
            Projetos
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            Matérias e frentes que recebem o seu foco.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Plus className="size-4" />
          Novo projeto
        </button>
      </header>

      {projects.length === 0 ? (
        <div className="card mt-6 flex flex-col items-center px-6 py-12 text-center">
          <FolderKanban className="size-6 text-muted" />
          <p className="mt-3 text-sm font-medium">Nenhum projeto ainda</p>
          <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted">
            Crie o primeiro projeto para registrar suas sessões de foco.
          </p>
          <button
            type="button"
            className="btn btn-primary mt-5"
            onClick={() => setFormOpen(true)}
          >
            <Plus className="size-4" />
            Criar projeto
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {projects.map((project) => {
            const stat = statsByProject.get(project.id);
            const minutes = stat?.minutes ?? 0;
            const sessionsCount = stat?.sessions ?? 0;
            const active = project.id === activeProjectId;
            const goal = project.weeklyGoalMinutes ?? 0;
            const goalProgress =
              goal > 0 ? Math.min(1, minutes / goal) : null;
            const width =
              goal > 0
                ? Math.max(minutes > 0 ? 4 : 0, (goalProgress ?? 0) * 100)
                : minutes > 0
                  ? Math.max(4, (minutes / maxMinutes) * 100)
                  : 0;

            return (
              <article key={project.id} className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className="grid size-10 shrink-0 place-items-center rounded-2xl"
                      style={{
                        background: withAlpha(project.color, 0.14),
                        color: project.color,
                      }}
                    >
                      <span
                        className="size-3 rounded-full"
                        style={{ background: project.color }}
                      />
                    </div>
                    <div className="min-w-0">
                      <h2 className="truncate text-[15px] font-semibold">
                        {project.name}
                      </h2>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {sessionsCount}{' '}
                        {sessionsCount === 1 ? 'sessão' : 'sessões'} nesta
                        semana
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5">
                    {active ? (
                      <span className="mr-1 rounded-full bg-accent-soft px-2 py-1 text-[10px] font-medium text-accent">
                        Ativo
                      </span>
                    ) : null}
                    <button
                      type="button"
                      className="icon-btn size-8"
                      onClick={() => {
                        setEditing(project);
                        setFormOpen(true);
                      }}
                      aria-label={`Editar ${project.name}`}
                    >
                      <Pencil className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      className="icon-btn size-8 hover:text-danger"
                      onClick={() => setDeleting(project)}
                      aria-label={`Excluir ${project.name}`}
                      disabled={projects.length <= 1}
                      title={
                        projects.length <= 1
                          ? 'Mantenha ao menos um projeto'
                          : 'Excluir projeto'
                      }
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-5 flex items-baseline justify-between gap-2">
                  <span className="text-xs text-muted">Nesta semana</span>
                  <span className="text-lg font-semibold tracking-tight">
                    {formatDuration(minutes)}
                  </span>
                </div>

                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-panel-soft">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${width}%`,
                      background: project.color,
                    }}
                  />
                </div>

                <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-muted">
                  {goal > 0 ? (
                    <>
                      <span>Meta semanal {formatDuration(goal)}</span>
                      <span
                        className={
                          goalProgress !== null && goalProgress >= 1
                            ? 'inline-flex items-center gap-1 font-medium text-success'
                            : 'tabular-nums'
                        }
                      >
                        {goalProgress !== null && goalProgress >= 1 ? (
                          <>
                            <Check className="size-3" /> atingida
                          </>
                        ) : (
                          `${Math.round((goalProgress ?? 0) * 100)}%`
                        )}
                      </span>
                    </>
                  ) : (
                    <span>Sem meta semanal</span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <p className="mt-5 text-[11px] leading-relaxed text-muted">
        Excluir um projeto mantém as sessões antigas no histórico, marcadas
        como “Projeto removido”. Pelo menos um projeto deve permanecer.
      </p>

      {formOpen ? (
        <ProjectForm
          key={editing?.id ?? 'new'}
          project={editing}
          onCancel={closeForm}
          onSubmit={(draft) => {
            if (editing) {
              onUpdate(editing.id, draft);
            } else {
              onCreate(draft);
            }
            closeForm();
          }}
        />
      ) : null}

      {deleting ? (
        <ConfirmDialog
          title="Excluir projeto?"
          description={`O projeto "${deleting.name}" será removido. As sessões já registradas continuam no histórico como “Projeto removido”.`}
          onCancel={() => setDeleting(null)}
          onConfirm={() => {
            onDelete(deleting.id);
            setDeleting(null);
          }}
        />
      ) : null}
    </div>
  );
}
