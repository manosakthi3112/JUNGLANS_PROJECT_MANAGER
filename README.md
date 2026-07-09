# Jungle Project Manager

A local-first desktop application for cataloging, analyzing, and documenting software projects.

---

## Installation

1. Download the latest setup `.exe` from the [Releases](https://github.com/manosakthi3112/JUNGLANS_PROJECT_MANAGER/releases) page.
2. Run the installer and follow the on-screen instructions.
3. Launch the application from the Start Menu or desktop shortcut.

---

## Getting Started

### First Launch
- All data is stored locally on your machine — no account or sign-up required.
- Your database file is created automatically in your user data folder.

### Adding a Project
1. Go to **Projects** from the sidebar.
2. Click **New Project**.
3. Fill in the project details:
   - **Name** (required)
   - **Description**
   - **Repository URL** — link to a GitHub repo for metadata syncing
   - **Hosted URL** — link to a live site for health checks
   - **Tech Stack** — tags like `React`, `Node.js`, etc.
   - **Status** — `Active`, `Archived`, or `Planned`
4. Click **Save**.

---

## Features

### Dashboard
The home screen shows a summary of everything happening:
- Active projects overview
- Recent activity entries
- Upcoming milestones
- Latest notifications

### Projects
Your central registry of all software projects.
- **List/Grid view** — toggle between layouts
- **Search & filter** — by name, status, or tech stack
- **Project Detail** — click any project to open its detail page with tabs:
  - **Overview** — metadata, repo info, hosted URL preview
  - **Files** — browse the project file tree with line counts
  - **Analysis** — code metrics: LOC, dead code detection, duplicates, tech stack breakdown
  - **Health** — HTTP status, SSL expiry, SEO scores for hosted URLs
  - **AI Report** — generate AI-powered project reports
  - **Documents** — add notes and markdown documentation
  - **Activity** — per-project timesheet
  - **Milestones** — plan and track project milestones

### Activity / Timesheet
Track time spent per project by team member.
- Add entries with date, summary, and hours
- Filter by date range and project
- Export to Excel

### Team
Manage your team members.
- Add members with name, email, and role
- Edit or remove members

### Timeline
Plan milestones with a visual Gantt-style view.
- Create milestones with due dates
- Set dependencies between milestones
- Drag to reschedule

### Explorer
Browse and analyze a project's source code.
- File tree with lazy-loading
- File hash and line count badges
- Scan for dead code and duplicates

### Analytics
Aggregate metrics across all projects.
- Total lines of code
- Active project count
- Hours logged (weekly / monthly)
- Tech stack distribution chart
- Activity heatmap
- Export to Excel (multi-sheet)

### AI Reports
Generate intelligent reports for any project using either:
- **Ollama** (local) — run models on your own machine
- **Gemini** (cloud) — uses Google's Gemini API

Configure your preferred AI engine in **Settings > AI**.

### GitHub Integration
- Fetch repository metadata (stars, language, description)
- Check latest releases
- Enter your GitHub username in **Settings > GitHub**

### Notifications
The app checks periodically for:
- SSL certificate expiry on hosted URLs
- Stale projects needing attention
- GitHub release updates

Notifications appear in-app and as native OS toasts.

### Export
- Export activity logs to Excel
- Export analytics dashboards to Excel (multi-sheet)
- Generate markdown project reports

---

## Settings

| Tab | Options |
|------|---------|
| **General** | Theme (light/dark), startup behavior |
| **AI** | AI engine (Ollama / Gemini), model name, base URL, API key |
| **GitHub** | GitHub username |
| **Notifications** | Enable/disable scheduler, quiet hours |
| **Database** | View file path, open data folder, create backup |

### Setting Up AI

**Ollama (Local):**
1. Install Ollama from [ollama.ai](https://ollama.ai)
2. Pull a model: `ollama pull llama3.2`
3. In Settings > AI, select Ollama and set the model name

**Gemini (Cloud):**
1. Get an API key from [Google AI Studio](https://aistudio.google.com)
2. Create a `.env` file in the application directory with: `GEMINI_API_KEY=your_key_here`
3. In Settings > AI, select Gemini

---

## Data & Storage

- All data is stored locally in a SQLite database file
- Your data never leaves your machine unless you use Gemini AI (cloud)
- Back up your database anytime from **Settings > Database > Backup Now**
- To find your data folder, click **Open Data Folder** in Settings

---

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+W` | Close window |
| `Ctrl+Shift+I` | Toggle developer tools (dev mode only) |

---

## System Requirements

- **OS:** Windows 10 or later
- **Storage:** ~200 MB for the application + space for your database
- **Optional:** Ollama installed locally for on-device AI reports

---

## Support

For issues and feature requests, please use the [GitHub Issues](https://github.com/manosakthi3112/JUNGLANS_PROJECT_MANAGER/issues) page.
