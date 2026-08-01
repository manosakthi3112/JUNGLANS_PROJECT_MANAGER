# 🚀 Jungle Project Manager — Your All-in-One Desktop Project Hub

> **A local-first, privacy-focused desktop application by [Manosakthi](https://github.com/manosakthi3112/JUNGLANS_PROJECT_MANAGER) to catalog, analyze, and document every software project you build.**

---

## 🎯 What is it?

Ever lost track of your side projects? Forgot what tech stack you used on that repo from 6 months ago? **Jungle Project Manager** is an **Electron + React** desktop app that serves as your personal project registry — a central dashboard where you can:

- 📂 **Catalog projects** — Add any local folder as a tracked project
- 🔗 **Link GitHub repos** — Auto-fetch stars, language, description, releases
- 🩺 **Check website health** — HTTP status, SSL expiry, response time
- 🤖 **Generate AI reports** — Using local **Ollama** LLMs (privacy-first!)
- 📊 **Visualize analytics** — LOC, tech stack distribution, activity heatmaps
- 📝 **Track timesheets** — Per-project activity logging with Excel export
- 📑 **Create documentation** — Markdown notes, milestone planning, Gantt-style timelines
- 🔍 **Explore code** — File tree browser with dead code & duplicate detection

---

## 🧰 Tech Stack

| Layer | Technology |
|---|---|
| **Desktop Shell** | Electron 29 |
| **UI Framework** | React 18 + TypeScript 5 |
| **Styling** | Tailwind CSS 3 + shadcn/ui + Radix UI |
| **State Management** | Zustand 4 |
| **Charts** | Recharts 2 |
| **Database** | SQLite (sql.js) |
| **AI Engine** | Ollama (local) + Gemini API + OpenRouter |
| **HTTP Client** | Axios |
| **Web Analysis** | Puppeteer (headless Chromium) |
| **Build Tool** | Vite 5 |
| **Packaging** | Electron Builder (NSIS / DMG / AppImage) |
| **Testing** | Vitest + React Testing Library |
| **Linting** | ESLint + TypeScript ESLint |

---

## ✨ Key Features

### 📁 Project Registry
Add any folder as a project with metadata — name, description, status (Active / Archived / Planned), tech stack tags, repo URL, and hosted URL.

### 🔄 GitHub Sync
Paste a GitHub URL and automatically pull stars, forks, language, open issues, and latest release info. Works with your personal access token for higher rate limits.

### 🩺 Web Health Monitoring
Check if your hosted apps are up:
- HTTP status + response time
- SSL certificate validity & expiry
- Periodic auto-checks with native OS notifications

### 🤖 AI-Powered Reports
Generate comprehensive project documentation using:
- **Ollama** — Run LLMs locally (llama3, mistral, codellama). Your code never leaves your machine.
- **Gemini** — Google's cloud AI for when you need more power.
- **OpenRouter** — Unified API for multiple LLM providers.

### 📊 Analytics Dashboard
- Total lines of code across all projects
- Tech stack distribution charts
- Activity heatmap
- Hourly / weekly time tracking
- Multi-sheet Excel export

### 🗂️ Code Explorer & Analysis
- File tree browser with lazy-loading
- Dead code detection
- Duplicate file scanning
- File hash & line count badges

### 🎯 Timeline & Milestones
Plan your roadmap with a visual Gantt-style timeline. Set due dates, dependencies, and track progress.

### 👥 Team Management
Add team members, assign roles, log hours per project.

---

## 🏗️ Architecture at a Glance

```
┌─────────────────────────────────────────────────────┐
│                ELECTRON DESKTOP APP                  │
│  ┌─────────────────────────────────────────────┐    │
│  │        RENDERER PROCESS (React UI)          │    │
│  │  Dashboard · Projects · Analytics · Reports │    │
│  │         ↓ ipcRenderer.invoke()              │    │
│  └──────────────────┬──────────────────────────┘    │
│  ┌──────────────────▼──────────────────────────┐    │
│  │       MAIN PROCESS (Node.js Services)       │    │
│  │  ProjectManager · GitHubService · Ollama    │    │
│  │  HealthService · AnalysisService · FileWalker│   │
│  └──────────────────┬──────────────────────────┘    │
│  ┌──────────────────▼──────────────────────────┐    │
│  │      SQLite DB + External APIs              │    │
│  └─────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────┘
```

**Key design principles:**
- 🔒 **Security-first** — `contextIsolation: true`, `nodeIntegration: false`, all Node access via preload bridge
- 🥷 **Privacy-focused** — AI runs locally via Ollama; your source code never leaves your machine
- 💾 **Local-first** — All data in SQLite; no account, no cloud dependency
- ⚡ **Real-time streaming** — AI report responses streamed character-by-character to the UI

---

## 🖼️ Pages & Features

| Page | What it does |
|---|---|
| **Dashboard** | Active projects, recent activity, upcoming milestones, notifications |
| **Projects** | List/grid view with search, filter by status & tech stack |
| **Project Detail** | Overview, Files, Analysis, Health, AI Report, Documents, Activity, Milestones |
| **Analytics** | LOC, active count, hours logged, tech stack distribution, heatmap |
| **Timeline** | Gantt-style milestone planning with dependencies |
| **Explorer** | File tree with dead code & duplicate detection |
| **Notifications** | SSL expiry, stale projects, GitHub release updates |
| **Settings** | Theme, AI engine config, GitHub username, notification prefs, database management |

---

## 📦 Installation

```bash
git clone https://github.com/manosakthi3112/JUNGLANS_PROJECT_MANAGER.git
cd JUNGLANS_PROJECT_MANAGER
npm install
npm run dev          # Dev mode with hot reload
npm run electron:build   # Package for distribution
```

Or grab the latest `.exe` from [Releases](https://github.com/manosakthi3112/JUNGLANS_PROJECT_MANAGER/releases).

---

## 🧪 Testing

```bash
npm run test        # Vitest unit tests
npm run lint        # ESLint across src/ electron/ services/ database/
npm run typecheck   # TypeScript --noEmit
```

---

## 🛣️ Roadmap

- [ ] Multi-workspace support
- [ ] Cloud sync (Supabase / Firebase)
- [ ] CI/CD pipeline viewer (GitHub Actions)
- [ ] Dependency vulnerability scanning (npm audit / pip-audit)
- [ ] Git log viewer
- [ ] Plugin system for custom analyzers

---

## 📄 License

**MIT** — Use it, fork it, contribute!

---

## 🌟 Why I Built This

As a developer juggling multiple projects, I needed a single place to track everything — not just code, but health, documentation, analytics, and timelines. This tool is my answer to that chaos. It's built with **privacy at its core** — your data stays local, AI runs on your machine, and there's zero vendor lock-in.

---

**🔗 GitHub:** [github.com/manosakthi3112/JUNGLANS_PROJECT_MANAGER](https://github.com/manosakthi3112/JUNGLANS_PROJECT_MANAGER)  
**💬 Questions / Issues:** Open a GitHub Issue  
**⭐ Like it?** Drop a star on the repo — it helps a lot!

---

*Built with ❤️ using Electron, React, TypeScript, Tailwind CSS, and Ollama.*
