import { getDatabase } from '../database/db';
import { gitService } from './GitService';
import { teamService } from './TeamService';
import { activityService } from './ActivityService';
import { projectScannerService } from './ProjectScannerService';
import { ProjectRow, DocumentRow, ActivityLogRow, TeamMemberRow } from '../database/schema';
import { DashboardSummary, CommitActivity, ProjectMetrics, TeamMetrics, DevMetrics, ProjectAnalytics, ProjectGitStats, ProjectActivityStats } from '../src/types/Analytics';
import ExcelJS from 'exceljs';
import fs from 'fs';
import log from 'electron-log';

export class AnalyticsService {
  /**
   * Compiles and aggregates all metrics for a given date range.
   */
  async getSummary(startDate?: string, endDate?: string): Promise<DashboardSummary> {
    const db = getDatabase();

    // 1. PROJECT METRICS
    const projects = db.prepare('SELECT * FROM projects').all() as ProjectRow[];
    const totalProjects = projects.length;
    let activeProjects = 0;
    let completedProjects = 0;
    let onHoldProjects = 0;
    let hostedProjects = 0;
    let githubConnected = 0;

    projects.forEach((p) => {
      if (p.status === 'completed') completedProjects++;
      else if (p.status === 'on-hold') onHoldProjects++;
      else activeProjects++; // default 'active'

      if (p.is_hosted === 1) hostedProjects++;
      if (p.is_on_github === 1) githubConnected++;
    });

    // Fetch documents counts
    const docCounts = db.prepare(`
      SELECT project_id, COUNT(*) as count, SUM(is_ai_generated) as ai_count 
      FROM documents 
      GROUP BY project_id
    `).all() as { project_id: string; count: number; ai_count: number }[];

    const docCountsMap = new Map(docCounts.map(d => [d.project_id, d.count]));
    const aiCountsMap = new Map(docCounts.map(d => [d.project_id, d.ai_count || 0]));

    let withoutDoc = 0;
    let attentionRequired = 0;
    let projectsWithDoc = 0;
    let projectsWithAiReport = 0;

    const categoryDistribution: Record<string, number> = {
      'Web Application': 0,
      'Desktop Application': 0,
      'Mobile Application': 0,
      'AI & Data Project': 0,
      'Backend & Cloud Service': 0,
      'Embedded & Specialized Systems': 0,
    };
    const tagDistribution: Record<string, number> = {};

    projects.forEach((p) => {
      const docCount = docCountsMap.get(p.id) || 0;
      const aiCount = aiCountsMap.get(p.id) || 0;

      if (docCount === 0) withoutDoc++;
      else projectsWithDoc++;

      if (aiCount > 0) projectsWithAiReport++;

      // Count category & tags
      const cat = p.primary_category || 'Web Application';
      categoryDistribution[cat] = (categoryDistribution[cat] || 0) + 1;

      if (p.tags) {
        try {
          const tagsList = JSON.parse(p.tags) as string[];
          tagsList.forEach((tag) => {
            tagDistribution[tag] = (tagDistribution[tag] || 0) + 1;
          });
        } catch {
          // ignore parsing issues
        }
      }

      // Attention Required: hosted project is down, OR active project has no documentation
      let isDown = false;
      if (p.last_health) {
        try {
          const health = JSON.parse(p.last_health);
          if (health && !health.isUp) isDown = true;
        } catch {
          // ignore parse error
        }
      }

      if (isDown || (p.status === 'active' && docCount === 0)) {
        attentionRequired++;
      }
    });

    const projectMetrics: ProjectMetrics = {
      total: totalProjects,
      active: activeProjects,
      completed: completedProjects,
      onHold: onHoldProjects,
      hosted: hostedProjects,
      githubConnected,
      withoutDoc,
      attentionRequired
    };

    // 2. TEAM METRICS
    const members = db.prepare('SELECT * FROM team_members').all() as TeamMemberRow[];
    const totalMembers = members.length;

    // Fetch activity logs in date range
    let queryLogs = 'SELECT * FROM activity_logs';
    const paramsLogs: unknown[] = [];
    if (startDate && endDate) {
      queryLogs += ' WHERE date >= ? AND date <= ?';
      paramsLogs.push(startDate, endDate);
    }
    const logs = db.prepare(queryLogs).all(...paramsLogs) as ActivityLogRow[];

    // Calculate Weekly/Monthly hours
    // Current Week (Monday - Sunday)
    const today = new Date();
    const currentDay = today.getDay();
    const distanceToMonday = currentDay === 0 ? -6 : 1 - currentDay;
    const monday = new Date(today);
    monday.setDate(today.getDate() + distanceToMonday);
    monday.setHours(0,0,0,0);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    sunday.setHours(23,59,59,999);
    
    const weekStartStr = monday.toISOString().split('T')[0];
    const weekEndStr = sunday.toISOString().split('T')[0];

    // Current Month (1st to last day)
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    const monthStartStr = monthStart.toISOString().split('T')[0];
    const monthEndStr = monthEnd.toISOString().split('T')[0];

    let weeklyHours = 0;
    let monthlyHours = 0;
    const activeContrSet = new Set<string>();

    // Group status per member per date to avoid double counting
    const memberDateStatusMap = new Map<string, Set<string>>();

    logs.forEach((logItem) => {
      const hours = activityService.calculateHours(logItem.in_time, logItem.out_time);
      const memberId = logItem.member_id || 'default_member';
      const key = `${memberId}_${logItem.date}`;

      if (!memberDateStatusMap.has(key)) {
        memberDateStatusMap.set(key, new Set());
      }
      memberDateStatusMap.get(key)!.add(logItem.status);

      if (logItem.status === 'working') {
        if (logItem.member_id) {
          activeContrSet.add(logItem.member_id);
        }
        
        // Accumulate Weekly/Monthly hours
        if (logItem.date >= weekStartStr && logItem.date <= weekEndStr) {
          weeklyHours += hours;
        }
        if (logItem.date >= monthStartStr && logItem.date <= monthEndStr) {
          monthlyHours += hours;
        }
      } else if (logItem.status === 'leave') {
        if (logItem.member_id) {
          activeContrSet.add(logItem.member_id);
        }
      }
    });

    const attendanceDates = new Set<string>();
    const leaveDates = new Set<string>();

    memberDateStatusMap.forEach((statuses, key) => {
      // Priority: working > leave
      if (statuses.has('working')) {
        attendanceDates.add(key);
      } else if (statuses.has('leave')) {
        leaveDates.add(key);
      }
    });

    // Calculate Productivity Score
    // For the range, get expected hours per member (e.g. 5 days * 8 hours = 40 hours)
    // If range is not specified, default to last 30 days
    let rangeDays = 5; // default 5 working days
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      const diffTime = Math.abs(end.getTime() - start.getTime());
      rangeDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
      // Estimate working days as ~85% of calendar days
      rangeDays = Math.max(1, Math.round(rangeDays * 0.85));
    }
    const expectedHoursPerMember = rangeDays * 8; // 8 hours per day

    let totalScoreSum = 0;
    let scoredMembersCount = 0;

    members.forEach((m) => {
      if (m.is_active === 1) {
        const memberLogs = logs.filter(l => l.member_id === m.id && l.status === 'working');
        let memberHours = 0;
        memberLogs.forEach(l => {
          memberHours += activityService.calculateHours(l.in_time, l.out_time);
        });

        if (memberHours > 0) {
          const score = Math.min(100, Math.round((memberHours / expectedHoursPerMember) * 100));
          totalScoreSum += score;
          scoredMembersCount++;
        }
      }
    });

    const averageProductivity = scoredMembersCount > 0 ? Math.round(totalScoreSum / scoredMembersCount) : 85;

    const teamMetrics: TeamMetrics = {
      totalMembers,
      activeContributors: activeContrSet.size || Math.min(totalMembers, 1),
      weeklyHours: parseFloat(weeklyHours.toFixed(2)),
      monthlyHours: parseFloat(monthlyHours.toFixed(2)),
      productivityScore: averageProductivity,
      attendanceCount: attendanceDates.size,
      leaveCount: leaveDates.size
    };

    // 3. DEVELOPMENT / GIT METRICS
    let totalCommits = 0;
    let allCommits: CommitActivity[] = [];

    projects.forEach((p) => {
      if (gitService.isGitRepository(p.folder_path)) {
        const count = gitService.getCommitCount(p.folder_path);
        totalCommits += count;

        const commits = gitService.getRecentCommits(p.folder_path, p.name, 10);
        allCommits = [...allCommits, ...commits];
      }
    });

    // Sort commits by date descending, take top 10
    allCommits.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const recentCommits = allCommits.slice(0, 10);

    const docCoverage = totalProjects > 0 ? Math.round((projectsWithDoc / totalProjects) * 100) : 0;
    const aiCoverage = totalProjects > 0 ? Math.round((projectsWithAiReport / totalProjects) * 100) : 0;

    const devMetrics: DevMetrics = {
      totalCommits,
      recentCommits,
      documentationCoverage: docCoverage,
      aiReportCoverage: aiCoverage
    };

    return {
      projectMetrics,
      teamMetrics,
      devMetrics,
      categoryDistribution,
      tagDistribution
    };
  }

  /**
   * Compiles per-project analytics: git stats, activity hours, storage info.
   */
  async getProjectAnalytics(projectId: string): Promise<ProjectAnalytics | null> {
    const db = getDatabase();
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId) as ProjectRow | undefined;
    if (!project) return null;

    // Git stats
    const isRepo = gitService.isGitRepository(project.folder_path);
    let gitStats: ProjectGitStats = {
      isRepo,
      commitCount: 0,
      contributorsCount: 0,
      recentCommits: [],
      lastCommitDate: null,
    };

    if (isRepo) {
      const commitCount = gitService.getCommitCount(project.folder_path);
      const contributors = gitService.getContributorsCount(project.folder_path);
      const commits = gitService.getRecentCommits(project.folder_path, project.name, 10);
      const lastDate = commits.length > 0 ? commits[0].date : null;

      gitStats = {
        isRepo: true,
        commitCount,
        contributorsCount: contributors,
        recentCommits: commits,
        lastCommitDate: lastDate,
      };
    }

    // Activity stats
    const activityLogs = activityService.getLogsByProject(projectId, 9999);
    let totalHours = 0;
    activityLogs.forEach((l) => {
      if (l.status === 'working') totalHours += l.totalHours;
    });

    const lastActivity = activityLogs.length > 0
      ? activityLogs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0].date
      : null;

    const activityStats: ProjectActivityStats = {
      totalHours: parseFloat(totalHours.toFixed(2)),
      logEntries: activityLogs.length,
      lastActivityDate: lastActivity,
      recentLogs: activityLogs.slice(0, 10),
    };

    // Storage stats
    let storageStats: import('../src/types/Explorer').ProjectStorageStats | null = null;
    try {
      const result = projectScannerService.scanProject(project.folder_path);
      storageStats = result.stats;
    } catch {
      // Storage scan may fail if folder doesn't exist
    }

    return {
      projectId: project.id,
      projectName: project.name,
      git: gitStats,
      activity: activityStats,
      storage: storageStats,
    };
  }

  /**
   * Exports comprehensive multi-sheet Excel analytics report.
   */
  async exportAnalyticsExcel(startDate: string, endDate: string, savePath: string): Promise<boolean> {
    try {
      const db = getDatabase();
      const summary = await this.getSummary(startDate, endDate);
      
      const members = db.prepare('SELECT * FROM team_members').all() as TeamMemberRow[];
      
      let queryLogs = 'SELECT * FROM activity_logs';
      const paramsLogs: unknown[] = [];
      if (startDate && endDate) {
        queryLogs += ' WHERE date >= ? AND date <= ?';
        paramsLogs.push(startDate, endDate);
      }
      const logs = db.prepare(queryLogs).all(...paramsLogs) as ActivityLogRow[];

      const docCounts = db.prepare(`
        SELECT project_id, COUNT(*) as count, SUM(is_ai_generated) as ai_count 
        FROM documents 
        GROUP BY project_id
      `).all() as { project_id: string; count: number; ai_count: number }[];

      const docCountsMap = new Map(docCounts.map(d => [d.project_id, d.count]));

      let rangeDays = 5; // default 5 working days
      if (startDate && endDate) {
        const start = new Date(startDate);
        const end = new Date(endDate);
        const diffTime = Math.abs(end.getTime() - start.getTime());
        rangeDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
        // Estimate working days as ~85% of calendar days
        rangeDays = Math.max(1, Math.round(rangeDays * 0.85));
      }
      const expectedHoursPerMember = rangeDays * 8; // 8 hours per day

      const workbook = new ExcelJS.Workbook();
      
      // ----------------------------------------------------
      // SHEET 1: DASHBOARD SUMMARY
      // ----------------------------------------------------
      const sheet1 = workbook.addWorksheet('Overview Summary');
      
      sheet1.columns = [
        { header: 'Metric', key: 'metric', width: 30 },
        { header: 'Value', key: 'value', width: 20 },
        { header: 'Description', key: 'description', width: 45 }
      ];

      // Title Block
      sheet1.addRow(['PROJECT MANAGER - ANALYTICS REPORT']).font = { bold: true, size: 14 };
      sheet1.addRow([`Report Period: ${startDate} to ${endDate}`]).font = { italic: true, size: 10 };
      sheet1.addRow([]); // Blank row

      const headerRow1 = sheet1.addRow(['Metric Name', 'Aggregated Value', 'Metric Summary / Context']);
      headerRow1.height = 24;
      headerRow1.font = { name: 'Segoe UI', size: 11, bold: true, color: { argb: 'FFFFFF' } };
      headerRow1.alignment = { vertical: 'middle' };
      headerRow1.eachCell(c => {
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '1F4E78' } };
      });

      const addMetricRow = (s: ExcelJS.Worksheet, name: string, val: unknown, desc: string) => {
        const row = s.addRow([name, val, desc]);
        row.height = 20;
        row.font = { name: 'Segoe UI', size: 10 };
        row.getCell(2).alignment = { horizontal: 'center' };
        row.eachCell(c => {
          c.border = {
            top: { style: 'thin', color: { argb: 'E0E0E0' } },
            left: { style: 'thin', color: { argb: 'E0E0E0' } },
            bottom: { style: 'thin', color: { argb: 'E0E0E0' } },
            right: { style: 'thin', color: { argb: 'E0E0E0' } }
          };
        });
      };

      // Add project metrics
      addMetricRow(sheet1, 'Total Cataloged Projects', summary.projectMetrics.total, 'Count of all registered repositories and applications.');
      addMetricRow(sheet1, 'Active Projects', summary.projectMetrics.active, 'Projects currently marked as work-in-progress.');
      addMetricRow(sheet1, 'Completed Projects', summary.projectMetrics.completed, 'Finished applications.');
      addMetricRow(sheet1, 'On-Hold Projects', summary.projectMetrics.onHold, 'Deferred or paused projects.');
      addMetricRow(sheet1, 'Hosted Implementations', summary.projectMetrics.hosted, 'Projects deployed live with health monitoring URL.');
      addMetricRow(sheet1, 'GitHub Linked Repositories', summary.projectMetrics.githubConnected, 'Projects connected to online GitHub metadata.');
      addMetricRow(sheet1, 'Projects Lacking Documents', summary.projectMetrics.withoutDoc, 'Projects without any files in attachments.');
      addMetricRow(sheet1, 'Projects Requiring Attention', summary.projectMetrics.attentionRequired, 'Projects either deployed & down, or active & docless.');

      sheet1.addRow([]); // Blank row
      sheet1.addRow(['TEAM PERFORMANCE METRICS']).font = { bold: true, size: 12 };
      sheet1.addRow([]);

      const headerRow2 = sheet1.addRow(['Team Metric', 'Value', 'Context']);
      headerRow2.height = 24;
      headerRow2.font = { name: 'Segoe UI', size: 11, bold: true, color: { argb: 'FFFFFF' } };
      headerRow2.eachCell(c => c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '375623' } });

      addMetricRow(sheet1, 'Total Registered Team Members', summary.teamMetrics.totalMembers, 'Total headcount registered in organization workspace.');
      addMetricRow(sheet1, 'Active Contributors (Period)', summary.teamMetrics.activeContributors, 'Contributors logging hours or commits during this timeframe.');
      addMetricRow(sheet1, 'Hours Worked (Current Week)', `${summary.teamMetrics.weeklyHours} hrs`, 'Total hours logged during the active calendar week.');
      addMetricRow(sheet1, 'Hours Worked (Current Month)', `${summary.teamMetrics.monthlyHours} hrs`, 'Total hours logged during the active calendar month.');
      addMetricRow(sheet1, 'Overall Productivity Score', `${summary.teamMetrics.productivityScore}%`, 'Aggregate productivity rating based on working logs (target 8h/day).');
      addMetricRow(sheet1, 'Total Attendance Days Logged', summary.teamMetrics.attendanceCount, 'Sum of all working day entries logged in range.');
      addMetricRow(sheet1, 'Total Leave Days Taken', summary.teamMetrics.leaveCount, 'Sum of all personal leave day entries logged in range.');

      sheet1.addRow([]); // Blank row
      sheet1.addRow(['DEVELOPMENT METRICS']).font = { bold: true, size: 12 };
      sheet1.addRow([]);

      const headerRow3 = sheet1.addRow(['Velocity Metric', 'Value', 'Context']);
      headerRow3.height = 24;
      headerRow3.font = { name: 'Segoe UI', size: 11, bold: true, color: { argb: 'FFFFFF' } };
      headerRow3.eachCell(c => c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '7030A0' } });

      addMetricRow(sheet1, 'Total Code Commits', summary.devMetrics.totalCommits, 'All-time commit count compiled recursively across git repos.');
      addMetricRow(sheet1, 'Documentation Coverage', `${summary.devMetrics.documentationCoverage}%`, 'Percentage of projects having at least one attached document.');
      addMetricRow(sheet1, 'AI Report Coverage', `${summary.devMetrics.aiReportCoverage}%`, 'Percentage of projects having an Ollama AI-generated report.');


      // ----------------------------------------------------
      // SHEET 2: PROJECTS DIRECTORY
      // ----------------------------------------------------
      const sheet2 = workbook.addWorksheet('Projects List');
      sheet2.views = [{ state: 'frozen', ySplit: 1 }];
      
      sheet2.columns = [
        { header: 'Project Name', key: 'name', width: 22 },
        { header: 'Primary Category', key: 'primaryCategory', width: 24 },
        { header: 'Tags', key: 'tags', width: 28 },
        { header: 'Type', key: 'type', width: 14 },
        { header: 'Status', key: 'status', width: 14 },
        { header: 'GitHub Linked', key: 'github', width: 15 },
        { header: 'Hosted Deploy', key: 'hosted', width: 15 },
        { header: 'Hosted URL', key: 'url', width: 30 },
        { header: 'Attached Docs', key: 'docs', width: 15 }
      ];

      const headerRowList = sheet2.getRow(1);
      headerRowList.height = 26;
      headerRowList.font = { name: 'Segoe UI', size: 11, bold: true, color: { argb: 'FFFFFF' } };
      headerRowList.eachCell(c => c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '1F4E78' } });

      const projectsList = db.prepare('SELECT * FROM projects').all() as ProjectRow[];
      
      projectsList.forEach((p) => {
        const docCount = docCountsMap.get(p.id) || 0;
        let pTags = '';
        try {
          if (p.tags) {
            pTags = (JSON.parse(p.tags) as string[]).join(', ');
          }
        } catch {
          // ignore
        }

        const row = sheet2.addRow({
          name: p.name,
          primaryCategory: p.primary_category || 'Web Application',
          tags: pTags,
          type: p.type.toUpperCase(),
          status: p.status ? p.status.toUpperCase() : 'ACTIVE',
          github: p.is_on_github === 1 ? 'Yes' : 'No',
          hosted: p.is_hosted === 1 ? 'Yes' : 'No',
          url: p.hosted_url || '—',
          docs: docCount
        });
        row.height = 20;
        row.font = { name: 'Segoe UI', size: 10 };
        row.getCell(4).alignment = { horizontal: 'center' }; // Type
        row.getCell(5).alignment = { horizontal: 'center' }; // Status
        row.getCell(6).alignment = { horizontal: 'center' }; // GitHub
        row.getCell(7).alignment = { horizontal: 'center' }; // Hosted
        row.getCell(9).alignment = { horizontal: 'center' }; // Docs

        // Color coding status
        const statusCell = row.getCell(5);
        if (p.status === 'completed') {
          statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'E2EFDA' } }; // green
          statusCell.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: '375623' } };
        } else if (p.status === 'on-hold') {
          statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF2CC' } }; // yellow
          statusCell.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: '7F6000' } };
        } else {
          statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'DDEBF7' } }; // blue
          statusCell.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: '1F4E78' } };
        }

        row.eachCell(c => {
          c.border = {
            top: { style: 'thin', color: { argb: 'E0E0E0' } },
            left: { style: 'thin', color: { argb: 'E0E0E0' } },
            bottom: { style: 'thin', color: { argb: 'E0E0E0' } },
            right: { style: 'thin', color: { argb: 'E0E0E0' } }
          };
        });
      });


      // ----------------------------------------------------
      // SHEET 3: TEAM TIMESHEET
      // ----------------------------------------------------
      const sheet3 = workbook.addWorksheet('Team Timesheet');
      sheet3.views = [{ state: 'frozen', ySplit: 1 }];

      sheet3.columns = [
        { header: 'Contributor', key: 'name', width: 22 },
        { header: 'Role', key: 'role', width: 18 },
        { header: 'Email Address', key: 'email', width: 25 },
        { header: 'Worked Hours', key: 'hours', width: 15 },
        { header: 'Attendance Days', key: 'days', width: 16 },
        { header: 'Leave Days', key: 'leaves', width: 15 },
        { header: 'Productivity %', key: 'score', width: 15 }
      ];

      const headerRowTeam = sheet3.getRow(1);
      headerRowTeam.height = 26;
      headerRowTeam.font = { name: 'Segoe UI', size: 11, bold: true, color: { argb: 'FFFFFF' } };
      headerRowTeam.eachCell(c => c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '375623' } });

      members.forEach((m) => {
        const mLogs = logs.filter(l => l.member_id === m.id);
        let mHours = 0;
        const attendanceDates = new Set<string>();
        const leaveDates = new Set<string>();

        mLogs.forEach(l => {
          if (l.status === 'working') {
            attendanceDates.add(l.date);
            mHours += activityService.calculateHours(l.in_time, l.out_time);
          } else if (l.status === 'leave') {
            leaveDates.add(l.date);
          }
        });

        const mAttendance = attendanceDates.size;
        const mLeaves = leaveDates.size;

        const score = Math.min(100, Math.round((mHours / expectedHoursPerMember) * 100));

        const row = sheet3.addRow({
          name: m.name,
          role: m.role,
          email: m.email || '—',
          hours: parseFloat(mHours.toFixed(2)),
          days: mAttendance,
          leaves: mLeaves,
          score: m.is_active === 1 ? `${score}%` : 'INACTIVE'
        });
        
        row.height = 20;
        row.font = { name: 'Segoe UI', size: 10 };
        row.getCell(4).alignment = { horizontal: 'center' };
        row.getCell(5).alignment = { horizontal: 'center' };
        row.getCell(6).alignment = { horizontal: 'center' };
        row.getCell(7).alignment = { horizontal: 'center' };
        
        row.eachCell(c => {
          c.border = {
            top: { style: 'thin', color: { argb: 'E0E0E0' } },
            left: { style: 'thin', color: { argb: 'E0E0E0' } },
            bottom: { style: 'thin', color: { argb: 'E0E0E0' } },
            right: { style: 'thin', color: { argb: 'E0E0E0' } }
          };
        });
      });


      // ----------------------------------------------------
      // SHEET 4: RECENT COMMITS FEED
      // ----------------------------------------------------
      const sheet4 = workbook.addWorksheet('Recent Commits');
      sheet4.views = [{ state: 'frozen', ySplit: 1 }];

      sheet4.columns = [
        { header: 'Project', key: 'project', width: 20 },
        { header: 'Hash', key: 'hash', width: 12 },
        { header: 'Author', key: 'author', width: 18 },
        { header: 'Date', key: 'date', width: 22 },
        { header: 'Commit Message', key: 'message', width: 50 }
      ];

      const headerRowCommits = sheet4.getRow(1);
      headerRowCommits.height = 26;
      headerRowCommits.font = { name: 'Segoe UI', size: 11, bold: true, color: { argb: 'FFFFFF' } };
      headerRowCommits.eachCell(c => c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '7030A0' } });

      summary.devMetrics.recentCommits.forEach((commit) => {
        const row = sheet4.addRow({
          project: commit.projectName,
          hash: commit.hash,
          author: commit.author,
          date: new Date(commit.date).toLocaleString(),
          message: commit.message
        });
        row.height = 20;
        row.font = { name: 'Segoe UI', size: 10 };
        row.getCell(2).alignment = { horizontal: 'center' };
        row.getCell(4).alignment = { horizontal: 'center' };

        row.eachCell(c => {
          c.border = {
            top: { style: 'thin', color: { argb: 'E0E0E0' } },
            left: { style: 'thin', color: { argb: 'E0E0E0' } },
            bottom: { style: 'thin', color: { argb: 'E0E0E0' } },
            right: { style: 'thin', color: { argb: 'E0E0E0' } }
          };
        });
      });

      // Write multi-sheet Excel workbook to file
      const buffer = await workbook.xlsx.writeBuffer();
      const nodeBuffer = Buffer.from(buffer);
      await fs.promises.writeFile(savePath, nodeBuffer);
      
      log.info(`[Analytics] Excel exported to ${savePath}`);
      return true;
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[Analytics] Export to Excel failed:', error);
      throw error;
    }
  }
}

export const analyticsService = new AnalyticsService();
