import {
  BarChart3,
  FolderKanban,
  Moon,
  Settings,
  Sun,
  Timer,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { formatDuration } from '../lib/analytics';

export type TabId = 'focus' | 'summary' | 'projects' | 'settings';

const NAV_ITEMS: Array<{
  id: TabId;
  label: string;
  icon: LucideIcon;
}> = [
  { id: 'focus', label: 'Foco', icon: Timer },
  { id: 'summary', label: 'Resumo', icon: BarChart3 },
  { id: 'projects', label: 'Projetos', icon: FolderKanban },
  { id: 'settings', label: 'Ajustes', icon: Settings },
];

interface NavigationProps {
  activeTab: TabId;
  onChange: (tab: TabId) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  todayMinutes: number;
  todaySessions: number;
}

export function Navigation({
  activeTab,
  onChange,
  isDark,
  onToggleTheme,
  todayMinutes,
  todaySessions,
}: NavigationProps) {
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[232px] flex-col border-r border-line bg-panel px-4 py-6 md:flex">
        <div className="flex items-center gap-3 px-2">
          <div className="grid size-9 place-items-center rounded-2xl bg-accent text-white shadow-sm">
            <Timer className="size-[18px]" strokeWidth={2.2} />
          </div>
          <div className="leading-tight">
            <p className="text-[15px] font-semibold tracking-tight">
              Pomodoro
            </p>
            <p className="text-[11px] text-muted">registro de foco</p>
          </div>
        </div>

        <nav className="mt-9 space-y-1" aria-label="Navegação principal">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.id === activeTab;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChange(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-accent-soft text-ink'
                    : 'text-muted hover:bg-panel-soft hover:text-ink'
                }`}
              >
                <Icon
                  className={`size-[18px] ${active ? 'text-accent' : ''}`}
                  strokeWidth={2}
                />
                <span>{item.label}</span>
                {active ? (
                  <span className="ml-auto size-1.5 rounded-full bg-accent" />
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto space-y-3">
          <div className="rounded-2xl border border-line bg-panel-soft px-4 py-3.5">
            <p className="eyebrow">Hoje</p>
            <p className="mt-1 text-xl font-semibold tracking-tight">
              {formatDuration(todayMinutes)}
            </p>
            <p className="mt-0.5 text-[11px] text-muted">
              {todaySessions === 0
                ? 'Nenhuma sessão ainda'
                : `${todaySessions} ${todaySessions === 1 ? 'sessão' : 'sessões'} de foco`}
            </p>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium text-muted transition-colors hover:bg-panel-soft hover:text-ink"
            aria-label={isDark ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
          >
            {isDark ? (
              <Sun className="size-[18px]" />
            ) : (
              <Moon className="size-[18px]" />
            )}
            {isDark ? 'Tema claro' : 'Tema escuro'}
          </button>
        </div>
      </aside>

      <nav
        className="mobile-safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-panel md:hidden"
        aria-label="Navegação principal"
      >
        <div className="mx-auto flex max-w-md items-stretch justify-around px-2 pt-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.id === activeTab;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChange(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex flex-1 flex-col items-center gap-1 rounded-xl px-2 py-1.5 text-[10px] font-medium transition-colors ${
                  active ? 'text-accent' : 'text-muted'
                }`}
              >
                {active ? (
                  <span className="absolute top-0 h-0.5 w-6 rounded-full bg-accent" />
                ) : null}
                <Icon
                  className="size-[19px]"
                  strokeWidth={active ? 2.3 : 1.9}
                />
                {item.label}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
