import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, ReactNode } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  Bell,
  Database,
  Download,
  Loader2,
  Monitor,
  Moon,
  RefreshCw,
  Sun,
  Timer,
  Upload,
  Volume2,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Settings, ThemePreference } from '../types';
import { notificationsSupported } from '../lib/notifications';
import { SETTINGS_LIMITS } from '../lib/settings';

interface SettingsViewProps {
  settings: Settings;
  projectCount: number;
  sessionCount: number;
  onChange: (patch: Partial<Settings>) => void;
  onToggleNotifications: (enabled: boolean) => void;
  onTestSound: () => void;
  onExportBackup: () => void | Promise<void>;
  onImportBackup: (text: string) => Promise<boolean>;
}

function SettingsSection({
  title,
  description,
  icon: Icon,
  children,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <section className="card p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <div className="grid size-8 shrink-0 place-items-center rounded-xl bg-panel-soft text-muted">
          <Icon className="size-4" strokeWidth={1.9} />
        </div>
        <div>
          <h2 className="text-sm font-semibold">{title}</h2>
          <p className="mt-0.5 text-xs leading-relaxed text-muted">
            {description}
          </p>
        </div>
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Toggle({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors disabled:opacity-40 ${
        checked
          ? 'border-accent bg-accent'
          : 'border-line bg-panel-soft'
      }`}
    >
      <span
        className={`absolute top-0.5 size-[18px] rounded-full bg-white shadow-sm transition-transform ${
          checked ? 'translate-x-[22px]' : 'translate-x-[3px]'
        }`}
      />
    </button>
  );
}

function ToggleRow({
  title,
  description,
  checked,
  onChange,
  disabled,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3.5">
      <div className="min-w-0">
        <p className="text-sm font-medium">{title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted">
          {description}
        </p>
      </div>
      <Toggle
        checked={checked}
        onChange={onChange}
        label={title}
        disabled={disabled}
      />
    </div>
  );
}

function NumberField({
  label,
  description,
  value,
  unit,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  description: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  step?: number;
  onChange: (next: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const commit = () => {
    const parsed = Number(draft);
    if (!Number.isFinite(parsed)) {
      setDraft(String(value));
      return;
    }
    const clamped = Math.min(max, Math.max(min, Math.round(parsed)));
    setDraft(String(clamped));
    onChange(clamped);
  };

  return (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <div className="min-w-0">
        <p className="text-sm font-medium">{label}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted">
          {description}
        </p>
      </div>
      <div className="relative w-[7.25rem] shrink-0">
        <input
          type="number"
          inputMode="numeric"
          className="input pr-14 text-right tabular-nums"
          value={draft}
          min={min}
          max={max}
          step={step}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onFocus={(event) => event.currentTarget.select()}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
          aria-label={label}
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[11px] text-muted">
          {unit}
        </span>
      </div>
    </div>
  );
}

const THEME_OPTIONS: Array<{
  value: ThemePreference;
  label: string;
  icon: LucideIcon;
}> = [
  { value: 'light', label: 'Claro', icon: Sun },
  { value: 'dark', label: 'Escuro', icon: Moon },
  { value: 'system', label: 'Sistema', icon: Monitor },
];

function environmentLabel(): string {
  if (Capacitor.isNativePlatform()) return 'Android · Capacitor';
  if (typeof window !== 'undefined' && window.desktop?.isElectron) {
    return 'Desktop · Electron';
  }
  return 'Navegador';
}

export function SettingsView({
  settings,
  projectCount,
  sessionCount,
  onChange,
  onToggleNotifications,
  onTestSound,
  onExportBackup,
  onImportBackup,
}: SettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const supportsNotifications = notificationsSupported();

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImporting(true);
    try {
      const text = await file.text();
      await onImportBackup(text);
    } catch {
      await onImportBackup('');
    } finally {
      setImporting(false);
      event.target.value = '';
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl">
      <header>
        <p className="eyebrow">Ajustes</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
          Preferências
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          Ajuste o seu ritmo. Tudo fica salvo neste dispositivo.
        </p>
      </header>

      <div className="mt-6 space-y-3">
        <SettingsSection
          title="Sessões"
          description="Durações padrão e quantidade de focos até a pausa longa."
          icon={Timer}
        >
          <div className="divide-y divide-line">
            <NumberField
              label="Duração do foco"
              description="Sessão principal de concentração."
              value={settings.focusMinutes}
              min={SETTINGS_LIMITS.focusMinutes.min}
              max={SETTINGS_LIMITS.focusMinutes.max}
              unit="min"
              onChange={(focusMinutes) => onChange({ focusMinutes })}
            />
            <NumberField
              label="Pausa curta"
              description="Intervalo entre focos."
              value={settings.shortBreakMinutes}
              min={SETTINGS_LIMITS.shortBreakMinutes.min}
              max={SETTINGS_LIMITS.shortBreakMinutes.max}
              unit="min"
              onChange={(shortBreakMinutes) =>
                onChange({ shortBreakMinutes })
              }
            />
            <NumberField
              label="Pausa longa"
              description="Descanso após completar um conjunto."
              value={settings.longBreakMinutes}
              min={SETTINGS_LIMITS.longBreakMinutes.min}
              max={SETTINGS_LIMITS.longBreakMinutes.max}
              unit="min"
              onChange={(longBreakMinutes) => onChange({ longBreakMinutes })}
            />
            <NumberField
              label="Ciclos até a pausa longa"
              description="Cada ciclo equivale a um foco concluído."
              value={settings.cyclesBeforeLongBreak}
              min={SETTINGS_LIMITS.cyclesBeforeLongBreak.min}
              max={SETTINGS_LIMITS.cyclesBeforeLongBreak.max}
              unit="ciclos"
              onChange={(cyclesBeforeLongBreak) =>
                onChange({ cyclesBeforeLongBreak })
              }
            />
          </div>
        </SettingsSection>

        <SettingsSection
          title="Automação"
          description="Deixe o próximo ciclo começar sozinho."
          icon={RefreshCw}
        >
          <div className="divide-y divide-line">
            <ToggleRow
              title="Iniciar pausas automaticamente"
              description="Ao terminar um foco, a pausa começa na hora."
              checked={settings.autoStartBreaks}
              onChange={(autoStartBreaks) => onChange({ autoStartBreaks })}
            />
            <ToggleRow
              title="Iniciar foco automaticamente"
              description="Ao terminar uma pausa, o próximo foco começa."
              checked={settings.autoStartFocus}
              onChange={(autoStartFocus) => onChange({ autoStartFocus })}
            />
          </div>
        </SettingsSection>

        <SettingsSection
          title="Som e notificações"
          description="Um aviso discreto quando a etapa termina."
          icon={Bell}
        >
          <div className="divide-y divide-line">
            <ToggleRow
              title="Som suave"
              description="Chime sintetizado ao concluir foco ou pausa."
              checked={settings.soundEnabled}
              onChange={(soundEnabled) => onChange({ soundEnabled })}
            />
            <ToggleRow
              title="Notificações"
              description={
                supportsNotifications
                  ? 'Aviso nativo no desktop e no Android. Pode ser negado pelo sistema.'
                  : 'Indisponível neste ambiente. O app continua funcionando.'
              }
              checked={settings.notificationsEnabled}
              onChange={onToggleNotifications}
              disabled={!supportsNotifications}
            />
          </div>
          <div className="pt-3">
            <button
              type="button"
              className="btn btn-outline text-xs"
              onClick={onTestSound}
            >
              <Volume2 className="size-3.5" />
              Testar som
            </button>
          </div>
        </SettingsSection>

        <SettingsSection
          title="Aparência"
          description="Tema claro, escuro ou seguindo o sistema."
          icon={Sun}
        >
          <div className="grid grid-cols-3 gap-2 pt-1">
            {THEME_OPTIONS.map((option) => {
              const Icon = option.icon;
              const active = settings.theme === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => onChange({ theme: option.value })}
                  aria-pressed={active}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-3 text-xs font-medium transition-colors ${
                    active
                      ? 'border-accent/40 bg-accent-soft text-ink'
                      : 'border-line text-muted hover:bg-panel-soft hover:text-ink'
                  }`}
                >
                  <Icon
                    className={`size-4 ${active ? 'text-accent' : ''}`}
                  />
                  {option.label}
                </button>
              );
            })}
          </div>
        </SettingsSection>

        <SettingsSection
          title="Dados e backup"
          description="Armazenamento 100% local. Exporte ou restaure um arquivo .json."
          icon={Database}
        >
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              className="btn btn-secondary flex-1"
              onClick={() => void onExportBackup()}
            >
              <Download className="size-4" />
              Exportar backup (.json)
            </button>
            <button
              type="button"
              className="btn btn-outline flex-1"
              onClick={() => fileInputRef.current?.click()}
              disabled={importing}
            >
              {importing ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Upload className="size-4" />
              )}
              {importing ? 'Importando…' : 'Importar backup (.json)'}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleFile}
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted">
            <span>{projectCount} projetos</span>
            <span>·</span>
            <span>{sessionCount} sessões registradas</span>
            <span>·</span>
            <span>v1.0.0</span>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-muted">
            A importação substitui todos os projetos, configurações e sessões
            atuais. Nada é enviado para servidores.
          </p>
        </SettingsSection>
      </div>

      <footer className="mt-6 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-muted">
        <span>Pomodoro Focus · feito para um foco de cada vez</span>
        <span>{environmentLabel()}</span>
      </footer>
    </div>
  );
}
