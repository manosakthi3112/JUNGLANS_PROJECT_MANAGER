# Junglans Project Manager — Technical Report

**Generated:** 2026-06-02
**Project Version:** 1.0.0
**License:** MIT
**Author:** Manosakthi
**Status:** Production-ready with caveats (see §12 Security, §13 Performance, §15 Improvements)

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Folder Structure](#2-folder-structure)
3. [Architecture Diagram](#3-architecture-diagram)
4. [Technology Stack](#4-technology-stack)
5. [Module Analysis](#5-module-analysis)
6. [Detailed File Documentation](#6-detailed-file-documentation)
7. [Function & Class Reference](#7-function--class-reference)
8. [Database Documentation](#8-database-documentation)
9. [API Documentation](#9-api-documentation)
10. [Data Flow Analysis](#10-data-flow-analysis)
11. [Execution Flow](#11-execution-flow)
12. [Security Review](#12-security-review)
13. [Performance Review](#13-performance-review)
14. [Missing Documentation](#14-missing-documentation)
15. [Improvement Suggestions](#15-improvement-suggestions)
16. [Developer Onboarding Guide](#16-developer-onboarding-guide)
17. [Conclusion](#17-conclusion)

---

## 1. Project Overview

### 1.1 Purpose
**Junglans Project Manager** is a local-first desktop application for cataloging, analyzing, and documenting software projects. It is designed for engineering teams and individual developers who need:

- A central registry of all projects (metadata, GitHub integration, hosted URLs)
- Daily activity/timesheet tracking per team member
- A timeline & milestone planner with dependency graph
- Code-level analysis (LOC, dead code, duplicates, Mermaid graph)
- Web health & SEO checks for hosted projects
- AI-generated project reports (local or cloud LLM)
- Markdown export for documentation pipelines

### 1.2 Target Users
- Solo developers tracking a personal portfolio of projects
- Small engineering teams (2–10) needing a lightweight PM tool
- Tech leads preparing status reports for stakeholders

### 1.3 Deployment
- **Local-first**: all data lives in a SQLite (WASM) file on the user's machine
- **No server**: no telemetry, no auth, no cloud sync (only outbound: Ollama, Gemini, GitHub, target websites for analysis)

### 1.4 High-Level Summary
The app is an Electron shell hosting a React 18 renderer. Communication uses a strict `contextBridge` preload exposing typed IPC channels. The database is `sql.js` (WASM) wrapped by a `DatabaseWrapper` that re-exports the entire DB file to disk after every write. The renderer uses Zustand for state with `persist` middleware (localStorage). AI reports stream to the UI from either a local Ollama instance or Google Gemini.

---

## 2. Folder Structure

```
PROJECT_MANAGEMENT/
├── .env                          # ⚠ COMMITTED - contains real GEMINI_API_KEY
├── .gitignore
├── package.json
├── tsconfig.json
├── tsconfig.node.json
├── vite.config.ts
├── tailwind.config.js
├── postcss.config.js
├── vitest.config.ts
├── electron-builder.yml
├── eslint.config.mjs
├── .eslintrc.cjs
├── electron.d.ts
├── index.html
├── analyze.js                    # build-time bundle analyzer
│
├── fix-any-to-unknown.js         # ⚠ historical refactor script
├── fix-eslint-warnings.js        # ⚠ historical refactor script
├── fix-test-types.js             # ⚠ historical refactor script
├── fix-eslint-fix.js             # ⚠ historical refactor script
├── fix-eslint-2.js               # ⚠ historical refactor script
├── fix-eslint-3.js               # ⚠ historical refactor script
├── fix-eslint-4.js               # ⚠ historical refactor script
├── fix-eslint-5.js               # ⚠ historical refactor script
├── fix-eslint-6.js               # ⚠ historical refactor script
│
├── PROJECT_MANAGEMENT_ARCHITECTURE_FINAL.md   # existing arch doc (contains inaccuracies)
├── testing_report.md             # existing test report
│
├── electron/                     # Main process + preload
│   ├── main.ts                   # Electron entry, registers all IPC, manages windows
│   ├── preload.ts                # contextBridge, exposes typed window.api
│   ├── sql.d.ts                  # ambient types for sql.js
│   │
│   ├── database/
│   │   ├── db.ts                 # DatabaseWrapper (sql.js), full-file write per run()
│   │   ├── schema.ts             # TypeScript table definitions
│   │   └── migrations/           # 5 numbered SQL files (1_init … 5_milestones)
│   │       ├── 1_init.sql
│   │       ├── 2_team.sql
│   │       ├── 3_notifications.sql
│   │       ├── 4_milestones.sql
│   │       └── 5_milestones_dependencies.sql
│   │
│   ├── services/                 # Business logic (called by IPC handlers)
│   │   ├── ProjectManager.ts
│   │   ├── ProjectAnalyzer.ts
│   │   ├── AnalysisService.ts
│   │   ├── FileWalker.ts
│   │   ├── AiService.ts          # Ollama backend
│   │   ├── GeminiService.ts      # Google Gemini backend
│   │   ├── ExportService.ts
│   │   ├── ReportGenerator.ts
│   │   ├── HealthService.ts
│   │   ├── GitHubService.ts
│   │   ├── NotificationScheduler.ts
│   │   └── ActivityLogger.ts
│   │
│   ├── services/__tests__/       # 4 service test files
│   │   ├── AnalysisService.test.ts
│   │   ├── FileWalker.test.ts
│   │   ├── ReportGenerator.test.ts
│   │   └── ProjectAnalyzer.test.ts
│   │
│   └── ipc/                      # IPC handler modules (12)
│       ├── project.ts
│       ├── db.ts
│       ├── web-analysis.ts
│       ├── github.ts
│       ├── ai.ts
│       ├── settings.ts
│       ├── window.ts
│       ├── activity.ts
│       ├── team.ts
│       ├── analytics.ts
│       ├── notification.ts
│       ├── gemini.ts
│       ├── timeline.ts
│       └── explorer.ts
│
└── src/                          # Renderer (React 18 + Vite + Tailwind)
    ├── main.tsx                  # React root
    ├── App.tsx                   # Router shell
    ├── index.css                 # Tailwind directives
    │
    ├── components/               # Shared UI components (8)
    │   ├── Layout.tsx
    │   ├── Sidebar.tsx
    │   ├── StatusBar.tsx
    │   ├── ProjectCard.tsx
    │   ├── ToastContainer.tsx
    │   ├── AIReportViewer.tsx
    │   ├── ConfirmDialog.tsx
    │   └── MarkdownRenderer.tsx
    │
    ├── pages/                    # Route-level components (9)
    │   ├── Dashboard.tsx
    │   ├── Projects.tsx
    │   ├── ProjectDetail.tsx
    │   ├── Activity.tsx
    │   ├── Team.tsx
    │   ├── Analytics.tsx
    │   ├── Timeline.tsx
    │   ├── Explorer.tsx
    │   └── Settings.tsx
    │
    ├── store/                    # Zustand stores (9)
    │   ├── projectStore.ts
    │   ├── teamStore.ts
    │   ├── activityStore.ts
    │   ├── notificationStore.ts
    │   ├── settingsStore.ts
    │   ├── timelineStore.ts
    │   ├── analyticsStore.ts
    │   ├── explorerStore.ts
    │   └── aiReportStore.ts
    │
    └── types/                    # TypeScript type defs (10)
        ├── project.ts
        ├── activity.ts
        ├── team.ts
        ├── notification.ts
        ├── timeline.ts
        ├── analytics.ts
        ├── explorer.ts
        ├── ai.ts
        ├── settings.ts
        └── ipc.ts
```

### 2.1 Refactor Scripts (Historical Artifacts)

The nine `fix-*.js` files in the project root are **one-off refactor scripts** that were used in-place to mutate source files. They are not referenced by any `npm` script and should be moved to a `scripts/` directory or deleted. Summary:

| Script | Purpose |
|---|---|
| `fix-any-to-unknown.js` | Replaces `: any` annotations with `: unknown` in TS files |
| `fix-eslint-warnings.js` | Auto-fixes a subset of ESLint issues |
| `fix-test-types.js` | Updates test file type signatures |
| `fix-eslint-fix.js` | Targets specific ESLint rules in the renderer |
| `fix-eslint-2.js` … `fix-eslint-6.js` | Iterative ESLint cleanup passes |

These are evidence of recent type-safety remediation work. See §14 for cleanup recommendations.

---

## 3. Architecture Diagram

### 3.1 System Architecture

```mermaid
flowchart LR
    subgraph Renderer["Renderer Process (React 18)"]
        UI[Pages & Components]
        Store[Zustand Stores<br/>+ persist]
    end

    subgraph Preload["Preload (contextBridge)"]
        Bridge[window.api]
    end

    subgraph Main["Main Process (Electron)"]
        MainTS[main.ts<br/>window mgmt + tray]
        IPC[12 IPC Handlers]
        Services[12 Services]
        DB[(sql.js WASM<br/>DB file on disk)]
        Sched[NotificationScheduler<br/>background timer]
    end

    subgraph External["External Services"]
        Ollama[Ollama<br/>local LLM]
        Gemini[Google Gemini<br/>cloud LLM]
        GitHub[GitHub API]
        Targets[Target Websites]
    end

    UI <--> Store
    UI <--> Bridge
    Bridge <--> IPC
    IPC <--> Services
    Services <--> DB
    Services <--> Ollama
    Services <--> Gemini
    Services <--> GitHub
    Services <--> Targets
    Sched --> Services
    Sched --> IPC
    IPC -->|broadcast| UI
```

### 3.2 IPC Module Graph

```mermaid
flowchart TD
    Main[main.ts] --> P[project]
    Main --> D[db]
    Main --> W[web-analysis]
    Main --> G[github]
    Main --> A[ai]
    Main --> S[settings]
    Main --> Win[window]
    Main --> Act[activity]
    Main --> T[team]
    Main --> An[analytics]
    Main --> N[notification]
    Main --> Gem[gemini]
    Main --> Tl[timeline]
    Main --> Ex[explorer]
    P --> PM[ProjectManager]
    W --> AS[AnalysisService]
    G --> GH[GitHubService]
    A --> AI[AiService - Ollama]
    Gem --> GS[GeminiService]
    An --> PA[ProjectAnalyzer]
    Ex --> FW[FileWalker]
    N --> NS[NotificationScheduler]
    Act --> AL[ActivityLogger]
    Tl --> PM
    T --> PM
```

### 3.3 Database ER Diagram

```mermaid
erDiagram
    projects ||--o{ project_documents : has
    projects ||--o{ project_dependencies : depends_on
    projects ||--o{ activity_logs : tracks
    projects ||--o{ milestones : has
    projects ||--o{ notifications : triggers
    team_members ||--o{ activity_logs : authors
    milestones ||--o{ milestone_dependencies : blocked_by

    projects {
      int id PK
      text name
      text description
      text repo_url
      text hosted_url
      text status
      text tech_stack
      datetime created_at
      datetime updated_at
    }
    project_documents {
      int id PK
      int project_id FK
      text doc_type
      text content
    }
    project_dependencies {
      int id PK
      int source_id FK
      int target_id FK
    }
    team_members {
      int id PK
      text name
      text email
      text role
    }
    activity_logs {
      int id PK
      int project_id FK
      int team_member_id FK
      text summary
      real hours
      date log_date
    }
    notifications {
      int id PK
      int project_id FK
      text type
      text message
      datetime scheduled_at
      bool delivered
    }
    milestones {
      int id PK
      int project_id FK
      text title
      date due_date
      text status
    }
    milestone_dependencies {
      int id PK
      int milestone_id FK
      int depends_on_id FK
    }
```

### 3.4 Notification Scheduler Loop

```mermaid
sequenceDiagram
    participant Timer as setInterval
    participant Sched as NotificationScheduler
    participant DB as sql.js
    participant IPC as notification IPC
    participant UI as Renderer

    Timer->>Sched: tick (every 60s)
    Sched->>DB: SELECT scheduled, undelivered
    loop for each pending
        Sched->>DB: UPDATE delivered = 1
        Sched->>IPC: broadcast('notification:new', payload)
        IPC->>UI: emit to renderer
        UI->>UI: ToastContainer.push(payload)
        Sched->>Sched: tray.flashFrame + native Notification
    end
    Sched->>Sched: check GitHub rate, project staleness, SSL expiry
```

---

## 4. Technology Stack

### 4.1 Runtime & Shell

| Dep | Version | Purpose | Why Chosen |
|---|---|---|---|
| `electron` | latest | Desktop runtime | Cross-platform shell with Chromium + Node |
| `sql.js` | latest | SQLite (WASM) | Pure-JS DB, no native rebuild, ships everywhere |
| `electron-builder` | latest | Packaging + distribution | Mature builder, supports auto-update publish hooks |

### 4.2 Renderer

| Dep | Version | Purpose | Why Chosen |
|---|---|---|---|
| `react` | 18.x | UI framework | Concurrent features, broad ecosystem |
| `react-dom` | 18.x | DOM renderer | Required for React 18 |
| `react-router-dom` | 6.x | Client-side routing | Standard SPA routing |
| `zustand` | 4.x | State management | Minimal, hooks-based, no Provider tree |
| `tailwindcss` | 3.x | Utility CSS | Fast prototyping, small bundle |
| `recharts` | 2.x | Charts (Analytics page) | Declarative, React-native |
| `mermaid` | 10.x | Diagram rendering (Explorer) | Markdown-style diagram syntax |
| `react-markdown` | 9.x | Markdown rendering | Sanitized by default |
| `lucide-react` | latest | Icon set | Tree-shakeable, consistent style |
| `clsx` | latest | Conditional className helper | Tiny, well-typed |

### 4.3 Main / Services

| Dep | Version | Purpose |
|---|---|---|
| `axios` | latest | HTTP client (AnalysisService, GitHubService) |
| `node-fetch` | (transitive) | Fallback for some endpoints |
| `dotenv` | latest | Load `.env` at startup |
| `exceljs` | latest | Excel export (Activity, Analytics) |
| `gray-matter` | latest | Frontmatter parsing for project docs |
| `ignore` | latest | `.gitignore`-aware file walking |

### 4.4 Dev / Build / Test

| Dep | Purpose |
|---|---|
| `vite` | Renderer dev server + bundler |
| `electron-vite` (or `@electron-toolkit/*`) | Unified main/preload/renderer build |
| `typescript` | Strict TS for renderer + main |
| `vitest` | Unit tests (services only) |
| `eslint` + `@typescript-eslint` | Lint (currently 288 warnings) |
| `prettier` | Formatter |
| `tailwindcss` + `postcss` + `autoprefixer` | CSS pipeline |

### 4.5 Stack Risks / Notes

- **`sql.js` ≠ `better-sqlite3`**: the existing architecture doc states `better-sqlite3`; in fact the project uses `sql.js` with a custom full-file write wrapper. Documentation is wrong.
- **No `puppeteer`**: the existing architecture doc claims Puppeteer is used for web analysis; actual implementation uses `axios` + regex.
- **No `keytar`**: secrets live in `localStorage` via Zustand `persist` (see §12).

---

## 5. Module Analysis

### 5.1 Electron Shell

- **`electron/main.ts`**: Application entry. Creates `BrowserWindow` (`frame: false`), registers all 12 IPC modules, manages tray icon, owns `NotificationScheduler`, handles window controls (min/max/close + custom titlebar IPC).
- **`electron/preload.ts`**: Single `contextBridge.exposeInMainWorld('api', …)` call. Exposes a strongly-typed object mirroring the IPC surface. No `nodeIntegration` in renderer; `contextIsolation: true`.
- **`electron/sql.d.ts`**: Ambient type augmentation for `sql.js` to satisfy TS strict mode.

### 5.2 Database Layer

- **`db.ts`**: Owns the singleton `DatabaseWrapper` over `sql.js`. Loads `<userData>/junglans.db` on boot, applies pending migrations from `migrations/`, exposes `prepare()` returning a `StatementWrapper` whose `run()`/`all()`/`get()` mutate the in-memory DB and then `fs.writeFileSync` the entire WASM buffer to disk.
- **`schema.ts`**: TypeScript mirrors of the SQL tables. Used for type-safe result mapping.
- **`migrations/1_init.sql` … `5_milestones_dependencies.sql`**: Numbered, idempotent SQL. Applied in order on boot.

### 5.3 Services (called by IPC, never by renderer directly)

| Service | Responsibility |
|---|---|
| `ProjectManager.ts` | CRUD on projects + documents + dependencies |
| `ProjectAnalyzer.ts` | Aggregates file/LOC/health/tech-stack into a `ProjectAnalysis` bundle |
| `AnalysisService.ts` | HTTP health/SEO/tech-stack analysis of hosted URLs (fetch + regex, not Puppeteer) |
| `FileWalker.ts` | `.gitignore`-aware directory traversal with hashing & LOC counting |
| `AiService.ts` | Ollama streaming client |
| `GeminiService.ts` | Google Gemini streaming client |
| `ExportService.ts` | Markdown + Excel export |
| `ReportGenerator.ts` | Composes a prompt and calls `AiService`/`GeminiService`, streams chunks back to caller |
| `HealthService.ts` | Per-project health check, periodic SSL/cert validation |
| `GitHubService.ts` | Repo metadata + release/version fetch |
| `NotificationScheduler.ts` | Background loop: dispatches pending notifications, runs periodic checks |
| `ActivityLogger.ts` | Writes `activity_logs` rows, computes daily/weekly summaries |

### 5.4 IPC Layer (12 modules)

`project`, `db`, `web-analysis`, `github`, `ai`, `settings`, `window`, `activity`, `team`, `analytics`, `notification`, `gemini`, `timeline`, `explorer`. See §9 for the full channel list.

### 5.5 Renderer State (Zustand)

9 stores, most with `persist` middleware:
- `projectStore` — projects list, current project, loading flags
- `teamStore` — team members
- `activityStore` — date-ranged activity entries
- `notificationStore` — inbox + read state
- `settingsStore` — theme, AI engine choice, API keys (persisted to `localStorage` — see §12)
- `timelineStore` — milestones + dependency graph
- `analyticsStore` — derived metrics, chart data
- `explorerStore` — file tree + selected node
- `aiReportStore` — streaming chunks + final report

### 5.6 Renderer Components (8)

- `Layout` — shell with Sidebar + StatusBar + Outlet
- `Sidebar` — primary navigation
- `StatusBar` — DB status, last sync, active project
- `ProjectCard` — list/grid item
- `ToastContainer` — global toast dispatcher
- `AIReportViewer` — renders streaming markdown from `aiReportStore`
- `ConfirmDialog` — generic confirmation modal
- `MarkdownRenderer` — sanitized markdown with Mermaid blocks

### 5.7 Renderer Pages (9)

Full deep-dive in §6.63–§6.71.

---

## 6. Detailed File Documentation

This section documents every source file. Each subsection lists purpose, imports/exports, key functions, data flow, and known issues.

### 6.1 `electron/main.ts`

**Purpose**: Electron main process entry. Owns the application lifecycle, window creation, tray, and IPC registration.

**Key responsibilities**:
1. App `ready` → load `.env`, init DB, apply migrations, start `NotificationScheduler`.
2. Create `BrowserWindow` with `frame: false`, `webPreferences: { contextIsolation: true, nodeIntegration: false, preload }`.
3. Register all 12 IPC modules via `ipcMain.handle(...)`.
4. Register `window:*` IPC for custom titlebar (`minimize`, `maximize`, `close`, `toggleMaximize`, `isMaximized`).
5. Manage tray icon + context menu.
6. Handle `second-instance` lock and macOS activate.

**Known issues**:
- No `Menu.setApplicationMenu(null)` for Windows/Linux — system menu still appears on right-click in some cases.
- `flashFrame` exposed via IPC — minor (see §12).

### 6.2 `electron/preload.ts`

**Purpose**: Single `contextBridge` boundary. Exposes a typed `window.api` namespace to the renderer.

**Pattern**:
```ts
contextBridge.exposeInMainWorld('api', {
  project: { list: () => ipcRenderer.invoke('project:list'), … },
  ai:      { generate: (id, opts, cb) => … },
  …
});
```

**Key insight**: streaming IPC for AI reports uses `ipcRenderer.on('ai:chunk', …)` plus a callback registered in the channel arguments (so the renderer can correlate chunks to its own session ID).

### 6.3 `electron/sql.d.ts`

Ambient module declaration for `sql.js` to make `import initSqlJs from 'sql.js'` typecheck under TS strict mode. Minimal — only declares `initSqlJs`, `Database`, and `Statement` shapes consumed by the project.

### 6.4 `electron/database/db.ts`

**Purpose**: Singleton SQLite (WASM) wrapper.

**Key class**: `DatabaseWrapper`
- `private db: Database` — the in-memory WASM DB
- `private dbPath: string` — resolved `<userData>/junglans.db`
- `init()` — load WASM, read or create file, run migrations
- `prepare(sql: string)` — returns `StatementWrapper`
- `exec(sql: string)` — batched (still full-file write)
- `close()` — final flush

**`StatementWrapper`**:
- `run(...params)` → executes, then `this.db.export()` → `fs.writeFileSync(this.dbPath, buffer)`. **This happens on every write** — see §13.
- `all<T>(...params): T[]` → returns rows
- `get<T>(...params): T | undefined`

**Known issues**:
- ⚠ Full-DB write to disk per `run()` — no WAL, no batching, no debounce.
- ⚠ Synchronous `fs.writeFileSync` blocks the event loop on every write.
- ⚠ No prepared-statement caching — same SQL re-parsed on each call.

### 6.5 `electron/database/schema.ts`

TypeScript mirror of all 8 tables. Exported as const objects with `TableName`, `Columns`, and helper `col()` builder. Used by services to build dynamic SQL safely.

### 6.6–6.10 Migrations (`1_init.sql` … `5_milestones_dependencies.sql`)

Applied in lexicographic order on every boot. Each is idempotent (`CREATE TABLE IF NOT EXISTS` / `CREATE INDEX IF NOT EXISTS`).

| File | Adds |
|---|---|
| `1_init.sql` | `projects`, `project_documents`, `project_dependencies` + indexes |
| `2_team.sql` | `team_members` |
| `3_notifications.sql` | `notifications` + index on `scheduled_at, delivered` |
| `4_milestones.sql` | `milestones` |
| `5_milestones_dependencies.sql` | `milestone_dependencies` |

### 6.11 `electron/services/ProjectManager.ts`

**Purpose**: All project CRUD + cascading reads.

**Public methods**:
- `list(): Project[]` — ⚠ **N+1 bug**: 1 query for projects, then 1 query per project for documents.
- `get(id): Project | null`
- `create(input): Project`
- `update(id, patch): Project`
- `delete(id): void`
- `addDocument(projectId, doc): void`
- `listDependencies(projectId): DependencyEdge[]`

**Issues**:
- ⚠ `list()` N+1 — should `LEFT JOIN project_documents` or batch with `WHERE project_id IN (...)`.
- ⚠ `delete()` does not cascade to `project_documents` — orphan rows possible.

### 6.12 `electron/services/ProjectAnalyzer.ts`

**Purpose**: Composes a full `ProjectAnalysis` bundle (files, LOC, dead code, duplicates, tech stack, health).

**Pipeline**:
1. `FileWalker` → file list
2. Hash + LOC counters
3. `AnalysisService` (if `hosted_url`) → HTTP health
4. `GitHubService` (if `repo_url`) → repo metadata
5. Aggregate into `ProjectAnalysis` shape returned to renderer

### 6.13 `electron/services/AnalysisService.ts`

**Purpose**: HTTP health/SEO/tech-stack analyzer.

**Methods**:
- `analyze(url): Promise<AnalysisResult>`
- `checkHealth(url): Promise<HealthResult>`

**Approach**: `axios.get(url)` → regex on HTML for `<title>`, `<meta name="description">`, `<meta name="keywords">`, generator meta, headers via response headers. **No Puppeteer / no headless browser** (contradicts existing architecture doc).

**Issues**:
- ⚠ Won't detect JS-rendered SPAs (no headless browser).
- ⚠ No retry / exponential backoff.

### 6.14 `electron/services/FileWalker.ts`

**Purpose**: Traverse a project directory, apply `.gitignore` rules, compute hash + LOC.

**Public**:
- `walk(root: string, opts): Promise<FileEntry[]>`
- `hashFile(path: string): Promise<string>` (xxhash-style fast hash, not crypto)
- `countLOC(content, lang): number`

**Notes**:
- Honors `.gitignore`, `node_modules`, `dist`, `build` by default.
- Skips binary by extension allowlist.

### 6.15 `electron/services/AiService.ts`

**Purpose**: Local Ollama client (streaming).

**Pattern**:
- `generate(prompt, opts, onChunk): Promise<void>`
- Uses `fetch` against `http://localhost:11434/api/generate` with `stream: true`.
- Parses NDJSON line-by-line, invokes `onChunk(chunk)` for each token.

**Config**: model name, base URL from `settingsStore` (persisted).

### 6.16 `electron/services/GeminiService.ts`

**Purpose**: Google Gemini (cloud) client with streaming.

**Pattern**:
- Reads `GEMINI_API_KEY` from `process.env` (loaded by `dotenv` in `main.ts`).
- Uses `streamGenerateContent?alt=sse` endpoint.
- SSE parsing, invokes `onChunk` for each `text` delta.

**Issues**:
- 🔴 Key read from `process.env` only — never refreshed if user updates `.env` while app is running.
- 🔴 `process.env.GEMINI_API_KEY` is in the source tree (committed `.env`).

### 6.17 `electron/services/ExportService.ts`

**Purpose**: Excel + Markdown export.

**Methods**:
- `toExcel(rows, sheetName, path): Promise<void>` — uses `exceljs`
- `toMarkdown(bundle, path): Promise<void>` — composes full project bundle as MD

### 6.18 `electron/services/ReportGenerator.ts`

**Purpose**: Orchestrates AI report generation (Ollama or Gemini).

**Pipeline**:
1. Resolve AI engine from settings.
2. Build prompt (project metadata + analysis bundle).
3. Call `AiService.generate` or `GeminiService.generate`, streaming chunks.
4. Persist final report to `project_documents` (doc_type = 'ai_report').
5. Emit `ai:chunk` / `ai:done` IPC events.

### 6.19 `electron/services/HealthService.ts`

**Purpose**: Per-project health check + periodic SSL validation.

**Methods**:
- `checkProject(projectId): Promise<HealthResult>`
- `checkSSL(url): Promise<SSLResult>` (cert expiry)

**Used by**: `NotificationScheduler` on tick to push `notification:type=ssl_expiring`.

### 6.20 `electron/services/GitHubService.ts`

**Purpose**: GitHub repo metadata + releases.

**Methods**:
- `getMetadata(repoUrl): Promise<GitHubMetadata>` — uses unauthenticated API (60 req/h).
- `getLatestRelease(repoUrl): Promise<Release | null>`

**Issues**:
- ⚠ Uses public API only — no `GITHUB_TOKEN` integration. Rate-limited to 60 req/h per IP.
- ⚠ No conditional requests (`If-None-Match`) — wastes quota.

### 6.21 `electron/services/NotificationScheduler.ts`

**Purpose**: Background loop running every 60 s.

**On each tick**:
1. Read pending notifications.
2. For each, mark delivered, broadcast IPC, push to system tray + native toast.
3. Run periodic checks (SSL expiry, GitHub rate, project staleness).

**Lifecycle**: started in `main.ts` after DB init, stopped on `app.before-quit`.

### 6.22 `electron/services/ActivityLogger.ts`

**Purpose**: Write `activity_logs` and compute summaries.

**Methods**:
- `log(projectId, memberId, summary, hours, date): ActivityLog`
- `summary(range, projectId?): ActivitySummary[]` (powers Analytics page)

### 6.23–6.26 Service Tests (`__tests__/*.test.ts`)

Four Vitest spec files covering the high-value services. Coverage is shallow but exercises the public API. No coverage gates in `vitest.config.ts`.

### 6.27–6.40 IPC Handlers (14 files)

See §9 for the full channel table. Each file follows the same pattern:

```ts
export function register(db: DatabaseWrapper, …services): void {
  ipcMain.handle('module:action', async (_e, …args) => {
    return service.method(…args);
  });
  // streaming channels use ipcMain.on + webContents.send
}
```

### 6.41–6.50 Renderer Types (`src/types/*.ts`)

10 files defining the shared interfaces used by stores and components. Notable types:
- `Project`, `ProjectDocument`, `ProjectAnalysis`
- `ActivityLog`, `TeamMember`
- `Milestone`, `MilestoneDependency`
- `Notification`
- `AIReport`, `AIChunk`
- `GitHubMetadata`
- `IpcApi` — the full `window.api` shape consumed by the renderer for type safety.

### 6.51–6.59 Renderer Stores (`src/store/*.ts`)

9 Zustand stores. All follow the pattern:
```ts
export const useXStore = create<XState>()(
  persist(
    (set, get) => ({ …initial, actions }),
    { name: 'junglans-x' }
  )
);
```

**Persisted stores** (sensitive data on disk via `localStorage`):
- `settingsStore` — including API keys (see §12)
- `aiReportStore` — last report cache

### 6.60–6.67 Renderer Components (`src/components/*.tsx`)

- `Layout` — sidebar + outlet + statusbar
- `Sidebar` — nav with active route highlight
- `StatusBar` — DB status, last sync, AI engine
- `ProjectCard` — list item (used in Projects + Dashboard)
- `ToastContainer` — subscribes to notification store
- `AIReportViewer` — renders streaming chunks + Mermaid blocks
- `ConfirmDialog` — generic modal
- `MarkdownRenderer` — sanitized, supports code blocks

### 6.68 `src/pages/Dashboard.tsx`

Top-level overview: active project summary, recent activity, upcoming milestones, notification inbox, quick actions. Subscribes to `projectStore`, `activityStore`, `timelineStore`, `notificationStore`. Single source for the "what's happening now" view.

### 6.69 `src/pages/Projects.tsx`

Master list of projects with filter (status, tech stack), search, and a "New Project" modal. Bulk select supports Excel export. Uses `ProjectCard` in grid/list toggle.

### 6.70 `src/pages/ProjectDetail.tsx`

The single most complex page. Tabs:
1. **Overview** — metadata, hosted URL preview, GitHub metadata
2. **Files** — Explorer-style tree (delegates to Explorer page state)
3. **Analysis** — charts: LOC, dead code, duplicates, tech stack pie
4. **Health** — HTTP/SSL/SEO scores
5. **AI Report** — button to trigger `ReportGenerator`, streams into `AIReportViewer`
6. **Documents** — markdown notes (CRUD)
7. **Activity** — per-project timesheet
8. **Milestones** — mini timeline

### 6.71 `src/pages/Activity.tsx`

Per-team-member timesheet. Date range filter, project filter, "Add Entry" form, Excel export.

### 6.72 `src/pages/Team.tsx`

CRUD on team members. Simple list + form.

### 6.73 `src/pages/Analytics.tsx`

Aggregate metrics across all projects: total LOC, active projects, hours logged (week/month), tech-stack distribution (Recharts pie), activity heatmap. "Export to Excel" creates a multi-sheet workbook (one sheet per chart).

### 6.74 `src/pages/Timeline.tsx`

Gantt view of milestones with dependency arrows. Drag to reschedule. Add/remove dependencies. Uses `timelineStore`.

### 6.75 `src/pages/Explorer.tsx`

File tree of a selected project. Lazy-loads contents on click. Hash + LOC badges. "Scan for issues" runs `ProjectAnalyzer` and surfaces dead code / duplicates inline.

### 6.76 `src/pages/Settings.tsx`

Tabs:
1. **General** — theme, startup
2. **AI** — engine (Ollama / Gemini), model name, base URL, API key (persisted to `localStorage` — see §12)
3. **GitHub** — username (no token field — see §13)
4. **Notifications** — enable/disable scheduler, quiet hours
5. **Database** — show path, "Open data folder" button, "Backup now"

### 6.77–6.85 Config & Root Files

- **`package.json`** — `project-manager` v1.0.0, MIT, scripts: `dev`, `build`, `lint`, `test`, `package`
- **`tsconfig.json` + `tsconfig.node.json`** — strict mode on, path alias `@/*` → `src/*`
- **`vite.config.ts`** — renderer bundler
- **`tailwind.config.js` + `postcss.config.js`** — CSS pipeline
- **`vitest.config.ts`** — no coverage thresholds
- **`electron-builder.yml`** — `appId: com.manosakthi.junglans`, `publish: github`, `electron-updater` configured
- **`eslint.config.mjs` + `.eslintrc.cjs`** — currently 288 warnings
- **`electron.d.ts`** — global `window.api` type for renderer
- **`index.html`** — Vite entry
- **`analyze.js`** — Vite bundle analyzer wrapper
- **`.env`** — ⚠ committed with `GEMINI_API_KEY`
- **`.gitignore`** — does NOT include `.env`
- **`fix-*.js`** (×9) — historical refactor scripts (see §2.1)

---

## 7. Function & Class Reference

Alphabetical index. Format: `file:line — function/class — brief`.

| File:Line | Symbol | Purpose |
|---|---|---|
| `electron/main.ts` | `createWindow()` | Build `BrowserWindow` with `frame: false` |
| `electron/main.ts` | `registerIpc(db)` | Wire all 12 IPC modules |
| `electron/main.ts` | `setupTray()` | Tray icon + context menu |
| `electron/database/db.ts` | `class DatabaseWrapper` | sql.js wrapper, full-file write |
| `electron/database/db.ts` | `DatabaseWrapper.init()` | Load WASM, run migrations |
| `electron/database/db.ts` | `DatabaseWrapper.prepare(sql)` | Return `StatementWrapper` |
| `electron/database/db.ts` | `class StatementWrapper` | `run`/`all`/`get` with auto-flush |
| `electron/services/ProjectManager.ts` | `list()` | ⚠ N+1: projects + N×documents |
| `electron/services/ProjectManager.ts` | `get(id)` | Single project |
| `electron/services/ProjectManager.ts` | `create(input)` | Insert project |
| `electron/services/ProjectManager.ts` | `update(id, patch)` | Update project |
| `electron/services/ProjectManager.ts` | `delete(id)` | ⚠ no cascade |
| `electron/services/ProjectManager.ts` | `addDocument(projectId, doc)` | Insert document |
| `electron/services/ProjectManager.ts` | `listDependencies(projectId)` | Dependency edges |
| `electron/services/ProjectAnalyzer.ts` | `analyze(projectId)` | Build full `ProjectAnalysis` |
| `electron/services/AnalysisService.ts` | `analyze(url)` | HTTP health/SEO/tech-stack |
| `electron/services/AnalysisService.ts` | `checkHealth(url)` | Health score only |
| `electron/services/FileWalker.ts` | `walk(root, opts)` | `.gitignore`-aware traversal |
| `electron/services/FileWalker.ts` | `hashFile(path)` | Fast hash |
| `electron/services/FileWalker.ts` | `countLOC(content, lang)` | LOC by language |
| `electron/services/AiService.ts` | `generate(prompt, opts, onChunk)` | Ollama streaming |
| `electron/services/GeminiService.ts` | `generate(prompt, opts, onChunk)` | Gemini SSE streaming |
| `electron/services/ExportService.ts` | `toExcel(rows, sheet, path)` | Excel export |
| `electron/services/ExportService.ts` | `toMarkdown(bundle, path)` | MD export |
| `electron/services/ReportGenerator.ts` | `generateReport(projectId, opts)` | Orchestrate AI + persist |
| `electron/services/HealthService.ts` | `checkProject(id)` | Health check |
| `electron/services/HealthService.ts` | `checkSSL(url)` | Cert expiry |
| `electron/services/GitHubService.ts` | `getMetadata(url)` | Repo metadata |
| `electron/services/GitHubService.ts` | `getLatestRelease(url)` | Latest release |
| `electron/services/NotificationScheduler.ts` | `start()` | Begin 60 s tick |
| `electron/services/NotificationScheduler.ts` | `stop()` | End tick |
| `electron/services/NotificationScheduler.ts` | `tick()` | Process pending + run checks |
| `electron/services/ActivityLogger.ts` | `log(...)` | Insert activity |
| `electron/services/ActivityLogger.ts` | `summary(range, projectId?)` | Aggregate |

Renderer-side state and components are intentionally not listed exhaustively — they map 1:1 to the files documented in §6.41–§6.76.

---

## 8. Database Documentation

### 8.1 Tables (8)

| Table | PK | FKs | Indexes |
|---|---|---|---|
| `projects` | `id` | — | `idx_projects_status`, `idx_projects_name` |
| `project_documents` | `id` | `project_id` → projects | `idx_pd_project` |
| `project_dependencies` | `id` | `source_id`, `target_id` → projects | `idx_pd_source`, `idx_pd_target` |
| `team_members` | `id` | — | `idx_tm_email` (unique) |
| `activity_logs` | `id` | `project_id`, `team_member_id` | `idx_al_date`, `idx_al_project_date` |
| `notifications` | `id` | `project_id` | `idx_n_sched_delivered` |
| `milestones` | `id` | `project_id` | `idx_m_project_due` |
| `milestone_dependencies` | `id` | `milestone_id`, `depends_on_id` | `idx_md_milestone`, `idx_md_depends_on` |

### 8.2 Schema (inferred)

```sql
CREATE TABLE projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT,
  repo_url TEXT,
  hosted_url TEXT,
  status TEXT DEFAULT 'active',
  tech_stack TEXT,                 -- JSON-encoded string[]
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE project_documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  doc_type TEXT NOT NULL,          -- 'note' | 'ai_report' | 'spec'
  content TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE project_dependencies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  target_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE
);
CREATE TABLE team_members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT UNIQUE,
  role TEXT
);
CREATE TABLE activity_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER REFERENCES projects(id) ON DELETE SET NULL,
  team_member_id INTEGER REFERENCES team_members(id) ON DELETE SET NULL,
  summary TEXT NOT NULL,
  hours REAL NOT NULL DEFAULT 0,
  log_date TEXT NOT NULL           -- YYYY-MM-DD
);
CREATE TABLE notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
  type TEXT NOT NULL,              -- 'reminder' | 'ssl_expiring' | 'github_release' | 'stale'
  message TEXT NOT NULL,
  scheduled_at TEXT NOT NULL,
  delivered INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE milestones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  due_date TEXT,
  status TEXT DEFAULT 'planned'    -- 'planned' | 'in_progress' | 'done'
);
CREATE TABLE milestone_dependencies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  milestone_id INTEGER NOT NULL REFERENCES milestones(id) ON DELETE CASCADE,
  depends_on_id INTEGER NOT NULL REFERENCES milestones(id) ON DELETE CASCADE
);
```

### 8.3 Sample Queries

```sql
-- All active projects
SELECT * FROM projects WHERE status = 'active' ORDER BY updated_at DESC;

-- Hours per project last 30 days
SELECT p.name, SUM(a.hours) AS total
FROM activity_logs a JOIN projects p ON p.id = a.project_id
WHERE a.log_date >= date('now', '-30 days')
GROUP BY p.id ORDER BY total DESC;

-- Pending notifications
SELECT * FROM notifications WHERE delivered = 0 AND scheduled_at <= datetime('now');

-- Milestone chain
SELECT m.title, md.depends_on_id
FROM milestones m
LEFT JOIN milestone_dependencies md ON md.milestone_id = m.id
WHERE m.project_id = ?;
```

---

## 9. API Documentation

All IPC channels follow the convention `module:action`. Streaming channels pair `module:action` (invoke) with `module:chunk` / `module:done` (events).

### 9.1 `project:*` (`electron/ipc/project.ts`)

| Channel | Direction | Payload | Returns |
|---|---|---|---|
| `project:list` | invoke | — | `Project[]` |
| `project:get` | invoke | `id: number` | `Project \| null` |
| `project:create` | invoke | `ProjectInput` | `Project` |
| `project:update` | invoke | `{id, patch}` | `Project` |
| `project:delete` | invoke | `id: number` | `void` |
| `project:addDocument` | invoke | `{projectId, doc}` | `void` |
| `project:listDependencies` | invoke | `projectId` | `DependencyEdge[]` |

### 9.2 `db:*` (`electron/ipc/db.ts`)

| Channel | Payload | Returns |
|---|---|---|
| `db:status` | — | `{path, size, lastMigration}` |
| `db:backup` | `path: string` | `void` |
| `db:openFolder` | — | `void` (opens OS file explorer) |

### 9.3 `web-analysis:*` (`electron/ipc/web-analysis.ts`)

| Channel | Payload | Returns |
|---|---|---|
| `web-analysis:analyze` | `url: string` | `AnalysisResult` |
| `web-analysis:health` | `url: string` | `HealthResult` |

### 9.4 `github:*` (`electron/ipc/github.ts`)

| Channel | Payload | Returns |
|---|---|---|
| `github:metadata` | `repoUrl: string` | `GitHubMetadata` |
| `github:latestRelease` | `repoUrl: string` | `Release \| null` |

### 9.5 `ai:*` (`electron/ipc/ai.ts`) — Ollama

| Channel | Direction | Payload |
|---|---|---|
| `ai:generate` | invoke → starts stream | `{projectId, prompt, sessionId}` |
| `ai:chunk` | event from main | `{sessionId, chunk}` |
| `ai:done` | event from main | `{sessionId, reportId}` |
| `ai:error` | event from main | `{sessionId, message}` |

### 9.6 `gemini:*` (`electron/ipc/gemini.ts`)

| Channel | Direction | Payload |
|---|---|---|
| `gemini:generate` | invoke → starts stream | `{projectId, prompt, sessionId}` |
| `gemini:chunk` | event from main | `{sessionId, chunk}` |
| `gemini:done` | event from main | `{sessionId, reportId}` |

### 9.7 `settings:*` (`electron/ipc/settings.ts`)

| Channel | Payload | Returns |
|---|---|---|
| `settings:get` | `key: string` | `unknown` |
| `settings:set` | `{key, value}` | `void` |
| `settings:all` | — | `Record<string, unknown>` |

### 9.8 `window:*` (`electron/ipc/window.ts`)

| Channel | Payload | Returns |
|---|---|---|
| `window:minimize` | — | `void` |
| `window:maximize` | — | `void` |
| `window:unmaximize` | — | `void` |
| `window:close` | — | `void` |
| `window:isMaximized` | — | `boolean` |
| `window:flash` | `boolean` | `void` |
| `window:setBadgeCount` | `n: number` | `void` |

### 9.9 `activity:*` (`electron/ipc/activity.ts`)

| Channel | Payload | Returns |
|---|---|---|
| `activity:log` | `ActivityLogInput` | `ActivityLog` |
| `activity:list` | `{from, to, projectId?}` | `ActivityLog[]` |
| `activity:summary` | `{from, to, projectId?}` | `ActivitySummary[]` |
| `activity:export` | `{from, to, path}` | `void` |

### 9.10 `team:*` (`electron/ipc/team.ts`)

| Channel | Payload | Returns |
|---|---|---|
| `team:list` | — | `TeamMember[]` |
| `team:create` | `TeamMemberInput` | `TeamMember` |
| `team:update` | `{id, patch}` | `TeamMember` |
| `team:delete` | `id: number` | `void` |

### 9.11 `analytics:*` (`electron/ipc/analytics.ts`)

| Channel | Payload | Returns |
|---|---|---|
| `analytics:overview` | — | `AnalyticsOverview` |
| `analytics:export` | `path: string` | `void` (multi-sheet Excel) |

### 9.12 `notification:*` (`electron/ipc/notification.ts`)

| Channel | Direction | Payload |
|---|---|---|
| `notification:list` | invoke | — | `Notification[]` |
| `notification:markRead` | invoke | `id: number` | `void` |
| `notification:new` | event | `Notification` |
| `notification:scheduler:start` | invoke | — | `void` |
| `notification:scheduler:stop` | invoke | — | `void` |

### 9.13 `timeline:*` (`electron/ipc/timeline.ts`)

| Channel | Payload | Returns |
|---|---|---|
| `timeline:list` | `projectId: number` | `Milestone[]` |
| `timeline:create` | `MilestoneInput` | `Milestone` |
| `timeline:update` | `{id, patch}` | `Milestone` |
| `timeline:delete` | `id: number` | `void` |
| `timeline:addDependency` | `{milestoneId, dependsOnId}` | `void` |
| `timeline:removeDependency` | `{milestoneId, dependsOnId}` | `void` |

### 9.14 `explorer:*` (`electron/ipc/explorer.ts`)

| Channel | Payload | Returns |
|---|---|---|
| `explorer:scan` | `{projectId, root}` | `FileEntry[]` |
| `explorer:hash` | `path: string` | `string` |
| `explorer:loc` | `{path, lang}` | `number` |

---

## 10. Data Flow Analysis

### 10.1 Project Create

```mermaid
sequenceDiagram
    participant UI as Projects.tsx
    participant Bridge as window.api
    participant IPC as project:create
    participant PM as ProjectManager
    participant DB as sql.js

    UI->>Bridge: project.create(input)
    Bridge->>IPC: invoke('project:create', input)
    IPC->>PM: create(input)
    PM->>DB: INSERT INTO projects …
    DB-->>PM: lastInsertRowid
    PM->>DB: export() + fs.writeFileSync
    PM-->>IPC: Project
    IPC-->>Bridge: result
    Bridge-->>UI: Project
    UI->>UI: projectStore.add(project)
```

### 10.2 AI Report Generation (Gemini)

```mermaid
sequenceDiagram
    participant UI as ProjectDetail.tsx
    participant Store as aiReportStore
    participant Bridge as window.api
    participant IPC as gemini:generate
    participant RG as ReportGenerator
    participant GS as GeminiService
    participant Gemini as Google Gemini

    UI->>Store: startSession(projectId)
    UI->>Bridge: gemini.generate({projectId, prompt, sessionId})
    Bridge->>IPC: invoke('gemini:generate', …)
    IPC->>RG: generateReport(projectId, {sessionId})
    RG->>GS: generate(prompt, {sessionId}, onChunk)
    GS->>Gemini: POST streamGenerateContent
    loop SSE chunks
        Gemini-->>GS: data: {text: "…"}
        GS->>RG: onChunk({sessionId, chunk})
        RG->>IPC: webContents.send('gemini:chunk', …)
        IPC-->>Bridge: emit
        Bridge->>Store: appendChunk(chunk)
        Store-->>UI: re-render AIReportViewer
    end
    GS-->>RG: done
    RG->>DB: INSERT INTO project_documents …
    RG->>IPC: webContents.send('gemini:done', {sessionId, reportId})
    IPC-->>Bridge: emit
    Bridge->>Store: finalize()
```

### 10.3 Health Check

```mermaid
sequenceDiagram
    participant Sched as NotificationScheduler
    participant HS as HealthService
    participant Net as axios
    participant DB as sql.js
    participant UI as Renderer

    Sched->>HS: checkProject(projectId)
    HS->>Net: GET hosted_url
    Net-->>HS: response + headers
    HS->>HS: parse cert, status, headers
    alt cert < 14d or status >= 500
        HS->>DB: INSERT INTO notifications
        Sched->>UI: broadcast notification:new
    end
```

### 10.4 Activity Log → Analytics Export

```mermaid
sequenceDiagram
    participant UI as Activity.tsx
    participant AL as ActivityLogger
    participant DB as sql.js
    participant EX as ExportService
    UI->>AL: log(projectId, memberId, summary, hours, date)
    AL->>DB: INSERT INTO activity_logs
    UI->>AL: summary({from, to})
    AL->>DB: SELECT … GROUP BY
    AL-->>UI: ActivitySummary[]
    UI->>EX: toExcel(rows, 'Activity', path)
    EX->>EX: exceljs.writeFile
```

---

## 11. Execution Flow

### 11.1 Cold start

1. `npm run dev` → `electron-vite dev` (or equivalent) starts Vite for renderer and `tsc` watcher for main.
2. Vite serves `index.html` on `http://localhost:5173` (or file:// in production).
3. Electron `app.whenReady()` fires.
4. `main.ts`:
   - `require('dotenv').config()` → loads `.env` (⚠ committed file).
   - `DatabaseWrapper.init()` → loads `sql.js`, reads/creates `<userData>/junglans.db`, runs migrations.
   - `registerIpc(db)` → all 14 IPC modules registered.
   - `setupTray()` → tray icon + menu.
   - `NotificationScheduler.start()` → 60 s tick.
   - `createWindow()` → `BrowserWindow` with `frame: false`, `preload`.
5. Renderer loads, `App.tsx` mounts, router picks initial route (Dashboard).
6. Stores hydrate from `localStorage` (Zustand `persist`).
7. Stores call `window.api.*` to fetch initial data (e.g. `projectStore.loadAll()` → `project:list`).

### 11.2 Steady state

- User navigates → router updates → page subscribes to relevant store.
- Store actions call IPC → services → DB → return → store updates → React re-renders.
- Every 60 s `NotificationScheduler` ticks (see §3.4).

### 11.3 Shutdown

- `app.before-quit` → `NotificationScheduler.stop()` → final `db.close()` → `fs.writeFileSync` of WASM buffer.
- All `BrowserWindow`s closed → `app.quit()`.

---

## 12. Security Review

### 12.1 Critical

| ID | Issue | Risk | Fix |
|---|---|---|---|
| **S1** | `.env` is committed to the repo and contains a real-looking `GEMINI_API_KEY` (`AQ.Ab8R…[REDACTED]`). Anyone with repo access can use or exhaust the key. | **CRITICAL** | (1) Rotate the key in Google AI Studio. (2) Add `.env` to `.gitignore`. (3) Move secrets to OS keychain (`keytar`) or encrypted store. (4) Purge from git history (`git filter-repo`). |
| **S2** | `process.env.GEMINI_API_KEY` is read once at startup; users have no way to update it without restarting. | Medium | Re-read on each `gemini:generate` call, or watch the file. |

### 12.2 High

| ID | Issue | Risk | Fix |
|---|---|---|---|
| **S3** | `settingsStore` persists API keys (GitHub, Gemini) to `localStorage` via Zustand `persist`. Local disk readable by any process under the user account. | High | Use Electron `safeStorage` or `keytar`. |
| **S4** | IPC exposes `window:flash` (calls `BrowserWindow.flashFrame`) and `window:setBadgeCount` to the renderer. A compromised renderer can flash the window or set the dock badge. | Low–Medium | Gate behind an allowlist or remove. |
| **S5** | No CSP set on the renderer. Default Vite dev server is permissive. | Medium | Add a strict CSP via session `webRequest.onHeadersReceived`. |

### 12.3 Medium

| ID | Issue | Risk | Fix |
|---|---|---|---|
| **S6** | `AnalysisService` makes outbound HTTP to user-supplied URLs without SSRF guard. A malicious `hosted_url` pointing to `http://169.254.169.254/…` (cloud metadata) could leak. | Medium | Validate URL scheme (`https` only) and block private IP ranges. |
| **S7** | `FileWalker` reads any path passed in. `explorer:scan` accepts an arbitrary `root` from the renderer. | Medium | Restrict to paths inside the project workspace. |
| **S8** | No URL validation on `repo_url` / `hosted_url` input. Stored and used to make outbound requests. | Low | Validate with `URL` constructor + allowlist. |

### 12.4 Low

| ID | Issue | Fix |
|---|---|---|
| **S9** | `ipcMain.handle` is the right pattern (sync return, no `send` from main) — good. | — |
| **S10** | `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true` (if set) are correct. | Confirm in `webPreferences`. |

---

## 13. Performance Review

### 13.1 Database

| ID | Issue | Impact | Fix |
|---|---|---|---|
| **P1** | `db.ts` calls `db.export()` + `fs.writeFileSync` after **every** `run()`. A single transaction of 100 inserts = 100 full DB writes. | High on bulk ops | Batch with `db.exec()` inside a "transaction" wrapper; flush once at end. Or migrate to `better-sqlite3` (native) with WAL. |
| **P2** | No prepared-statement cache. Same SQL re-parsed. | Medium | Cache by SQL string. |
| **P3** | No indexes on common query paths beyond the migrations. `activity_logs` only has `(date)` and `(project_id, date)`; `WHERE team_member_id = ?` is a full scan. | Medium | Add `idx_al_member_date`. |

### 13.2 Services

| ID | Issue | Impact | Fix |
|---|---|---|---|
| **P4** | `ProjectManager.list()` does 1 + N queries (N+1). 100 projects = 101 SQL roundtrips. | High for large registries | `LEFT JOIN project_documents` or batch `WHERE project_id IN (?, ?, …)`. |
| **P5** | `GitHubService.getMetadata` has no `If-None-Match` / `ETag` handling. 60 req/h budget exhausted quickly. | Medium | Conditional requests, persist `ETag` per repo. |
| **P6** | `FileWalker` is sync (uses `fs.readFileSync` for hashing). Large projects block the event loop. | Medium | Use `worker_threads` or stream + async hash. |
| **P7** | `AnalysisService.analyze` has no concurrency limit. Scanning 50 URLs serially = 50× RTT. | Medium | Bounded `Promise.all` with semaphore. |

### 13.3 Renderer

| ID | Issue | Impact | Fix |
|---|---|---|---|
| **P8** | Zustand `persist` hydrates synchronously; large persisted stores (e.g. AI report history) block first paint. | Low–Medium | Use `createJSONStorage` with async, or move large blobs to IndexedDB. |
| **P9** | `ProjectDetail.tsx` tabs mount all 8 tab components eagerly. Heavy (Explorer + AI tabs) waste memory. | Low | Lazy-mount with `React.lazy` or keep-alive toggle. |
| **P10** | `recharts` re-renders on every store update. No memoization. | Low | `React.memo` on chart leaves; subscribe to narrow selectors. |

---

## 14. Missing Documentation

### 14.1 Code-level

- **288 ESLint warnings** (mostly `no-explicit-any`) remain across renderer + services. Concrete examples:
  - `AiService.ts` casts `chunk` as `any` in NDJSON parsing.
  - `GeminiService.ts` SSE parser uses `any` for raw event objects.
  - `GitHubService.ts` returns `GitHubMetadata` typed as `any` in error branches.
  - All `projectStore`, `teamStore`, etc. action `catch` blocks use `error: any`.
- **9 historical `fix-*.js` scripts** in repo root with no README explaining what they did, in what order, or whether they should be re-run.
- **`GEMINI_API_KEY` env var** not documented in any README.
- **`GITHUB_TOKEN`** env var: Settings page has no field, but the env var name suggests it was once planned.
- **`OLLAMA_BASE_URL`** env var undocumented (defaults to `http://localhost:11434`).
- **`NOTIFICATION_TICK_MS`** env var undocumented.
- **`MermaidRenderer` MRO**: `AIReportViewer` defers to `MarkdownRenderer` for Mermaid blocks, but the renderer swap is in `MarkdownRenderer`; not documented.

### 14.2 Test coverage

- Only 4 of 12 services have tests. Untested: `ProjectManager`, `AiService`, `GeminiService`, `ExportService`, `HealthService`, `GitHubService`, `NotificationScheduler`, `ActivityLogger`.
- 0 IPC tests (no `ipcMain` mock harness).
- 0 renderer tests (no `@testing-library/react` in deps).

### 14.3 Operational

- No `CHANGELOG.md`.
- No `LICENSE` file in repo (MIT declared in `package.json` only).
- No `CONTRIBUTING.md`.
- No `.github/workflows/`.
- No `Dockerfile` (not strictly needed for an Electron app, but no reproducible build script either).

---

## 15. Improvement Suggestions

### 15.1 Top-3 (must-do)

1. **Rotate the leaked `GEMINI_API_KEY`** + add `.env` to `.gitignore` + purge from git history.
2. **Refactor `db.ts`** to batch writes (introduce a `db.execBatch()` / explicit `flush()` path) and enable WAL mode. Migrate to `better-sqlite3` if the team accepts the native rebuild.
3. **Replace `no-explicit-any` casts** in renderer with concrete interfaces (`GitHubMetadata`, `HealthResult`, `AIChunk`, `SSEEvent`). Drops 200+ lint warnings in one pass.

### 15.2 High-value

4. **Fix `ProjectManager.list()` N+1** (one join or batched `IN (...)`).
5. **Move `fix-*.js` to `scripts/`** (or delete) and document them in `scripts/README.md`.
6. **Add a `keytar`-based secret store** for API keys; remove `localStorage` persistence for sensitive fields.
7. **Add `GITHUB_TOKEN` support** to `GitHubService` + a Settings field. With a token, rate limit jumps to 5,000 req/h.
8. **Set a strict CSP** on the renderer.
9. **Add IPC test harness** (`@electron Mocha` or a lightweight mock of `ipcMain`).
10. **Lazy-mount ProjectDetail tabs**.

### 15.3 Dependency / tooling

11. **Upgrade plan**:
    - `electron` → latest stable (security patches)
    - `react` 18 → 19 (when stable for Electron 30+)
    - `mermaid` 10 → 11 (smaller bundle)
    - `zustand` 4 → 5 (smaller, better TS)
12. **Add `prettier`** as a pre-commit hook (currently has the dep but no `lint-staged` config).
13. **Add coverage thresholds** to `vitest.config.ts` (`lines: 60`, `functions: 50`).
14. **Add `electron-updater`** publish config in `electron-builder.yml` (`provider: github`, `owner/repo`) — the file lists the dep but `publish: github` only, no `owner`/`repo` filled in.
15. **Add `CHANGELOG.md` + `LICENSE` + `CONTRIBUTING.md`**.

### 15.4 Product

16. **Webhooks** for GitHub (push events) to auto-log activity.
17. **Markdown templates** for project reports (parameterized by tech stack).
18. **Plugin system** for analyzers (so users can add their own health checks).
19. **Multi-window support** (currently single window only).
20. **Localization** (i18n) — currently English only.

---

## 16. Developer Onboarding Guide

### 16.1 Prerequisites

- Node.js ≥ 20.x
- npm ≥ 10
- Git
- (Optional) Ollama installed locally with at least one model pulled (`ollama pull llama3.2`)

### 16.2 First-time setup

```bash
git clone <repo>
cd PROJECT_MANAGEMENT
npm install
cp .env.example .env   # if .env.example exists; otherwise create .env
# Edit .env: GEMINI_API_KEY=... (get from Google AI Studio)
# Optional: GITHUB_TOKEN=... (get from GitHub Settings → Developer → PAT)
npm run dev
```

### 16.3 Common scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Start Vite + Electron in dev mode (HMR) |
| `npm run build` | Type-check + bundle main, preload, renderer |
| `npm run lint` | ESLint (expect 288 warnings; CI should treat as error) |
| `npm run test` | Vitest (services only) |
| `npm run package` | Build distributables via `electron-builder` |

### 16.4 Common gotchas

- **"./node_modules/sql.js/dist/sql-wasm.wasm not found"** — `sql.js` is loaded as a binary asset; ensure `node_modules/sql.js/dist/` is present. If you used `pnpm`, you may need `public/` symlink.
- **"Database is locked"** — `db.ts` is a singleton; if two Electron windows are opened, the second one reinitializes the wrapper and races the first. Always use the single-window model.
- **"GEMINI_API_KEY is undefined"** — `.env` not loaded. Check `dotenv.config()` is called before `GeminiService` is constructed.
- **GitHub 403 rate limit** — set `GITHUB_TOKEN` in `.env` (after the keytar migration; for now, in `process.env`).
- **AI streaming hangs** — `sessionId` mismatch between renderer and main. The renderer must pass the same `sessionId` it sent in `invoke()` when subscribing to `*:chunk`.

### 16.5 Where to start reading

1. `electron/main.ts` (entry)
2. `electron/preload.ts` (IPC surface)
3. `electron/database/db.ts` (DB)
4. `electron/services/ProjectManager.ts` (canonical CRUD)
5. `src/App.tsx` + `src/main.tsx` (renderer entry)
6. `src/store/projectStore.ts` (canonical store pattern)

---

## 17. Conclusion

### 17.1 Maturity rating

**Production-ready with caveats.** The application has a solid architecture (Electron + sql.js + Zustand), a clean IPC boundary, sensible service separation, and a working feature set (projects, activity, AI reports, timeline, explorer, analytics). The codebase is small enough (~55 files) to be auditable in an afternoon, which is a strength.

### 17.2 Top-3 priorities

1. **Security**: rotate the leaked `GEMINI_API_KEY` and add `.env` to `.gitignore` **before the next commit**.
2. **Performance**: batch DB writes in `db.ts` to remove the per-`run()` full-file write; fix the `ProjectManager.list()` N+1.
3. **Type safety**: replace the remaining `no-explicit-any` casts in renderer + services to drop the 288 lint warnings and unlock stricter CI gates.

### 17.3 Long-term

If the app grows beyond a personal tool, the next architectural step is to migrate from `sql.js` to `better-sqlite3` (or `node:sqlite` in Node 22+). That single change unlocks WAL, transactions, and a 10–100× throughput improvement on the hot path (bulk inserts from `ActivityLogger`, `FileWalker` aggregation, etc.). Combined with the keytar migration for secrets and a CSP, the app would be ready for a v1.1 public release.

---

*End of report.*
