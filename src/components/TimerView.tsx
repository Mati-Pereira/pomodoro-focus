import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Settings2,
  SkipForward,
  X,
} from 'lucide-react';
import type {
  FocusSession,
  Project,
  Settings,
  TimerMode,
} from '../types';
import { formatDuration } from '../lib/analytics';
import { withAlpha } from '../lib/color';
import { FOCUS_PRESETS } from '../lib/defaults';
import {
  formatTime,
  modeHint,
  modeLabel,
} from '../lib/timer';
import { ProgressRing } from './ProgressRing';

interface TimerViewProps {
  mode: TimerMode;
  isRunning: boolean;
  remainingMs: number;
  totalMs: number;
  elapsedMs: number;
  progress: number;
  completedInSet: number;
  currentCycle: number;
  canFinishEarly: boolean;
  settings: Settings;
  projects: Project[];
  activeProject: Project | null;
  todayMinutes: number;
  todaySessions: number;
  pendingSession: FocusSession | null;
  onToggle: () => void;
  onReset: () => void;
  onSkip: () => void;
  onFinishEarly: () => void;
  onSelectProject: (projectId: string) => void;
  onGoToProjects: () => void;
  onGoToSettings: () => void;
  onApplyPreset: (
    focusMinutes: number,
    shortBreakMinutes: number,
    longBreakMinutes: number,
  ) => void;
  onSaveNote: (note: string) => void;
  onDismissNote: () => void;
}

function cycleAccent(mode: TimerMode, project: Project | null): string {
  if (mode === 'focus') return project?.color ?? '#e8684a';
  return mode === 'shortBreak' ? '#0ea5e9' : '#10b981';
}

function SessionNotePrompt({
  session,
  project,
  onSave,
  onDismiss,
}: {
  session: FocusSession;
  project: Project | null;
  onSave: (note: string) => void;
  onDismiss: () => void;
}) {
  const [note, setNote] = useState('');

  return (
    <section
      className="card animate-fade-up mt-4 p-4 sm:p-5"
      aria-live="polite"
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-success/10 text-success">
          <CheckCircle2 className="size-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold">
                Sessão registrada · {formatDuration(session.durationMinutes)}
              </p>
              <p className="mt-0.5 text-xs text-muted">
                {project?.name ?? 'Projeto removido'} · agora
              </p>
            </div>
            <button
              type="button"
              className="icon-btn -mr-2 -mt-2 size-8"
              onClick={onDismiss}
              aria-label="Dispensar nota"
            >
              <X className="size-3.5" />
            </button>
          </div>

          <form
            className="mt-3 flex flex-col gap-2 sm:flex-row"
            onSubmit={(event) => {
              event.preventDefault();
              const trimmed = note.trim();
              if (trimmed) onSave(trimmed);
            }}
          >
            <input
              type="text"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className="input"
              placeholder="O que você avançou?"
              maxLength={160}
              aria-label="Nota da sessão"
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="btn btn-secondary flex-1 sm:flex-none"
                disabled={note.trim().length === 0}
              >
                Salvar nota
              </button>
              <button
                type="button"
                className="btn btn-ghost px-3"
                onClick={onDismiss}
              >
                Pular
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}

export function TimerView({
  mode,
  isRunning,
  remainingMs,
  totalMs,
  elapsedMs,
  progress,
  completedInSet,
  currentCycle,
  canFinishEarly,
  settings,
  projects,
  activeProject,
  todayMinutes,
  todaySessions,
  pendingSession,
  onToggle,
  onReset,
  onSkip,
  onFinishEarly,
  onSelectProject,
  onGoToProjects,
  onGoToSettings,
  onApplyPreset,
  onSaveNote,
  onDismissNote,
}: TimerViewProps) {
  const accent = cycleAccent(mode, activeProject);
  const pendingProject = pendingSession
    ? (projects.find((project) => project.id === pendingSession.projectId) ??
      null)
    : null;
  const hasProgress = elapsedMs > 0 || remainingMs < totalMs;
  const primaryLabel = isRunning ? 'Pausar' : hasProgress ? 'Retomar' : 'Iniciar';
  const timeLabel = formatTime(remainingMs);
  const longTimeLabel = timeLabel.length > 5;
  const presetIsActive = (focus: number, short: number) =>
    settings.focusMinutes === focus &&
    settings.shortBreakMinutes === short;

  return (
    <div className="mx-auto w-full max-w-2xl">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Sessão atual</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
            {modeLabel(mode)}
          </h1>
          <p className="mt-1.5 text-sm text-muted">{modeHint(mode)}</p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-line bg-panel px-3.5 py-2 text-xs text-muted">
          <Clock className="size-3.5" />
          <span>
            Hoje{' '}
            <strong className="font-semibold text-ink">
              {formatDuration(todayMinutes)}
            </strong>
          </span>
          <span className="text-line">·</span>
          <span>
            {todaySessions} {todaySessions === 1 ? 'sessão' : 'sessões'}
          </span>
        </div>
      </header>

      <section className="card mt-5 p-5 sm:p-7">
        <div className="flex items-center justify-between gap-3">
          <p className="eyebrow">Projeto</p>
          <button
            type="button"
            onClick={onGoToProjects}
            className="text-xs font-medium text-muted transition-colors hover:text-accent"
          >
            Gerenciar
          </button>
        </div>

        <div className="no-scrollbar -mx-1 mt-2.5 flex gap-2 overflow-x-auto px-1 pb-1">
          {projects.map((project) => {
            const active = project.id === activeProject?.id;
            return (
              <button
                key={project.id}
                type="button"
                onClick={() => onSelectProject(project.id)}
                className={`flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors ${
                  active
                    ? 'text-ink'
                    : 'border-line bg-transparent text-muted hover:bg-panel-soft hover:text-ink'
                }`}
                style={
                  active
                    ? {
                        borderColor: withAlpha(project.color, 0.55),
                        background: withAlpha(project.color, 0.12),
                      }
                    : undefined
                }
                aria-pressed={active}
              >
                <span
                  className="size-2 rounded-full"
                  style={{ background: project.color }}
                />
                <span className="max-w-[9.5rem] truncate">{project.name}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={onGoToProjects}
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-dashed border-line px-3 py-2 text-xs font-medium text-muted transition-colors hover:bg-panel-soft hover:text-ink"
          >
            <Plus className="size-3.5" />
            Novo
          </button>
        </div>

        <div className="mt-6 flex flex-col items-center sm:mt-7">
          <ProgressRing progress={progress} accent={accent}>
            <span
              className="text-[11px] font-semibold uppercase tracking-[0.2em]"
              style={{ color: accent }}
            >
              {modeLabel(mode)}
            </span>
            <span
              className={`timer-digits mt-1.5 font-light leading-none ${
                longTimeLabel
                  ? 'text-[50px] sm:text-[58px]'
                  : 'text-[62px] sm:text-[70px]'
              }`}
            >
              {timeLabel}
            </span>
            <div className="mt-3 flex max-w-full items-center gap-1.5 text-xs text-muted">
              <span
                className="size-1.5 shrink-0 rounded-full"
                style={{ background: accent }}
              />
              <span className="max-w-[12rem] truncate">
                {mode === 'focus'
                  ? (activeProject?.name ?? 'Sem projeto')
                  : `Ciclo ${currentCycle} de ${settings.cyclesBeforeLongBreak}`}
              </span>
            </div>
            <div
              className="mt-3 flex items-center gap-1.5"
              aria-label={`${completedInSet} de ${settings.cyclesBeforeLongBreak} ciclos concluídos`}
            >
              {Array.from(
                { length: settings.cyclesBeforeLongBreak },
                (_, index) => {
                  const done = index < completedInSet;
                  return (
                    <span
                      key={index}
                      className="size-1.5 rounded-full transition-colors"
                      style={{
                        background: done ? accent : 'transparent',
                        border: `1px solid ${done ? accent : 'var(--line)'}`,
                      }}
                    />
                  );
                },
              )}
            </div>
          </ProgressRing>

          <div className="mt-6 flex items-center justify-center gap-3 sm:mt-7">
            <button
              type="button"
              className="icon-btn size-11 border-line"
              onClick={onReset}
              aria-label="Reiniciar etapa"
              title="Reiniciar etapa (R)"
            >
              <RotateCcw className="size-[18px]" />
            </button>
            <button
              type="button"
              className="btn btn-primary h-14 min-w-[156px] text-base"
              onClick={onToggle}
            >
              {isRunning ? (
                <Pause className="size-4 fill-current" />
              ) : (
                <Play className="size-4 fill-current" />
              )}
              {primaryLabel}
            </button>
            <button
              type="button"
              className="icon-btn size-11 border-line"
              onClick={onSkip}
              aria-label="Pular etapa"
              title="Pular etapa (S)"
            >
              <SkipForward className="size-[18px]" />
            </button>
          </div>

          <p className="mt-2.5 hidden text-[11px] text-muted sm:block">
            <kbd className="rounded border border-line px-1 py-0.5 font-sans">
              espaço
            </kbd>{' '}
            para iniciar ou pausar
          </p>

          {canFinishEarly ? (
            <button
              type="button"
              onClick={onFinishEarly}
              className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted underline-offset-4 transition-colors hover:text-accent hover:underline"
            >
              <Check className="size-3.5" />
              Concluir agora e registrar{' '}
              {Math.max(1, Math.round(elapsedMs / 60_000))} min focados
            </button>
          ) : null}
        </div>

        <div className="mt-7 flex flex-col gap-4 border-t border-line pt-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Ritmo rápido</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {FOCUS_PRESETS.map((preset) => {
                const active = presetIsActive(
                  preset.focusMinutes,
                  preset.shortBreakMinutes,
                );
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      onApplyPreset(
                        preset.focusMinutes,
                        preset.shortBreakMinutes,
                        preset.longBreakMinutes,
                      )
                    }
                    className={`rounded-full border px-3.5 py-2 text-xs font-medium transition-colors ${
                      active
                        ? 'border-accent/40 bg-accent-soft text-ink'
                        : 'border-line text-muted hover:bg-panel-soft hover:text-ink'
                    }`}
                    title={preset.description}
                    aria-pressed={active}
                  >
                    {preset.label}{' '}
                    <span className="text-[10px] font-normal text-muted">
                      foco / pausa
                    </span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={onGoToSettings}
                className="inline-flex items-center gap-1.5 rounded-full px-2 py-2 text-xs font-medium text-muted transition-colors hover:text-accent"
              >
                <Settings2 className="size-3.5" />
                Personalizar
              </button>
            </div>
          </div>
          <p className="text-[11px] leading-relaxed text-muted sm:text-right">
            {settings.cyclesBeforeLongBreak} ciclos até a pausa longa
            <br className="hidden sm:block" />
            {isRunning
              ? 'Alterações valem a partir do próximo ciclo.'
              : `Pausa longa de ${settings.longBreakMinutes} min.`}
          </p>
        </div>
      </section>

      {pendingSession ? (
        <SessionNotePrompt
          key={pendingSession.id}
          session={pendingSession}
          project={pendingProject}
          onSave={onSaveNote}
          onDismiss={onDismissNote}
        />
      ) : null}
    </div>
  );
}
