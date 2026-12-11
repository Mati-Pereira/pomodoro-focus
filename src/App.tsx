import { useCallback, useEffect, useMemo, useState } from 'react';
import { Moon, Sun, Timer } from 'lucide-react';
import type {
  AppData,
  FocusSession,
  PhaseCompletion,
  Project,
  ProjectDraft,
  Settings,
} from './types';
import { usePomodoro } from './hooks/usePomodoro';
import { formatDuration, getTodayStats } from './lib/analytics';
import { saveBackupFile, parseBackupText } from './lib/backup';
import { newId } from './lib/defaults';
import { tapFeedback } from './lib/haptics';
import {
  requestNotificationPermission,
  sendNotification,
} from './lib/notifications';
import { sanitizeSettings } from './lib/settings';
import { playChime, playTestChime, primeAudio } from './lib/sound';
import { loadAppData, saveAppData } from './lib/storage';
import { Navigation, type TabId } from './components/Navigation';
import { ProjectsView } from './components/ProjectsView';
import { SettingsView } from './components/SettingsView';
import { SummaryView } from './components/SummaryView';
import { TimerView } from './components/TimerView';
import { Toast, type ToastState, type ToastTone } from './components/Toast';

export default function App() {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [activeTab, setActiveTab] = useState<TabId>('focus');
  const [toast, setToast] = useState<ToastState | null>(null);
  const [pendingNoteId, setPendingNoteId] = useState<string | null>(null);
  const [systemDark, setSystemDark] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  const pushToast = useCallback(
    (message: string, tone: ToastTone = 'success') => {
      setToast({ id: Date.now() + Math.random(), message, tone });
    },
    [],
  );

  useEffect(() => {
    saveAppData(data);
  }, [data]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 4_200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (event: MediaQueryListEvent) =>
      setSystemDark(event.matches);
    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, []);

  const resolvedTheme =
    data.settings.theme === 'system'
      ? systemDark
        ? 'dark'
        : 'light'
      : data.settings.theme;

  useEffect(() => {
    const dark = resolvedTheme === 'dark';
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', dark ? '#0d0f13' : '#f5f3ed');
  }, [resolvedTheme]);

  const activeProject = useMemo(
    () =>
      data.projects.find((project) => project.id === data.activeProjectId) ??
      data.projects[0] ??
      null,
    [data.projects, data.activeProjectId],
  );

  const handlePhaseComplete = useCallback(
    (completion: PhaseCompletion) => {
      if (completion.completedMode === 'focus') {
        const projectId = activeProject?.id ?? data.projects[0]?.id;
        if (projectId) {
          const session: FocusSession = {
            id: newId(),
            projectId,
            startedAt:
              completion.startedAt ??
              completion.endedAt - completion.elapsedMs,
            endedAt: completion.endedAt,
            durationMinutes: completion.durationMinutes,
          };
          setData((previous) => ({
            ...previous,
            sessions: [session, ...previous.sessions],
          }));
          setPendingNoteId(session.id);
          pushToast(
            `Sessão de ${formatDuration(session.durationMinutes)} registrada.`,
          );
        } else {
          pushToast(
            'Crie um projeto para registrar a sessão de foco.',
            'info',
          );
        }
      }

      if (data.settings.soundEnabled) {
        playChime(
          completion.completedMode === 'focus'
            ? 'focusComplete'
            : 'breakComplete',
        );
      }
      void tapFeedback('success');

      if (data.settings.notificationsEnabled) {
        const title =
          completion.completedMode === 'focus'
            ? 'Foco concluído'
            : 'Pausa concluída';
        const body =
          completion.completedMode === 'focus'
            ? `Você focou ${formatDuration(
                completion.durationMinutes,
              )} em ${activeProject?.name ?? 'seu projeto'}. ${
                completion.nextMode === 'longBreak'
                  ? 'Hora de uma pausa longa.'
                  : 'Hora de respirar.'
              }`
            : 'Pronto para o próximo ciclo de foco?';
        void sendNotification(title, body);
      }
    },
    [
      activeProject,
      data.projects,
      data.settings.notificationsEnabled,
      data.settings.soundEnabled,
      pushToast,
    ],
  );

  const timer = usePomodoro({
    settings: data.settings,
    onPhaseComplete: handlePhaseComplete,
  });

  const todayStats = useMemo(
    () => getTodayStats(data.sessions),
    [data.sessions],
  );

  const pendingSession = pendingNoteId
    ? (data.sessions.find((session) => session.id === pendingNoteId) ?? null)
    : null;

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setData((previous) => ({
      ...previous,
      settings: sanitizeSettings({ ...previous.settings, ...patch }),
    }));
  }, []);

  const handleToggleTheme = useCallback(() => {
    updateSettings({
      theme: resolvedTheme === 'dark' ? 'light' : 'dark',
    });
  }, [resolvedTheme, updateSettings]);

  const handleToggleTimer = useCallback(() => {
    primeAudio();
    if (!timer.isRunning) {
      void tapFeedback();
      if (data.settings.notificationsEnabled) {
        void requestNotificationPermission();
      }
    }
    timer.toggle();
  }, [
    data.settings.notificationsEnabled,
    timer.isRunning,
    timer.toggle,
  ]);

  const handleReset = useCallback(() => {
    void tapFeedback();
    timer.reset();
  }, [timer.reset]);

  const handleSkip = useCallback(() => {
    void tapFeedback();
    timer.skip();
  }, [timer.skip]);

  const handleApplyPreset = useCallback(
    (
      focusMinutes: number,
      shortBreakMinutes: number,
      longBreakMinutes: number,
    ) => {
      updateSettings({
        focusMinutes,
        shortBreakMinutes,
        longBreakMinutes,
      });
      const appliedNext = timer.isRunning || timer.elapsedMs > 0;
      pushToast(
        `Ritmo ${focusMinutes}/${shortBreakMinutes} aplicado${
          appliedNext ? ' ao próximo ciclo' : ''
        }.`,
        'info',
      );
    },
    [
      pushToast,
      timer.elapsedMs,
      timer.isRunning,
      updateSettings,
    ],
  );

  const handleSelectProject = useCallback((projectId: string) => {
    setData((previous) =>
      previous.projects.some((project) => project.id === projectId)
        ? { ...previous, activeProjectId: projectId }
        : previous,
    );
  }, []);

  const handleCreateProject = useCallback(
    (draft: ProjectDraft) => {
      const project: Project = {
        ...draft,
        id: newId(),
        createdAt: Date.now(),
      };
      setData((previous) => ({
        ...previous,
        projects: [...previous.projects, project],
        activeProjectId: previous.activeProjectId ?? project.id,
      }));
      pushToast('Projeto criado.');
    },
    [pushToast],
  );

  const handleUpdateProject = useCallback(
    (projectId: string, draft: ProjectDraft) => {
      setData((previous) => ({
        ...previous,
        projects: previous.projects.map((project) =>
          project.id === projectId
            ? { ...project, ...draft }
            : project,
        ),
      }));
      pushToast('Projeto atualizado.');
    },
    [pushToast],
  );

  const handleDeleteProject = useCallback(
    (projectId: string) => {
      setData((previous) => {
        if (previous.projects.length <= 1) return previous;
        const projects = previous.projects.filter(
          (project) => project.id !== projectId,
        );
        return {
          ...previous,
          projects,
          activeProjectId:
            previous.activeProjectId === projectId
              ? (projects[0]?.id ?? null)
              : previous.activeProjectId,
        };
      });
      pushToast('Projeto excluído.', 'info');
    },
    [pushToast],
  );

  const handleDeleteSession = useCallback(
    (sessionId: string) => {
      setData((previous) => ({
        ...previous,
        sessions: previous.sessions.filter(
          (session) => session.id !== sessionId,
        ),
      }));
      setPendingNoteId((current) =>
        current === sessionId ? null : current,
      );
      pushToast('Registro excluído.', 'info');
    },
    [pushToast],
  );

  const handleSaveNote = useCallback(
    (note: string) => {
      if (!pendingNoteId) return;
      const trimmed = note.trim();
      setData((previous) => ({
        ...previous,
        sessions: previous.sessions.map((session) =>
          session.id === pendingNoteId
            ? { ...session, note: trimmed || undefined }
            : session,
        ),
      }));
      setPendingNoteId(null);
      pushToast('Nota salva.');
    },
    [pendingNoteId, pushToast],
  );

  const handleExportBackup = useCallback(async () => {
    try {
      const result = await saveBackupFile(data);
      pushToast(
        result === 'shared'
          ? 'Backup pronto para compartilhar.'
          : 'Backup exportado em .json.',
      );
    } catch (error) {
      console.warn('[pomodoro] Falha ao exportar backup.', error);
      pushToast('Não foi possível exportar o backup.', 'error');
    }
  }, [data, pushToast]);

  const handleImportBackup = useCallback(
    async (text: string): Promise<boolean> => {
      const result = parseBackupText(text);
      if (!result.ok) {
        pushToast(result.error, 'error');
        return false;
      }

      timer.resetAll();
      setPendingNoteId(null);
      setData(result.value);
      pushToast(
        `Backup importado: ${result.value.projects.length} projetos e ${result.value.sessions.length} sessões.`,
      );
      return true;
    },
    [pushToast, timer.resetAll],
  );

  const handleToggleNotifications = useCallback(
    (enabled: boolean) => {
      updateSettings({ notificationsEnabled: enabled });
      if (!enabled) return;

      void requestNotificationPermission().then((granted) => {
        if (!granted) {
          pushToast(
            'Notificações bloqueadas pelo sistema. O som continua ativo.',
            'error',
          );
        }
      });
    },
    [pushToast, updateSettings],
  );

  const handleTestSound = useCallback(() => {
    playTestChime();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (activeTab !== 'focus') return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (document.querySelector('[role="dialog"]')) return;

      const target = event.target as HTMLElement | null;
      if (
        target?.closest(
          'input, textarea, select, [contenteditable="true"], button, a',
        )
      ) {
        return;
      }

      if (event.code === 'Space') {
        event.preventDefault();
        handleToggleTimer();
        return;
      }
      const key = event.key.toLowerCase();
      if (key === 'r') {
        event.preventDefault();
        timer.reset();
      } else if (key === 's') {
        event.preventDefault();
        timer.skip();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTab, handleToggleTimer, timer.reset, timer.skip]);

  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <Navigation
        activeTab={activeTab}
        onChange={setActiveTab}
        isDark={resolvedTheme === 'dark'}
        onToggleTheme={handleToggleTheme}
        todayMinutes={todayStats.minutes}
        todaySessions={todayStats.sessions}
      />

      <div className="md:pl-[232px]">
        <header className="mobile-safe-top sticky top-0 z-20 flex items-center justify-between border-b border-line bg-canvas/90 px-4 pb-3 backdrop-blur md:hidden">
          <div className="flex items-center gap-2.5">
            <div className="grid size-8 place-items-center rounded-xl bg-accent text-white">
              <Timer className="size-4" strokeWidth={2.2} />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-semibold tracking-tight">Pomodoro</p>
              <p className="text-[10px] text-muted">registro de foco</p>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn size-9 border-line"
            onClick={handleToggleTheme}
            aria-label={
              resolvedTheme === 'dark'
                ? 'Mudar para tema claro'
                : 'Mudar para tema escuro'
            }
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="size-4" />
            ) : (
              <Moon className="size-4" />
            )}
          </button>
        </header>

        <main className="px-4 pb-32 pt-6 sm:px-6 md:px-10 md:pb-12 md:pt-10">
          <div key={activeTab} className="animate-fade-up">
            {activeTab === 'focus' ? (
              <TimerView
                mode={timer.mode}
                isRunning={timer.isRunning}
                remainingMs={timer.remainingMs}
                totalMs={timer.totalMs}
                elapsedMs={timer.elapsedMs}
                progress={timer.progress}
                completedInSet={timer.completedInSet}
                currentCycle={timer.currentCycle}
                canFinishEarly={timer.canFinishEarly}
                settings={data.settings}
                projects={data.projects}
                activeProject={activeProject}
                todayMinutes={todayStats.minutes}
                todaySessions={todayStats.sessions}
                pendingSession={pendingSession}
                onToggle={handleToggleTimer}
                onReset={handleReset}
                onSkip={handleSkip}
                onFinishEarly={timer.finishEarly}
                onSelectProject={handleSelectProject}
                onGoToProjects={() => setActiveTab('projects')}
                onGoToSettings={() => setActiveTab('settings')}
                onApplyPreset={handleApplyPreset}
                onSaveNote={handleSaveNote}
                onDismissNote={() => setPendingNoteId(null)}
              />
            ) : null}

            {activeTab === 'summary' ? (
              <SummaryView
                sessions={data.sessions}
                projects={data.projects}
                onDeleteSession={handleDeleteSession}
                onGoToFocus={() => setActiveTab('focus')}
              />
            ) : null}

            {activeTab === 'projects' ? (
              <ProjectsView
                projects={data.projects}
                sessions={data.sessions}
                activeProjectId={activeProject?.id ?? null}
                onCreate={handleCreateProject}
                onUpdate={handleUpdateProject}
                onDelete={handleDeleteProject}
              />
            ) : null}

            {activeTab === 'settings' ? (
              <SettingsView
                settings={data.settings}
                projectCount={data.projects.length}
                sessionCount={data.sessions.length}
                onChange={updateSettings}
                onToggleNotifications={handleToggleNotifications}
                onTestSound={handleTestSound}
                onExportBackup={handleExportBackup}
                onImportBackup={handleImportBackup}
              />
            ) : null}
          </div>
        </main>
      </div>

      <Toast toast={toast} />
    </div>
  );
}
