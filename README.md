# Pomodoro Focus

Pomodoro minimalista com registro de foco, projetos e resumo semanal. Roda como
app web, aplicativo desktop para Windows (Electron) e app Android (Capacitor),
sempre com dados 100% locais.

## Recursos

- Timer de foco, pausa curta e pausa longa, com presets 25/5 e 50/10 e durações
  totalmente configuráveis.
- Contagem precisa baseada em `endTime`, então minimizar ou colocar em segundo
  plano não atrasa o relógio. O estado do timer também é restaurado ao reabrir.
- Anel de progresso SVG, título da janela/aba com o tempo restante, atalhos
  `espaço` (iniciar/pausar), `R` (reiniciar) e `S` (pular).
- Conclusão antecipada de um foco a partir de 1 minuto, registrando apenas o
  tempo realmente focado.
- Projetos/matérias com nome, cor curada e meta semanal opcional.
- Registro automático de sessões, com nota pós-sessão opcional e não bloqueante.
- Resumo semanal de segunda a domingo: total, sessões, média diária, sequência
  de dias ativos, gráfico diário e distribuição por projeto com progresso da
  meta.
- Notificação nativa (Capacitor Local Notifications no Android; Notification API
  no Electron/navegador) e chime suave sintetizado com Web Audio API.
- Tema claro, escuro e sistema; layout responsivo com barra lateral no desktop e
  barra inferior fixa com `safe-area-inset-bottom` no mobile.
- Backup/restauração em JSON com validação de schema.

## Stack

- React 19 + TypeScript + Vite 6
- Tailwind CSS v4 (`tailwindcss` + `@tailwindcss/vite`)
- `lucide-react`
- Electron + `electron-builder`
- Capacitor 7 (`@capacitor/core`, `@capacitor/android`,
  `@capacitor/local-notifications`, `@capacitor/haptics`)
- Vitest para testes da lógica pura

## Requisitos

- Node.js 20 ou superior (validado com Node 26.14 e npm 12.2)
- Windows para gerar o instalador Electron
- Android Studio + Android SDK para gerar o APK/AAB (opcional)

## Como rodar na web

```powershell
npm install
npm run dev
```

Abra `http://localhost:5173`.

Build de produção e prévia:

```powershell
npm run build
npm run preview
```

## Scripts

| Script | O que faz |
| --- | --- |
| `npm run dev` | Vite em modo desenvolvimento |
| `npm run build` | Build de produção em `dist/` |
| `npm run preview` | Serve o build de produção |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest em modo run (sem watch) |
| `npm run dev:desktop` | Sobe o Vite e abre o Electron apontando para ele |
| `npm run start:desktop` | Abre o Electron com o build já existente em `dist/` |
| `npm run build:win` | Build do Vite + instalador/portátil Windows em `release/` |
| `npm run cap:sync` | Build do Vite + `cap sync` |
| `npm run cap:android` | Build + sync Android + abre o projeto no Android Studio |

## Desktop Windows (Electron)

Desenvolvimento (Vite + janela Electron com hot reload):

```powershell
npm run dev:desktop
```

O main process fica em [`electron/main.cjs`](electron/main.cjs) e o preload em
[`electron/preload.cjs`](electron/preload.cjs). Em desenvolvimento, o Electron
carrega `VITE_DEV_SERVER_URL`; sem essa variável, carrega `dist/index.html`
(por isso o `base: './'` em [`vite.config.ts`](vite.config.ts)).

A janela abre em 980×700, com mínimo de 380×560, e acompanha o layout
responsivo. Para testar o build sem empacotar:

```powershell
npm run build
npm run start:desktop
```

Gerar instalador NSIS e versão portátil:

```powershell
npm run build:win
```

Os artefatos saem em `release/` (`Pomodoro-Focus-Setup-*.exe` e
`Pomodoro-Focus-Portable-*.exe`). O ícone do executável usa o padrão do
Electron; para trocar, adicione um `build/icon.ico` e aponte `build.win.icon`
no `package.json`.

> Os executáveis não são assinados digitalmente, então o Windows SmartScreen
> pode exibir um aviso na primeira execução.

## Android (Capacitor)

A configuração já está em [`capacitor.config.ts`](capacitor.config.ts) com
`appId: com.pomodoro.focus`, `appName: Pomodoro Focus` e `webDir: dist`.

Na primeira vez, gere a pasta nativa `android/` (é necessário ter o Android
Studio/SDK instalado):

```powershell
npm install
npx cap add android
npm run cap:sync
```

Depois, para abrir no Android Studio:

```powershell
npm run cap:android
```

Ou manualmente:

```powershell
npm run build
npx cap sync android
npx cap open android
```

No Android Studio, rode em um emulador ou dispositivo com Android 13+ para
testar o fluxo de permissão de notificações. O plugin
`@capacitor/local-notifications` registra as permissões necessárias durante o
`cap sync`; o app pede a permissão ao iniciar um foco ou ao ativar notificações
nos Ajustes. Haptics é usado em dispositivos nativos e é silencioso no desktop.

> A pasta `android/` não é gerada automaticamente por este repositório para não
> depender do SDK local. Rode `npx cap add android` uma única vez.

## Dados e backup

Tudo é salvo em `localStorage`, com chaves versionadas:

- `pomodoro-focus:v1`: projetos, sessões, configurações e projeto ativo.
- `pomodoro-focus:timer:v1`: snapshot do timer (inclusive `endTime`).

Em **Ajustes → Dados e backup**:

- **Exportar backup (.json)** baixa um arquivo no desktop/navegador. No Android,
  usa a folha de compartilhamento nativa quando disponível.
- **Importar backup (.json)** valida formato, versão, projetos, cores, sessões,
  notas e configurações antes de substituir os dados atuais.

Formato do arquivo:

```json
{
  "format": "pomodoro-focus-backup",
  "version": 1,
  "exportedAt": "2026-12-10T12:00:00.000Z",
  "data": {
    "projects": [],
    "sessions": [],
    "settings": {},
    "activeProjectId": null
  }
}
```

Não há conta, servidor ou sincronização: apagar os dados do navegador/app apaga
o histórico. Faça backups periódicos.

## Estrutura

```text
.
├─ electron/
│  ├─ main.cjs
│  └─ preload.cjs
├─ public/favicon.svg
├─ scripts/run-electron.mjs
├─ src/
│  ├─ components/
│  │  ├─ ConfirmDialog.tsx
│  │  ├─ Modal.tsx
│  │  ├─ Navigation.tsx
│  │  ├─ ProgressRing.tsx
│  │  ├─ ProjectsView.tsx
│  │  ├─ SettingsView.tsx
│  │  ├─ SummaryView.tsx
│  │  ├─ TimerView.tsx
│  │  └─ Toast.tsx
│  ├─ hooks/usePomodoro.ts
│  ├─ lib/
│  │  ├─ __tests__/
│  │  ├─ analytics.ts
│  │  ├─ backup.ts
│  │  ├─ color.ts
│  │  ├─ defaults.ts
│  │  ├─ haptics.ts
│  │  ├─ notifications.ts
│  │  ├─ settings.ts
│  │  ├─ sound.ts
│  │  ├─ storage.ts
│  │  ├─ timer.ts
│  │  └─ validation.ts
│  ├─ App.tsx
│  ├─ index.css
│  ├─ main.tsx
│  └─ types.ts
├─ capacitor.config.ts
├─ index.html
├─ package.json
├─ tsconfig.json
└─ vite.config.ts
```

## Lógica do timer

- O tempo restante é sempre `endTime - Date.now()` enquanto roda; o intervalo de
  UI só atualiza a tela a cada 250 ms.
- Pausar converte o restante para `remainingMs`; retomar recalcula `endTime`.
- Ao concluir um foco, a sessão é registrada com `startedAt`, `endedAt`,
  `durationMinutes` e o `projectId` ativo. O tempo focado exclui pausas.
- A cada ciclo completo de focos, a próxima pausa é longa; a pausa longa zera o
  contador do conjunto.
- Início automático de pausas e de focos é configurável.
- Uma nota curta pode ser adicionada à sessão recém-concluída sem impedir o
  próximo ciclo.

## Verificações

Executadas neste projeto:

```powershell
npm install
npm run typecheck
npm test
npm run build
```

Os testes cobrem semana Seg–Dom, agregação diária, metas por projeto,
distribuição, streak, formatação, transições de ciclo, foco antecipado,
formatação do tempo e validação de backup.

## Observações

- O Electron e o Capacitor compartilham o mesmo frontend em `dist/`.
- O app não usa fontes ou sons externos: a tipografia é do sistema e o chime é
  sintetizado em tempo real.
- Se o download do binário do Electron for bloqueado por políticas de
  `npm allowScripts`, rode `npm rebuild electron esbuild` após aprovar os
  scripts (`npm install-scripts approve electron esbuild` em npm 12+).
