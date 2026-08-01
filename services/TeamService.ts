import { getDatabase } from '../database/db';
import { v4 as uuidv4 } from 'uuid';
import log from 'electron-log';
import { TeamMember, TeamMemberPayload } from '../src/types/Team';
import { TeamMemberRow } from '../database/schema';

export class TeamService {
  /**
   * Retrieves all team members from the database.
   */
  list(): TeamMember[] {
    const db = getDatabase();
    const rows = db.prepare('SELECT * FROM team_members ORDER BY name ASC').all() as TeamMemberRow[];
    
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      role: row.role,
      email: row.email,
      avatar: row.avatar,
      isActive: row.is_active === 1,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  /**
   * Creates a new team member.
   */
  create(payload: TeamMemberPayload): TeamMember {
    const db = getDatabase();
    const id = uuidv4();
    const now = new Date().toISOString();
    const isActive = payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : 1;
    const avatar = payload.avatar || this.getRandomAvatarColor();
    
    db.prepare(`
      INSERT INTO team_members (id, name, role, email, avatar, is_active, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      payload.name,
      payload.role,
      payload.email || null,
      avatar,
      isActive,
      now,
      now
    );
    
    log.info(`[Team] Created team member ${payload.name} (${id})`);
    
    return {
      id,
      name: payload.name,
      role: payload.role,
      email: payload.email || null,
      avatar,
      isActive: isActive === 1,
      createdAt: now,
      updatedAt: now,
    };
  }

  /**
   * Updates an existing team member.
   */
  update(id: string, payload: Partial<TeamMemberPayload>): TeamMember {
    const db = getDatabase();
    const existing = db.prepare('SELECT * FROM team_members WHERE id = ?').get(id) as TeamMemberRow;
    
    if (!existing) {
      throw new Error(`Team member with ID ${id} not found`);
    }
    
    const name = payload.name !== undefined ? payload.name : existing.name;
    const role = payload.role !== undefined ? payload.role : existing.role;
    const email = payload.email !== undefined ? payload.email : existing.email;
    const avatar = payload.avatar !== undefined ? payload.avatar : existing.avatar;
    const isActive = payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : existing.is_active;
    const now = new Date().toISOString();
    
    db.prepare(`
      UPDATE team_members
      SET name = ?, role = ?, email = ?, avatar = ?, is_active = ?, updated_at = ?
      WHERE id = ?
    `).run(
      name,
      role,
      email,
      avatar,
      isActive,
      now,
      id
    );
    
    log.info(`[Team] Updated team member ${name} (${id})`);
    
    return {
      id,
      name,
      role,
      email,
      avatar,
      isActive: isActive === 1,
      createdAt: existing.created_at,
      updatedAt: now,
    };
  }

  /**
   * Deletes a team member.
   */
  delete(id: string): boolean {
    const db = getDatabase();
    db.prepare('DELETE FROM team_members WHERE id = ?').run(id);
    log.info(`[Team] Deleted team member ${id}`);
    return true;
  }

  /**
   * Helper to return a random aesthetic tailwind color name.
   */
  private getRandomAvatarColor(): string {
    const colors = ['indigo', 'emerald', 'blue', 'purple', 'rose', 'amber', 'pink', 'teal'];
    const idx = Math.floor(Math.random() * colors.length);
    return colors[idx];
  }
}

export const teamService = new TeamService();
