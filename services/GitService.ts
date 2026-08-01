import { execSync } from 'child_process';
import path from 'path';
import fs from 'fs';
import log from 'electron-log';
import { CommitActivity } from '../src/types/Analytics';

export class GitService {
  /**
   * Helper to check if a directory is a Git repository.
   */
  isGitRepository(folderPath: string): boolean {
    if (!folderPath) return false;
    try {
      const gitPath = path.join(folderPath, '.git');
      return fs.existsSync(gitPath);
    } catch (e) {
      return false;
    }
  }

  /**
   * Gets the total commit count of a local repository.
   */
  getCommitCount(folderPath: string): number {
    if (!this.isGitRepository(folderPath)) return 0;
    try {
      const output = execSync('git rev-list --count HEAD', {
        cwd: folderPath,
        stdio: ['ignore', 'pipe', 'ignore'],
        timeout: 5000
      });
      return parseInt(output.toString().trim(), 10) || 0;
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.debug(`[GitService] getCommitCount failed for ${folderPath}: ${(e as Error).message}`);
      return 0;
    }
  }

  /**
   * Gets recent commits from a local repository.
   */
  getRecentCommits(folderPath: string, projectName: string, limit = 10): CommitActivity[] {
    if (!this.isGitRepository(folderPath)) return [];
    try {
      // Output format: hash|author|date|message
      // Note: we use standard date format in git which can be parsed by JS Date
      const output = execSync(`git log -n ${limit} --pretty=format:"%h|%an|%ad|%s"`, {
        cwd: folderPath,
        stdio: ['ignore', 'pipe', 'ignore'],
        timeout: 5000
      });
      
      const lines = output.toString().split('\n').filter(Boolean);
      return lines.map((line) => {
        const parts = line.split('|');
        const hash = parts[0] || '';
        const author = parts[1] || '';
        const dateRaw = parts[2] || '';
        const message = parts.slice(3).join('|') || ''; // join back in case message had pipe
        
        let date = new Date().toISOString();
        try {
          if (dateRaw) {
            date = new Date(dateRaw).toISOString();
          }
        } catch {
          // fallback
        }

        return {
          hash,
          author,
          date,
          message,
          projectName
        };
      });
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.debug(`[GitService] getRecentCommits failed for ${folderPath}: ${(e as Error).message}`);
      return [];
    }
  }

  /**
   * Gets list of authors and commit counts to measure contributor activity.
   */
  getContributorsCount(folderPath: string): number {
    if (!this.isGitRepository(folderPath)) return 0;
    try {
      const output = execSync('git log --pretty="%an"', {
        cwd: folderPath,
        stdio: ['ignore', 'pipe', 'ignore'],
        timeout: 5000
      });
      const lines = output.toString().split('\n').map(l => l.trim()).filter(Boolean);
      const authors = new Set(lines);
      return authors.size;
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.debug(`[GitService] getContributorsCount failed: ${(e as Error).message}`);
      return 0;
    }
  }
}

export const gitService = new GitService();
