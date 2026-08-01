import { getDatabase } from '../database/db';
import { v4 as uuidv4 } from 'uuid';
import log from 'electron-log';
import ExcelJS from 'exceljs';
import fs from 'fs';
import { ActivityLog, ActivityLogPayload, WeeklySummary } from '../src/types/Activity';
import { ActivityLogRow } from '../database/schema';

export class ActivityService {
  /**
   * Calculates total working hours from inTime and outTime strings (HH:MM).
   * Returns decimal hours (e.g. 8.5) or 0 if times are missing/invalid.
   */
  calculateHours(inTime: string | null, outTime: string | null): number {
    if (!inTime || !outTime) return 0;
    try {
      const [inH, inM] = inTime.split(':').map(Number);
      const [outH, outM] = outTime.split(':').map(Number);
      
      if (isNaN(inH) || isNaN(inM) || isNaN(outH) || isNaN(outM)) return 0;
      
      const inMinutes = inH * 60 + inM;
      let outMinutes = outH * 60 + outM;
      
      if (outMinutes < inMinutes) {
        // If adding 12 hours makes it after In Time, assume it crosses to PM (e.g. 9 to 6 is 9 AM to 6 PM)
        if (outMinutes + 12 * 60 > inMinutes) {
          outMinutes += 12 * 60;
        }
      }
      
      if (outMinutes <= inMinutes) return 0;
      
      const diff = outMinutes - inMinutes;
      return parseFloat((diff / 60).toFixed(2));
    } catch (e) {
      log.error('[Activity] Error calculating hours:', e);
      return 0;
    }
  }

  /**
   * Retrieves activity logs within a given date range (YYYY-MM-DD),
   * joining with the projects table to fetch the project name.
   */
  getLogs(startDate?: string, endDate?: string): ActivityLog[] {
    const db = getDatabase();
    
    let query = `
      SELECT al.*, p.name as project_name, tm.name as member_name 
      FROM activity_logs al
      LEFT JOIN projects p ON al.project_id = p.id
      LEFT JOIN team_members tm ON al.member_id = tm.id
    `;
    const params: unknown[] = [];
    
    if (startDate && endDate) {
      query += ` WHERE al.date >= ? AND al.date <= ?`;
      params.push(startDate, endDate);
    } else if (startDate) {
      query += ` WHERE al.date >= ?`;
      params.push(startDate);
    } else if (endDate) {
      query += ` WHERE al.date <= ?`;
      params.push(endDate);
    }
    
    query += ` ORDER BY al.date ASC, al.in_time ASC`;
    
    const rows = db.prepare(query).all(...params) as any[];
    
    return rows.map((row) => ({
      id: row.id,
      date: row.date,
      inTime: row.in_time,
      outTime: row.out_time,
      description: row.description,
      status: row.status,
      projectId: row.project_id,
      projectName: row.project_name,
      memberId: row.member_id,
      memberName: row.member_name,
      totalHours: this.calculateHours(row.in_time, row.out_time),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  /**
   * Retrieves activity logs filtered by project ID.
   */
  getLogsByProject(projectId: string, limit = 20): ActivityLog[] {
    const db = getDatabase();
    const rows = db.prepare(`
      SELECT al.*, p.name as project_name, tm.name as member_name
      FROM activity_logs al
      LEFT JOIN projects p ON al.project_id = p.id
      LEFT JOIN team_members tm ON al.member_id = tm.id
      WHERE al.project_id = ?
      ORDER BY al.date DESC, al.in_time DESC
      LIMIT ?
    `).all(projectId, limit) as any[];

    return rows.map((row) => ({
      id: row.id,
      date: row.date,
      inTime: row.in_time,
      outTime: row.out_time,
      description: row.description,
      status: row.status,
      projectId: row.project_id,
      projectName: row.project_name,
      memberId: row.member_id,
      memberName: row.member_name,
      totalHours: this.calculateHours(row.in_time, row.out_time),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  /**
   * Gets total hours logged for a specific project.
   */
  getTotalHoursByProject(projectId: string): number {
    const logs = this.getLogsByProject(projectId, 9999);
    let total = 0;
    logs.forEach((l) => {
      if (l.status === 'working') {
        total += l.totalHours;
      }
    });
    return parseFloat(total.toFixed(2));
  }

  /**
   * Creates a new daily activity log entry.
   */
  create(payload: ActivityLogPayload): ActivityLog {
    const db = getDatabase();
    const id = uuidv4();
    const now = new Date().toISOString();
    
    db.prepare(`
      INSERT INTO activity_logs (id, date, in_time, out_time, description, status, project_id, member_id, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      payload.date,
      payload.inTime,
      payload.outTime,
      payload.description,
      payload.status,
      payload.projectId,
      payload.memberId || null,
      now,
      now
    );
    
    log.info(`[Activity] Created log entry ${id} for ${payload.date}`);
    
    // Fetch and return the newly created record (joined)
    const logs = this.getLogs(payload.date, payload.date);
    const createdLog = logs.find(l => l.id === id);
    if (!createdLog) {
      throw new Error('Failed to retrieve created activity log');
    }
    return createdLog;
  }

  /**
   * Updates an existing activity log entry.
   */
  update(id: string, payload: Partial<ActivityLogPayload>): ActivityLog {
    const db = getDatabase();
    const existing = db.prepare('SELECT * FROM activity_logs WHERE id = ?').get(id) as ActivityLogRow;
    
    if (!existing) {
      throw new Error(`Activity log with ID ${id} not found`);
    }
    
    const date = payload.date !== undefined ? payload.date : existing.date;
    const inTime = payload.inTime !== undefined ? payload.inTime : existing.in_time;
    const outTime = payload.outTime !== undefined ? payload.outTime : existing.out_time;
    const description = payload.description !== undefined ? payload.description : existing.description;
    const status = payload.status !== undefined ? payload.status : existing.status;
    const projectId = payload.projectId !== undefined ? payload.projectId : existing.project_id;
    const memberId = payload.memberId !== undefined ? payload.memberId : existing.member_id;
    const now = new Date().toISOString();
    
    db.prepare(`
      UPDATE activity_logs
      SET date = ?, in_time = ?, out_time = ?, description = ?, status = ?, project_id = ?, member_id = ?, updated_at = ?
      WHERE id = ?
    `).run(
      date,
      inTime,
      outTime,
      description,
      status,
      projectId,
      memberId,
      now,
      id
    );
    
    log.info(`[Activity] Updated log entry ${id}`);
    
    const logs = this.getLogs(date, date);
    const updatedLog = logs.find(l => l.id === id);
    if (!updatedLog) {
      throw new Error('Failed to retrieve updated activity log');
    }
    return updatedLog;
  }

  /**
   * Deletes an activity log entry.
   */
  delete(id: string): boolean {
    const db = getDatabase();
    db.prepare('DELETE FROM activity_logs WHERE id = ?').run(id);
    log.info(`[Activity] Deleted log entry ${id}`);
    return true;
  }

  /**
   * Exports weekly logs to a styled Excel sheet using exceljs.
   */
  async exportWeeklyExcel(startDate: string, endDate: string, savePath: string): Promise<boolean> {
    try {
      const logs = this.getLogs(startDate, endDate);
      
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Weekly Activity Log');

      // Frozen header row
      worksheet.views = [
        { state: 'frozen', ySplit: 1 }
      ];

      // Define Columns
      worksheet.columns = [
        { header: 'Date', key: 'date', width: 14 },
        { header: 'Contributor', key: 'memberName', width: 20 },
        { header: 'In Time', key: 'inTime', width: 12 },
        { header: 'Out Time', key: 'outTime', width: 12 },
        { header: 'Total Hours', key: 'totalHours', width: 14 },
        { header: 'Activity Description', key: 'description', width: 45 },
        { header: 'Status', key: 'status', width: 18 },
        { header: 'Project Name', key: 'projectName', width: 22 }
      ];

      // Header style
      const headerRow = worksheet.getRow(1);
      headerRow.height = 26;
      headerRow.font = { name: 'Segoe UI', size: 11, bold: true, color: { argb: 'FFFFFF' } };
      headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
      
      // Give headers a modern dark navy background
      headerRow.eachCell((cell) => {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: '1F4E78' }
        };
        cell.border = {
          top: { style: 'thin', color: { argb: '1F4E78' } },
          left: { style: 'thin', color: { argb: 'FFFFFF' } },
          bottom: { style: 'medium', color: { argb: '16365C' } },
          right: { style: 'thin', color: { argb: 'FFFFFF' } }
        };
      });

      // Styling Helpers
      const thinBorderColor = { argb: 'D9D9D9' };
      const cellBorders: Partial<ExcelJS.Borders> = {
        top: { style: 'thin', color: thinBorderColor },
        left: { style: 'thin', color: thinBorderColor },
        bottom: { style: 'thin', color: thinBorderColor },
        right: { style: 'thin', color: thinBorderColor }
      };

      // Add data rows
      logs.forEach((logItem) => {
        let statusText = 'Working Day';
        if (logItem.status === 'holiday') statusText = 'Common Holiday';
        if (logItem.status === 'leave') statusText = 'Personal Leave';

        const row = worksheet.addRow({
          date: logItem.date,
          memberName: logItem.memberName || 'General',
          inTime: logItem.inTime || '-',
          outTime: logItem.outTime || '-',
          totalHours: logItem.status === 'working' ? (logItem.totalHours || 0) : 0,
          description: logItem.description,
          status: statusText,
          projectName: logItem.projectName || 'General / None'
        });

        row.height = 22;
        
        // Base Font & Alignment
        row.font = { name: 'Segoe UI', size: 10 };
        
        // Align columns appropriately
        row.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' }; // Date
        row.getCell(2).alignment = { horizontal: 'left', vertical: 'middle' }; // Contributor
        row.getCell(3).alignment = { horizontal: 'center', vertical: 'middle' }; // In Time
        row.getCell(4).alignment = { horizontal: 'center', vertical: 'middle' }; // Out Time
        row.getCell(5).alignment = { horizontal: 'center', vertical: 'middle' }; // Total Hours
        row.getCell(6).alignment = { horizontal: 'left', vertical: 'middle', wrapText: true }; // Description
        row.getCell(7).alignment = { horizontal: 'center', vertical: 'middle' }; // Status
        row.getCell(8).alignment = { horizontal: 'left', vertical: 'middle' }; // Project

        // Apply borders & conditional color coding based on status
        row.eachCell((cell, colNumber) => {
          cell.border = cellBorders;
          
          if (logItem.status === 'holiday') {
            // Light green background, dark green text
            cell.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'E2EFDA' }
            };
            cell.font = { name: 'Segoe UI', size: 10, color: { argb: '375623' } };
          } else if (logItem.status === 'leave') {
            // Light red background, dark red text
            cell.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FCE4D6' }
            };
            cell.font = { name: 'Segoe UI', size: 10, color: { argb: 'C65911' } };
          }
        });
      });

      // Add summary section
      const dataEndRow = worksheet.rowCount;
      worksheet.addRow([]); // Blank row
      worksheet.addRow([]); // Blank row

      const summaryStartRow = worksheet.rowCount + 1;

      // Group status per date to avoid double counting
      const dateStatusMap = new Map<string, Set<string>>();
      logs.forEach((logItem) => {
        if (!dateStatusMap.has(logItem.date)) {
          dateStatusMap.set(logItem.date, new Set());
        }
        dateStatusMap.get(logItem.date)!.add(logItem.status);
      });

      let workingDays = 0;
      let holidayDays = 0;
      let leaveDays = 0;

      dateStatusMap.forEach((statuses) => {
        // Priority: working > holiday > leave
        if (statuses.has('working')) {
          workingDays++;
        } else if (statuses.has('holiday')) {
          holidayDays++;
        } else if (statuses.has('leave')) {
          leaveDays++;
        }
      });

      // Create beautiful summaries
      const summaryLabels = [
        { label: 'Total Working Days', value: workingDays, color: '1F4E78' },
        { label: 'Total Common Holidays', value: holidayDays, color: '375623' },
        { label: 'Total Personal Leave Days', value: leaveDays, color: 'C65911' },
        { label: 'Total Weekly Working Hours', formula: `SUM(E2:E${dataEndRow})`, color: '1F4E78', isHours: true }
      ];

      summaryLabels.forEach((item, index) => {
        const cellValue = 'value' in item ? item.value : { formula: item.formula };
        const sRow = worksheet.addRow([item.label, cellValue]);
        sRow.height = 22;
        sRow.font = { name: 'Segoe UI', size: 10, bold: true };
        
        // Align label Left, formula cell Center
        sRow.getCell(1).alignment = { horizontal: 'left', vertical: 'middle' };
        sRow.getCell(2).alignment = { horizontal: 'center', vertical: 'middle' };
        
        // Add styling and borders
        const sCell1 = sRow.getCell(1);
        const sCell2 = sRow.getCell(2);
        
        sCell1.border = cellBorders;
        sCell2.border = cellBorders;

        sCell1.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'F2F2F2' }
        };
        sCell2.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'F2F2F2' }
        };

        sCell2.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: item.color } };
        
        if (item.isHours) {
          sCell2.numFmt = '0.00';
        }
      });

      // Auto-fit column widths (with safety padding)
      worksheet.columns.forEach((column) => {
        let maxLen = 0;
        column.eachCell!({ includeEmpty: true }, (cell) => {
          // If the cell contains a formula, estimate length by its key or formula
          let valStr = '';
          if (cell.value && typeof cell.value === 'object' && 'formula' in cell.value) {
            valStr = '00.00'; // typical length of decimal hours
          } else {
            valStr = cell.value ? cell.value.toString() : '';
          }
          if (valStr.length > maxLen) {
            maxLen = valStr.length;
          }
        });
        column.width = Math.max(maxLen + 4, 12);
      });

      // Save workbook to file
      const buffer = await workbook.xlsx.writeBuffer();
      const nodeBuffer = Buffer.from(buffer);
      await fs.promises.writeFile(savePath, nodeBuffer);
      
      log.info(`[Activity] Excel exported to ${savePath}`);
      return true;
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[Activity] Export to Excel failed:', error);
      throw error;
    }
  }
}

export const activityService = new ActivityService();
