# Project Management Desktop Application — Full Architecture

> **Version:** 1.0.0
> **Last Updated:** 2025
> **Type:** Desktop Application (Electron + React)
> **Author:** Manosakthi

---

## Table of Contents

1. [Overview](#1-overview)
2. [Tech Stack](#2-tech-stack)
3. [System Architecture](#3-system-architecture)
4. [Application Modules](#4-application-modules)
   - 4.1 [Project Registry Module](#41-project-registry-module)
   - 4.2 [GitHub Integration Module](#42-github-integration-module)
   - 4.3 [Web Health & Analysis Module](#43-web-health--analysis-module)
   - 4.4 [Ollama AI Report Module](#44-ollama-ai-report-module)
   - 4.5 [Report & Markdown Generator Module](#45-report--markdown-generator-module)
5. [Data Flow](#5-data-flow)
6. [Directory Structure](#6-directory-structure)
7. [Database Schema](#7-database-schema)
8. [API Contracts](#8-api-contracts)
   - 8.1 [GitHub API](#81-github-api)
   - 8.2 [Ollama Local API](#82-ollama-local-api)
   - 8.3 [Web Health Check API](#83-web-health-check-api)
9. [Feature Specifications](#9-feature-specifications)
   - 9.1 [Project Registration](#91-project-registration)
   - 9.2 [Document Management](#92-document-management)
   - 9.3 [GitHub Repository Linking](#93-github-repository-linking)
   - 9.4 [Hosting Detection](#94-hosting-detection)
   - 9.5 [Web Health Check](#95-web-health-check)
   - 9.6 [Webpage Analysis](#96-webpage-analysis)
   - 9.7 [Ollama File Reading & Report Generation](#97-ollama-file-reading--report-generation)
   - 9.8 [Markdown & Architecture Export](#98-markdown--architecture-export)
10. [UI/UX Flow](#10-uiux-flow)
11. [Security Considerations](#11-security-considerations)
12. [Deployment & Packaging](#12-deployment--packaging)
13. [Future Roadmap](#13-future-roadmap)
14. [Setup & Installation](#14-setup--installation)
15. [Development Guide](#15-development-guide)
16. [Environment Configuration](#16-environment-configuration)
17. [Key Design Decisions](#17-key-design-decisions)
18. [Known Issues & TODOs](#18-known-issues--todos)
19. [Final Architecture Diagram (Mermaid)](#19-final-architecture-diagram-mermaid)
20. [Tech Stack Summary Table](#20-tech-stack-summary-table)

---

## 1. Overview

The **Project Management Desktop Application** is a local-first Electron-based desktop tool designed for developers and students to catalog, analyze, and document their software projects. It provides:

- A **central registry** of projects with metadata (name, folder path, type, documents).
- **GitHub integration** to detect repository links, push status, and hosting information.
- **Web health monitoring** for hosted web applications (uptime, performance, SSL, response codes).
- **Webpage analysis** including tech stack detection, SEO, and performance metrics.
- **Ollama-powered AI report generation** — if no document/report exists for a project, Ollama reads the project files and auto-generates a structured markdown report.
- **Architecture & tech stack export** to downloadable `.md` files.

---

## 2. Tech Stack

### Frontend (Renderer Process)

| Layer | Technology | Purpose |
|---|---|---|
| Framework | **React 18** | UI component tree |
| Language | **TypeScript** | Type-safe development |
| State Management | **Zustand** | Lightweight global state |
| UI Components | **shadcn/ui + Radix UI** | Accessible component primitives |
| Styling | **Tailwind CSS** | Utility-first CSS |
| Icons | **Lucide React** | SVG icon set |
| Charts | **Recharts** | Health & performance visualizations |
| Markdown Renderer | **react-markdown + remark-gfm** | Render AI-generated reports |
| File Dialog | **Electron Dialog API** | Native folder/file picker |

### Backend (Main Process)

| Layer | Technology | Purpose |
|---|---|---|
| Runtime | **Electron 29** | Desktop shell, Node.js main process |
| IPC Bridge | **Electron IPC (ipcMain/ipcRenderer)** | Renderer ↔ Main communication |
| HTTP Client | **Axios** | GitHub API, health check requests |
| Local Database | **SQLite via better-sqlite3** | Persistent project metadata storage |
| File System | **Node.js `fs` module** | Read project files, walk directories |
| Markdown Generator | **gray-matter + unified** | Parse/generate `.md` files |
| AI Engine | **Ollama (local LLM)** | File reading and report generation |
| Web Analysis | **Puppeteer (headless Chromium)** | Crawl and analyze web pages |
| Tech Stack Detection | **Wappalyzer-core** | Identify frameworks/libraries from URLs |

### Infrastructure

| Layer | Technology | Purpose |
|---|---|---|
| Packaging | **Electron Builder** | Build `.exe`, `.dmg`, `.AppImage` |
| Auto Update | **electron-updater** | OTA updates from GitHub Releases |
| Logging | **electron-log** | File-based logging in production |
| Environment Config | **dotenv** | API keys and settings |

---

## 3. System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                     ELECTRON DESKTOP APP                            │
│                                                                     │
│  ┌───────────────────────────────────────────────────────────────┐  │
│  │                  RENDERER PROCESS (React UI)                  │  │
│  │                                                               │  │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐   │  │
│  │  │ Project List │  │ Project Detail│  │  Report Viewer   │   │  │
│  │  │   Page       │  │   Page        │  │  (Markdown)      │   │  │
│  │  └──────┬───────┘  └──────┬────────┘  └────────┬─────────┘   │  │
│  │         │                 │                     │             │  │
│  │  ┌──────▼─────────────────▼─────────────────────▼─────────┐  │  │
│  │  │                   Zustand Store                         │  │  │
│  │  │  (projects, health, reports, github, analysis state)    │  │  │
│  │  └────────────────────────┬────────────────────────────────┘  │  │
│  │                           │ ipcRenderer.invoke()               │  │
│  └───────────────────────────┼───────────────────────────────────┘  │
│                              │                                       │
│  ┌───────────────────────────▼───────────────────────────────────┐  │
│  │                  MAIN PROCESS (Node.js)                       │  │
│  │                                                               │  │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐   │  │
│  │  │  Project     │  │  GitHub      │  │  Ollama          │   │  │
│  │  │  Manager     │  │  Service     │  │  Service         │   │  │
│  │  └──────┬───────┘  └──────┬───────┘  └────────┬─────────┘   │  │
│  │         │                 │                    │             │  │
│  │  ┌──────▼───────┐  ┌──────▼───────┐  ┌────────▼──────────┐  │  │
│  │  │  SQLite DB   │  │  Axios HTTP  │  │  File System      │  │  │
│  │  │  (projects)  │  │  Client      │  │  Walker           │  │  │
│  │  └──────────────┘  └──────────────┘  └───────────────────┘  │  │
│  │                                                               │  │
│  │  ┌──────────────────────┐  ┌────────────────────────────┐   │  │
│  │  │  Web Health Service  │  │  Markdown Export Service   │   │  │
│  │  │  (Axios + Puppeteer) │  │  (gray-matter + unified)   │   │  │
│  │  └──────────────────────┘  └────────────────────────────┘   │  │
│  └───────────────────────────────────────────────────────────────┘  │
│                                                                     │
│  ┌───────────────────────────────────────────────────────────────┐  │
│  │                  EXTERNAL SERVICES                            │  │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐   │  │
│  │  │ GitHub API   │  │ Ollama Local │  │  Target Website  │   │  │
│  │  │ api.github   │  │ localhost:   │  │  (health check)  │   │  │
│  │  │ .com         │  │ 11434        │  │                  │   │  │
│  │  └──────────────┘  └──────────────┘  └──────────────────┘   │  │
│  └───────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 4. Application Modules

### 4.1 Project Registry Module

**Responsibility:** Stores and manages all project metadata.

**Fields per project:**

| Field | Type | Description |
|---|---|---|
| `id` | UUID | Primary key |
| `name` | string | Project name |
| `folderPath` | string | Absolute path to project root |
| `type` | enum | `webapp` / `desktop` / `mobile` / `api` / `library` |
| `documents` | string[] | List of linked document paths (.pdf, .md, .docx) |
| `githubUrl` | string | GitHub repository URL |
| `isOnGitHub` | boolean | Whether repo exists on GitHub |
| `isHosted` | boolean | Whether the webapp is live |
| `hostedUrl` | string | Live deployment URL |
| `techStack` | string[] | Detected technologies |
| `createdAt` | datetime | Creation timestamp |
| `updatedAt` | datetime | Last modified timestamp |

**IPC Channels:**

```
project:create       → Create a new project entry
project:list         → Fetch all projects
project:get          → Fetch a single project by ID
project:update       → Update project fields
project:delete       → Remove a project
project:addDocument  → Attach a document path to a project
```

---

### 4.2 GitHub Integration Module

**Responsibility:** Validates GitHub repo links and fetches repository metadata.

**Inputs:** GitHub repository URL (e.g., `https://github.com/user/repo`)

**Operations:**
- Validate URL format
- Call `GET /repos/{owner}/{repo}` via GitHub REST API
- Extract: stars, forks, language, last commit, open issues, visibility (public/private), default branch
- Detect if repo is hosted on GitHub Pages (`/{owner}/{repo}` pattern or custom domain in `CNAME`)

**IPC Channels:**

```
github:validateRepo   → Check if GitHub URL is valid and accessible
github:getMetadata    → Fetch full repo metadata (stars, forks, language, etc.)
github:detectPages    → Check if GitHub Pages is enabled for the repo
```

**GitHub API Response (subset):**

```json
{
  "name": "repo-name",
  "full_name": "user/repo-name",
  "description": "...",
  "language": "Python",
  "stargazers_count": 42,
  "forks_count": 5,
  "open_issues_count": 2,
  "visibility": "public",
  "default_branch": "main",
  "homepage": "https://myapp.vercel.app",
  "has_pages": true,
  "pushed_at": "2025-01-15T10:30:00Z"
}
```

---

### 4.3 Web Health & Analysis Module

**Responsibility:** Checks the health of hosted web applications and analyzes their content.

#### Health Check

**Metrics collected:**

| Metric | Tool | Description |
|---|---|---|
| HTTP Status | Axios | Response code (200, 301, 404, 503, etc.) |
| Response Time | Axios + `Date.now()` | Time to first byte (ms) |
| SSL Certificate | `tls.connect()` | Valid/expired, expiry date |
| Uptime | Periodic polling | Last 24h uptime percentage |
| Redirects | Axios | Number of redirects followed |

**Health Status Labels:**

- 🟢 **Healthy** — Status 200, response < 2s, SSL valid
- 🟡 **Degraded** — Status 2xx but slow (> 2s)
- 🔴 **Down** — Status 4xx/5xx, timeout, or SSL error

#### Webpage Analysis (via Puppeteer)

**Metrics collected:**

| Category | Metric |
|---|---|
| Performance | FCP, LCP, TTI, Total Blocking Time |
| SEO | Meta title, description, canonical URL, robots.txt |
| Accessibility | Basic ARIA checks, alt text coverage |
| Tech Stack | Wappalyzer-core fingerprint (frameworks, CDNs, analytics) |
| Assets | Total JS size, CSS size, image count |
| Links | Internal links count, external links count, broken links |

**IPC Channels:**

```
health:check          → Run HTTP health check on a URL
health:ssl            → Check SSL certificate validity and expiry
health:analyze        → Deep analysis via Puppeteer (perf, SEO, tech stack)
health:detectStack    → Run Wappalyzer on URL to identify technologies
```

---

### 4.4 Ollama AI Report Module

**Responsibility:** When no document or report is attached to a project, Ollama reads the project's source files and generates a structured markdown report.

**Trigger Condition:** `project.documents.length === 0`

**Process Flow:**

```
1. Walk the project folder (Node.js fs.readdirSync recursive)
   └── Collect: README.md, package.json, requirements.txt,
               *.py, *.js, *.ts, *.java, *.dart, *.swift
               (skip: node_modules/, .git/, dist/, build/)

2. Build a context payload:
   └── Concatenate file contents (truncated to ~8000 tokens total)

3. Send to Ollama API:
   POST http://localhost:11434/api/generate
   {
     "model": "llama3",
     "prompt": "<system prompt> + <file context> + <report template>",
     "stream": true
   }

4. Stream the response back to UI via IPC

5. Save the generated report as:
   <projectFolder>/.pm-reports/auto-report.md

6. Attach to project.documents[]
```

**Ollama System Prompt:**

```
You are a software documentation expert. Given the following project source files,
generate a comprehensive project report in Markdown format including:
1. Project Overview
2. Tech Stack (detected from files)
3. Architecture Summary
4. Key Components & Modules
5. Setup & Installation Steps
6. Dependencies
7. Known Issues / TODOs (from code comments)
8. Final Architecture Diagram (as ASCII or Mermaid)

Be specific, technical, and accurate. Use only the provided files as context.
```

**IPC Channels:**

```
ollama:check          → Verify Ollama is running on localhost:11434
ollama:listModels     → Get available models
ollama:generateReport → Start streaming report generation for a project
ollama:cancelStream   → Cancel an in-progress generation
```

---

### 4.5 Report & Markdown Generator Module

**Responsibility:** Export project data, tech stack, and architecture as downloadable `.md` files.

**Outputs:**

| Export Type | File Name | Contents |
|---|---|---|
| Project Summary | `{project-name}-summary.md` | Metadata, GitHub info, hosting status |
| Tech Stack Report | `{project-name}-techstack.md` | Detected technologies with versions |
| Architecture Doc | `{project-name}-architecture.md` | Full architecture with diagrams |
| Health Report | `{project-name}-health-{date}.md` | Web health metrics snapshot |
| Full Bundle | `{project-name}-full-report.md` | All of the above combined |

**IPC Channels:**

```
export:summary        → Generate project summary markdown
export:techstack      → Generate tech stack markdown
export:architecture   → Generate architecture markdown
export:health         → Generate health report markdown
export:full           → Generate full bundle markdown
export:save           → Open native save dialog and write file to disk
```

---

## 5. Data Flow

### Adding a New Project

```
User fills form (name, folder, type, GitHub URL, hosted URL, documents)
     │
     ▼
Renderer calls ipcRenderer.invoke('project:create', payload)
     │
     ▼
Main Process: ProjectManager.create(payload)
     │
     ├── Validate folder path exists (fs.existsSync)
     ├── Validate GitHub URL format (regex)
     ├── Save to SQLite database
     └── Return created project object
     │
     ▼
GitHub URL present?
     ├── YES → github:validateRepo → github:getMetadata
     │              └── Update project with repo metadata
     └── NO  → Skip GitHub step
     │
     ▼
Hosted URL present?
     ├── YES → health:check (initial ping)
     │              └── Store health status in project record
     └── NO  → Skip health check
     │
     ▼
Documents attached?
     ├── YES → Link document paths to project
     └── NO  → Flag for Ollama report generation (deferred)
     │
     ▼
Renderer updates Zustand store → UI re-renders project list
```

### Ollama Report Generation Flow

```
User clicks "Generate AI Report" on a project
     │
     ▼
ipcRenderer.invoke('ollama:check') → Verify Ollama is running
     │
     ▼
ipcRenderer.invoke('ollama:generateReport', { projectId, folderPath })
     │
     ▼
Main Process:
  1. Walk folderPath → collect source files
  2. Build context string (truncated)
  3. POST to http://localhost:11434/api/generate (streaming)
  4. Forward stream chunks via ipcMain.emit('ollama:chunk', chunk)
     │
     ▼
Renderer receives streaming chunks → displays in real-time markdown viewer
     │
     ▼
On stream complete:
  1. Save .md file to <projectFolder>/.pm-reports/auto-report.md
  2. ipcRenderer.invoke('project:addDocument', { projectId, docPath })
  3. Zustand store updated → document list refreshed
```

### Web Health Check Flow

```
User clicks "Check Health" on a hosted project
     │
     ▼
ipcRenderer.invoke('health:check', { url })
     │
     ▼
Main Process:
  1. Axios GET request to URL → record status code, response time
  2. tls.connect() → check SSL cert validity and expiry
  3. Store result in SQLite health_logs table
  4. Return HealthResult object
     │
     ▼
User clicks "Analyze Page" (deeper analysis)
     │
     ▼
ipcRenderer.invoke('health:analyze', { url })
     │
     ▼
Main Process:
  1. Launch Puppeteer headless browser
  2. Navigate to URL
  3. Collect performance metrics (window.performance API)
  4. Run Wappalyzer fingerprinting
  5. Extract meta tags, links, images
  6. Close browser
  7. Return AnalysisResult object
     │
     ▼
Renderer displays analysis in tabbed dashboard (Performance / SEO / Tech Stack / Links)
```

---

## 6. Directory Structure

```
project-manager/
├── electron/
│   ├── main.ts                    # Electron main process entry
│   ├── preload.ts                 # Context bridge (ipcRenderer exposure)
│   └── ipc/
│       ├── projectHandlers.ts     # IPC handlers: project CRUD
│       ├── githubHandlers.ts      # IPC handlers: GitHub API
│       ├── healthHandlers.ts      # IPC handlers: health check & analysis
│       ├── ollamaHandlers.ts      # IPC handlers: Ollama report generation
│       └── exportHandlers.ts      # IPC handlers: markdown export
│
├── services/
│   ├── ProjectManager.ts          # Project CRUD + SQLite operations
│   ├── GitHubService.ts           # GitHub REST API calls
│   ├── HealthService.ts           # HTTP health check + SSL check
│   ├── AnalysisService.ts         # Puppeteer web analysis
│   ├── OllamaService.ts           # Ollama API streaming
│   ├── FileWalker.ts              # Recursive folder scanner
│   └── MarkdownExporter.ts        # .md file generation
│
├── database/
│   ├── db.ts                      # SQLite connection singleton
│   ├── migrations/
│   │   ├── 001_create_projects.sql
│   │   ├── 002_create_health_logs.sql
│   │   └── 003_create_documents.sql
│   └── schema.ts                  # TypeScript type definitions for DB rows
│
├── src/                           # React renderer process
│   ├── App.tsx
│   ├── main.tsx
│   ├── pages/
│   │   ├── Dashboard.tsx          # Project list overview
│   │   ├── ProjectDetail.tsx      # Single project view
│   │   ├── AddProject.tsx         # New project form
│   │   ├── HealthDashboard.tsx    # Web health metrics
│   │   └── ReportViewer.tsx       # Markdown report viewer
│   ├── components/
│   │   ├── ProjectCard.tsx
│   │   ├── GitHubPanel.tsx
│   │   ├── HealthPanel.tsx
│   │   ├── OllamaPanel.tsx
│   │   ├── TechStackBadges.tsx
│   │   ├── DocumentList.tsx
│   │   └── ExportButtons.tsx
│   ├── store/
│   │   ├── projectStore.ts        # Zustand: project state
│   │   ├── healthStore.ts         # Zustand: health results
│   │   └── reportStore.ts         # Zustand: generated reports
│   ├── hooks/
│   │   ├── useProject.ts
│   │   ├── useGitHub.ts
│   │   ├── useHealth.ts
│   │   └── useOllama.ts
│   └── types/
│       ├── Project.ts
│       ├── GitHub.ts
│       ├── Health.ts
│       └── Report.ts
│
├── assets/
│   └── icon.png
│
├── electron-builder.yml           # Packaging configuration
├── vite.config.ts                 # Vite bundler config
├── tsconfig.json
└── package.json
```

---

## 7. Database Schema

### `projects` Table

```sql
CREATE TABLE projects (
  id           TEXT PRIMARY KEY,          -- UUID
  name         TEXT NOT NULL,
  folder_path  TEXT NOT NULL,
  type         TEXT NOT NULL,             -- webapp | desktop | mobile | api | library
  github_url   TEXT,
  is_on_github INTEGER DEFAULT 0,         -- boolean
  github_data  TEXT,                      -- JSON blob (stars, forks, language, etc.)
  is_hosted    INTEGER DEFAULT 0,         -- boolean
  hosted_url   TEXT,
  tech_stack   TEXT,                      -- JSON array of strings
  last_health  TEXT,                      -- JSON blob (status, response_time, ssl)
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL
);
```

### `documents` Table

```sql
CREATE TABLE documents (
  id          TEXT PRIMARY KEY,
  project_id  TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  file_path   TEXT NOT NULL,
  file_name   TEXT NOT NULL,
  doc_type    TEXT,                       -- pdf | md | docx | txt | auto-generated
  is_ai_generated INTEGER DEFAULT 0,
  created_at  TEXT NOT NULL
);
```

### `health_logs` Table

```sql
CREATE TABLE health_logs (
  id              TEXT PRIMARY KEY,
  project_id      TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  url             TEXT NOT NULL,
  status_code     INTEGER,
  response_time   INTEGER,               -- milliseconds
  ssl_valid       INTEGER,               -- boolean
  ssl_expiry      TEXT,                  -- ISO date string
  is_up           INTEGER DEFAULT 1,     -- boolean
  checked_at      TEXT NOT NULL
);
```

---

## 8. API Contracts

### 8.1 GitHub API

**Base URL:** `https://api.github.com`

**Authentication:** `Authorization: Bearer <GITHUB_TOKEN>` (optional, increases rate limit from 60 to 5000 req/hr)

```
GET /repos/{owner}/{repo}
→ Full repository metadata

GET /repos/{owner}/{repo}/pages
→ GitHub Pages info (url, status, custom_domain)

GET /repos/{owner}/{repo}/languages
→ { "Python": 12345, "JavaScript": 6789 }
```

---

### 8.2 Ollama Local API

**Base URL:** `http://localhost:11434`

```
GET  /api/tags
→ List available models
→ { models: [{ name: "llama3", size: 4GB, ... }] }

POST /api/generate
→ Body: { model, prompt, stream: true }
→ Returns: newline-delimited JSON stream
   { response: "chunk text", done: false }
   { response: "", done: true, context: [...] }

POST /api/chat
→ Body: { model, messages: [{role, content}], stream: true }
→ OpenAI-compatible chat format
```

---

### 8.3 Web Health Check API

These are internal service calls within the Electron main process, not external APIs.

```typescript
interface HealthResult {
  url: string;
  statusCode: number;
  responseTime: number;         // ms
  isUp: boolean;
  sslValid: boolean;
  sslExpiry: string | null;     // ISO date
  redirectCount: number;
  finalUrl: string;
  checkedAt: string;            // ISO datetime
}

interface AnalysisResult {
  url: string;
  performance: {
    fcp: number;                // First Contentful Paint (ms)
    lcp: number;                // Largest Contentful Paint (ms)
    tti: number;                // Time to Interactive (ms)
    totalJsSize: number;        // bytes
    totalCssSize: number;       // bytes
  };
  seo: {
    title: string;
    description: string;
    canonical: string;
    hasRobotsTxt: boolean;
    hasSitemap: boolean;
  };
  techStack: string[];          // e.g. ["React", "Vercel", "Tailwind CSS"]
  links: {
    internal: number;
    external: number;
    broken: string[];
  };
  imageCount: number;
  imagesWithoutAlt: number;
}
```

---

## 9. Feature Specifications

### 9.1 Project Registration

**UI:** Form with the following fields:

| Field | Input Type | Required | Validation |
|---|---|---|---|
| Project Name | Text input | ✅ | Non-empty, max 100 chars |
| Project Folder | Path picker (native dialog) | ✅ | Must be a valid, existing directory |
| Project Type | Dropdown | ✅ | One of: Web App / Desktop / Mobile / API / Library |
| Documents | Multi-file picker | ❌ | Accepts: .pdf, .md, .docx, .txt |
| GitHub URL | Text input | ❌ | Must match `github.com/owner/repo` pattern |
| Is Hosted? | Toggle/Switch | ❌ | — |
| Hosted URL | Text input | ❌ (conditional) | Required if "Is Hosted" = true; must be valid URL |

---

### 9.2 Document Management

- Users can attach multiple documents to a project (PDF, DOCX, MD, TXT).
- Attached documents are stored by path reference (not copied).
- AI-generated reports are saved inside the project folder under `.pm-reports/`.
- Document viewer: PDF preview via Electron `shell.openPath()`, Markdown rendered inline.

---

### 9.3 GitHub Repository Linking

1. User pastes a GitHub URL.
2. App parses `owner` and `repo` from the URL.
3. Calls `GET /repos/{owner}/{repo}` with optional auth token.
4. Displays: stars, forks, language, last push, open issues, visibility.
5. Automatically detects if GitHub Pages is enabled and sets `isHosted = true` if so.

---

### 9.4 Hosting Detection

| Hosting Provider | Detection Method |
|---|---|
| GitHub Pages | GitHub API: `has_pages: true` + `/repos/{owner}/{repo}/pages` |
| Vercel | `homepage` field in repo metadata matches `*.vercel.app` |
| Netlify | `homepage` field matches `*.netlify.app` |
| Custom Domain | User manually inputs URL; app verifies with HTTP GET |
| Not Hosted | `isHosted = false` (default) |

---

### 9.5 Web Health Check

- **Manual trigger:** User clicks "Check Health" button.
- **Auto-refresh:** Optional periodic check every 5/15/30 minutes (user configurable).
- **History:** Last 50 health check results stored in `health_logs` table.
- **Status badge** on project card: 🟢 Healthy / 🟡 Degraded / 🔴 Down / ⬜ Not Hosted.

---

### 9.6 Webpage Analysis

Deeper one-time analysis triggered by "Analyze Page" button.

**Results displayed in tabs:**

- **Performance** — FCP, LCP, TTI gauges + total asset size bar chart
- **SEO** — Meta title/description preview, robots.txt/sitemap presence
- **Tech Stack** — Badge list of detected technologies (from Wappalyzer)
- **Links** — Internal vs external count, broken links list

---

### 9.7 Ollama File Reading & Report Generation

**Prerequisites:**
- Ollama must be installed and running locally (`ollama serve`)
- At least one model must be pulled (e.g., `ollama pull llama3`)

**Behavior:**
- Triggered automatically if `project.documents.length === 0`
- OR manually via "Generate AI Report" button
- File walker skips: `node_modules/`, `.git/`, `dist/`, `build/`, `__pycache__/`, `venv/`, `.next/`
- Context window limit: ~8000 tokens; files are prioritized (README > config files > source code)
- Report streamed in real-time to UI
- Final report saved to `<projectFolder>/.pm-reports/auto-report.md`

**Supported Models:** Any model available in the user's local Ollama instance (llama3, mistral, codellama, phi3, gemma, etc.)

---

### 9.8 Markdown & Architecture Export

**Export formats:**

1. **Project Summary** — Name, type, folder, GitHub link, hosting status, tech stack, created date.
2. **Tech Stack Report** — Table of detected technologies, versions (if detectable), categories.
3. **Architecture Document** — Full architecture with module descriptions, data flow, and Mermaid diagram.
4. **Health Report** — Snapshot of health check results with timestamp.
5. **Full Bundle** — All of the above in a single `.md` file.

**Export flow:**
1. User clicks export button → selects export type
2. App generates markdown string
3. Native save dialog opens (`dialog.showSaveDialogSync`)
4. File written to user-selected path
5. Success toast notification

---

## 10. UI/UX Flow

```
App Launch
   │
   ▼
Dashboard (Project List)
   ├── Empty state → "Add Your First Project" CTA
   └── Project Cards (name, type badge, GitHub badge, health badge)
          │
          ▼
   [+ Add Project] button
          │
          ▼
   Add Project Form
   (name, folder picker, type, GitHub URL, hosted URL, documents)
          │
          ▼
   Project Detail Page
   ├── Tab: Overview       (metadata, GitHub info, documents)
   ├── Tab: Health         (status, response time, SSL, history graph)
   ├── Tab: Analysis       (performance, SEO, tech stack, links)
   ├── Tab: AI Report      (Ollama generated / uploaded documents)
   └── Tab: Export         (download .md files)
```

---

## 11. Security Considerations

| Concern | Mitigation |
|---|---|
| GitHub Token exposure | Stored in OS keychain via `keytar` library, never in plain text |
| Ollama prompt injection | User-controlled content sandboxed in prompt; no system-level execution |
| File system access | Scoped to user-selected project folder only |
| External HTTP requests | All web analysis requests go through Electron main process (no renderer-side fetch to arbitrary URLs) |
| Node.js in renderer | `contextIsolation: true`, `nodeIntegration: false` — all Node access via preload context bridge |
| Puppeteer sandbox | Runs with `--no-sandbox` only in dev; production uses default Chromium sandbox |

---

## 12. Deployment & Packaging

**Build command:**

```bash
npm run build           # Vite bundles React renderer
npm run electron:build  # electron-builder packages the app
```

**Output targets (electron-builder.yml):**

```yaml
targets:
  - target: nsis        # Windows installer (.exe)
  - target: dmg         # macOS disk image
  - target: AppImage    # Linux portable

appId: com.yourname.projectmanager
productName: Project Manager
directories:
  output: dist-app
```

**Auto-update:**

Releases pushed to GitHub Releases. `electron-updater` checks on app launch and notifies user if a new version is available.

---

## 13. Future Roadmap

| Feature | Priority | Notes |
|---|---|---|
| Multi-workspace support | High | Separate SQLite DBs per workspace |
| Cloud sync | Medium | Supabase or Firebase for cross-device sync |
| CI/CD pipeline viewer | Medium | GitHub Actions status via API |
| Team collaboration | Low | Shared project registry over LAN |
| Plugin system | Low | Allow custom analysis plugins |
| Docker container detection | Medium | Detect Dockerfile and docker-compose |
| Automated screenshot | Medium | Puppeteer screenshot of hosted URL |
| Dependency vulnerability scan | High | npm audit / pip-audit integration |
| Git log viewer | Medium | Show recent commits from local repo |
| Mobile app (React Native) | Low | Mirror feature set on mobile |

---

## 14. Setup & Installation

### Prerequisites

| Tool | Version | Purpose |
|---|---|---|
| Node.js | >= 18.x | Runtime for Electron + build tools |
| npm | >= 9.x | Package manager |
| Git | Latest | Version control |
| Ollama | Latest | Local AI engine (optional) |

### Installation Steps

```bash
# 1. Clone the repository
git clone https://github.com/your-username/project-manager.git
cd project-manager

# 2. Install dependencies
npm install

# 3. Copy environment config
cp .env.example .env
# Edit .env and add your GITHUB_TOKEN (optional but recommended)

# 4. Run in development mode
npm run dev

# 5. (Optional) Install and start Ollama
# Download from https://ollama.com
ollama serve
ollama pull llama3
```

### Development Scripts

```bash
npm run dev              # Start Electron in dev mode (hot reload)
npm run build            # Build React renderer (Vite)
npm run electron:build   # Package app for distribution
npm run lint             # Run ESLint
npm run typecheck        # Run TypeScript compiler check
npm run test             # Run unit tests (Vitest)
```

---

## 15. Development Guide

### Adding a New IPC Handler

1. Create the handler function in `electron/ipc/yourHandlers.ts`
2. Register the handler in `electron/main.ts` using `ipcMain.handle('channel:name', handler)`
3. Expose the channel via `contextBridge` in `electron/preload.ts`
4. Call from renderer using `window.api.channelName(args)`

### Adding a New Page

1. Create `src/pages/YourPage.tsx`
2. Add a route in `src/App.tsx`
3. Link from the sidebar or navigation

### Database Migrations

Add new `.sql` files under `database/migrations/` using the naming convention `00N_description.sql`. Migrations run automatically on app start via the `db.ts` singleton.

---

## 16. Environment Configuration

**.env file:**

```env
# GitHub Personal Access Token (optional — increases API rate limit from 60 to 5000/hr)
GITHUB_TOKEN=ghp_xxxxxxxxxxxxxxxxxxxx

# Ollama base URL (default: http://localhost:11434)
OLLAMA_BASE_URL=http://localhost:11434

# Default Ollama model to use for report generation
OLLAMA_DEFAULT_MODEL=llama3

# Health check auto-refresh interval in minutes (0 = disabled)
HEALTH_CHECK_INTERVAL=15

# Log level: error | warn | info | debug
LOG_LEVEL=info
```

---

## 17. Key Design Decisions

| Decision | Rationale |
|---|---|
| **Electron over Tauri** | Better Node.js ecosystem access (Puppeteer, better-sqlite3, tls) without Rust build complexity |
| **SQLite over JSON files** | ACID compliance, query support, foreign keys for relational project data |
| **Zustand over Redux** | Minimal boilerplate for a single-user desktop app; no need for Redux DevTools complexity |
| **Ollama over cloud LLM** | Privacy-first — project source code never leaves the user's machine |
| **IPC over direct Node in renderer** | Security best practice — `contextIsolation: true` prevents renderer from accessing Node directly |
| **Puppeteer for web analysis** | Full browser rendering captures JS-rendered SPAs; `fetch`-based checks miss dynamic content |
| **Streaming Ollama responses** | Provides real-time feedback to the user instead of a long blocking wait |

---

## 18. Known Issues & TODOs

- [ ] **Puppeteer on Windows ARM** — Chromium binary may not download correctly; fallback to `fetch`-based analysis needed.
- [ ] **Large project folders** — File walker may time out on repos with 100k+ files; need chunked processing.
- [ ] **Ollama model not found** — No graceful UI error when `ollama pull` hasn't been run; add model-check step.
- [ ] **SQLite WAL mode** — Not enabled by default; should be set for concurrent reads during health polling.
- [ ] **GitHub rate limiting** — Unauthenticated calls limited to 60/hr; in-app token prompt needed on 403.
- [ ] **Wappalyzer accuracy** — Some modern bundled apps (Vite, esbuild) may not be fingerprinted correctly.
- [ ] **Broken link detection** — Currently only checks `<a href>` tags; `<link>` and fetch-based navigation not covered.
- [ ] **macOS Gatekeeper** — App needs code signing for distribution without "unidentified developer" warning.

---

## 19. Final Architecture Diagram (Mermaid)

```mermaid
graph TD
    subgraph Renderer["🖥 Renderer Process — React + Zustand"]
        Dashboard["Dashboard\n(Project List)"]
        AddForm["Add Project\nForm"]
        Detail["Project Detail\nPage"]
        Health["Health\nDashboard"]
        Report["AI Report\nViewer"]
        Export["Export\nPanel"]
    end

    subgraph Main["⚙️ Main Process — Node.js"]
        PM["ProjectManager\n(CRUD)"]
        GH["GitHubService"]
        HS["HealthService\n+ SSL Check"]
        AS["AnalysisService\n(Puppeteer)"]
        OS["OllamaService\n(Streaming)"]
        FW["FileWalker"]
        ME["MarkdownExporter"]
    end

    subgraph DB["🗄 SQLite Database"]
        PT["projects"]
        DT["documents"]
        HL["health_logs"]
    end

    subgraph External["🌐 External Services"]
        GHAPI["GitHub REST API\napi.github.com"]
        OLL["Ollama\nlocalhost:11434"]
        WEB["Target Website\n(Health Check)"]
    end

    Dashboard -->|ipcRenderer| PM
    AddForm -->|ipcRenderer| PM
    Detail -->|ipcRenderer| GH
    Health -->|ipcRenderer| HS
    Report -->|ipcRenderer| OS
    Export -->|ipcRenderer| ME

    PM --> PT
    PM --> DT
    HS --> HL
    AS --> HL

    GH --> GHAPI
    HS --> WEB
    AS --> WEB
    OS --> FW
    OS --> OLL
```

---

## 20. Tech Stack Summary Table

| Category | Technology | Version | Role |
|---|---|---|---|
| Desktop Shell | Electron | 29.x | App window, Node.js runtime, IPC |
| UI Framework | React | 18.x | Component-based renderer UI |
| Language | TypeScript | 5.x | Type safety across frontend + backend |
| State | Zustand | 4.x | Global app state in renderer |
| UI Components | shadcn/ui + Radix UI | Latest | Accessible, headless component library |
| Styling | Tailwind CSS | 3.x | Utility-first responsive styles |
| Charts | Recharts | 2.x | Health & performance visualizations |
| Markdown | react-markdown | 9.x | Render AI-generated `.md` reports |
| Database | better-sqlite3 | 9.x | Synchronous SQLite for Electron |
| HTTP Client | Axios | 1.x | GitHub API + health check requests |
| Web Analysis | Puppeteer | 22.x | Headless browser for page analysis |
| Tech Detection | Wappalyzer-core | Latest | Fingerprint frameworks from URLs |
| AI Engine | Ollama | Local | Streaming LLM for report generation |
| Markdown Gen | gray-matter + unified | Latest | Parse and generate `.md` files |
| Packaging | Electron Builder | 24.x | Cross-platform installer builds |
| Auto Update | electron-updater | Latest | OTA updates from GitHub Releases |
| Logging | electron-log | 5.x | File-based production logging |
| Build Tool | Vite | 5.x | Fast renderer bundler |
| Secrets | keytar | 7.x | OS keychain for GitHub token |

---

*This document was generated by the Project Management Desktop Application architecture designer.*
*For questions or contributions, open an issue in the project repository.*
