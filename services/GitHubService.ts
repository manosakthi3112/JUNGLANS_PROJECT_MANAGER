import axios from 'axios';
import log from 'electron-log';
import type {
  GitHubUser,
  GitHubTokenScope,
  GitHubRepo,
  GitHubBranch,
  GitHubCommit,
  GitHubFileEntry,
} from '../src/types/GitHub';

export interface GitHubRepoData {
  name: string;
  fullName: string;
  description: string | null;
  language: string | null;
  stars: number;
  forks: number;
  openIssues: number;
  visibility: string;
  defaultBranch: string;
  homepage: string | null;
  hasPages: boolean;
  pushedAt: string;
  createdAt: string;
  updatedAt: string;
  topics: string[];
  license: string | null;
}

export interface GitHubPagesInfo {
  hasPages: boolean;
  pagesUrl?: string;
  customDomain?: string | null;
}

export class GitHubService {
  private baseUrl = 'https://api.github.com';
  private token: string | null = null;

  setToken(token: string): void {
    this.token = token;
  }

  getToken(): string | null {
    return this.token;
  }

  private getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github.v3+json',
      'User-Agent': 'ProjectManager-Desktop',
    };
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }
    return headers;
  }

  parseGitHubUrl(url: string): { owner: string; repo: string } | null {
    const patterns = [
      /github\.com\/([^\/]+)\/([^\/\s#?]+)/,
      /github\.com:([^\/]+)\/([^\/\s#?.]+)/,
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) {
        return { owner: match[1], repo: match[2].replace(/\.git$/, '') };
      }
    }
    return null;
  }

  async validateRepo(url: string): Promise<boolean> {
    const parsed = this.parseGitHubUrl(url);
    if (!parsed) return false;

    try {
      const response = await axios.get(
        `${this.baseUrl}/repos/${parsed.owner}/${parsed.repo}`,
        { headers: this.getHeaders(), timeout: 10000 }
      );
      return response.status === 200;
    } catch (error) {
      log.warn(`[GitHub] Repo validation failed for ${url}:`, error);
      return false;
    }
  }

  async getMetadata(url: string): Promise<GitHubRepoData> {
    const parsed = this.parseGitHubUrl(url);
    if (!parsed) throw new Error('Invalid GitHub URL');

    const response = await axios.get(
      `${this.baseUrl}/repos/${parsed.owner}/${parsed.repo}`,
      { headers: this.getHeaders(), timeout: 10000 }
    );

    const data = response.data;

    return {
      name: data.name,
      fullName: data.full_name,
      description: data.description,
      language: data.language,
      stars: data.stargazers_count,
      forks: data.forks_count,
      openIssues: data.open_issues_count,
      visibility: data.visibility,
      defaultBranch: data.default_branch,
      homepage: data.homepage,
      hasPages: data.has_pages,
      pushedAt: data.pushed_at,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
      topics: data.topics || [],
      license: data.license?.spdx_id || null,
    };
  }

  async detectPages(url: string): Promise<GitHubPagesInfo> {
    const parsed = this.parseGitHubUrl(url);
    if (!parsed) throw new Error('Invalid GitHub URL');

    try {
      const repoResponse = await axios.get(
        `${this.baseUrl}/repos/${parsed.owner}/${parsed.repo}`,
        { headers: this.getHeaders(), timeout: 10000 }
      );

      if (!repoResponse.data.has_pages) {
        return { hasPages: false };
      }

      const pagesResponse = await axios.get(
        `${this.baseUrl}/repos/${parsed.owner}/${parsed.repo}/pages`,
        { headers: this.getHeaders(), timeout: 10000 }
      );

      return {
        hasPages: true,
        pagesUrl: pagesResponse.data.html_url,
        customDomain: pagesResponse.data.cname || null,
      };
    } catch (error) {
      log.warn(`[GitHub] Pages detection failed for ${url}:`, error);
      return { hasPages: false };
    }
  }

  detectHostingProvider(homepage: string | null): string | null {
    if (!homepage) return null;

    if (homepage.includes('.github.io')) return 'GitHub Pages';
    if (homepage.includes('.vercel.app') || homepage.includes('vercel.app'))
      return 'Vercel';
    if (homepage.includes('.netlify.app') || homepage.includes('netlify.app'))
      return 'Netlify';
    if (homepage.includes('.surge.sh')) return 'Surge';
    if (homepage.includes('.herokuapp.com')) return 'Heroku';
    if (homepage.includes('.railway.app')) return 'Railway';
    if (homepage.includes('.fly.dev')) return 'Fly.io';
    if (homepage.includes('.render.com')) return 'Render';

    return 'Custom Domain';
  }

  // --- New methods for full GitHub integration ---

  async getUser(): Promise<GitHubUser> {
    const response = await axios.get(`${this.baseUrl}/user`, {
      headers: this.getHeaders(),
      timeout: 10000,
    });
    const u = response.data;
    return {
      login: u.login,
      id: u.id,
      avatarUrl: u.avatar_url,
      name: u.name,
      email: u.email,
      bio: u.bio,
      publicRepos: u.public_repos,
      followers: u.followers,
      following: u.following,
      htmlUrl: u.html_url,
    };
  }

  async checkTokenScopes(): Promise<GitHubTokenScope> {
    try {
      const response = await axios.get(`${this.baseUrl}/user`, {
        headers: this.getHeaders(),
        timeout: 10000,
      });

      const rateLimit = response.headers['x-ratelimit-remaining']
        ? {
            limit: parseInt(response.headers['x-ratelimit-limit'] as string, 10),
            remaining: parseInt(response.headers['x-ratelimit-remaining'] as string, 10),
            reset: parseInt(response.headers['x-ratelimit-reset'] as string, 10),
          }
        : { limit: 60, remaining: 60, reset: 0 };

      const scopesHeader = response.headers['x-oauth-scopes'] as string | undefined;
      const scopes = scopesHeader
        ? scopesHeader.split(',').map((s) => s.trim()).filter(Boolean)
        : this.token
          ? ['(no scopes - token may be expired or invalid)']
          : ['(no token configured)'];

      const u = response.data;
      return {
        token: this.token ? `${this.token.slice(0, 8)}...` : '',
        scopes,
        user: {
          login: u.login,
          id: u.id,
          avatarUrl: u.avatar_url,
          name: u.name,
          email: u.email,
          bio: u.bio,
          publicRepos: u.public_repos,
          followers: u.followers,
          following: u.following,
          htmlUrl: u.html_url,
        },
        isValid: true,
        rateLimit,
      };
    } catch (error: any) {
      if (error?.response?.status === 401) {
        return {
          token: this.token ? `${this.token.slice(0, 8)}...` : '',
          scopes: [],
          user: null,
          isValid: false,
          rateLimit: { limit: 0, remaining: 0, reset: 0 },
        };
      }
      throw error;
    }
  }

  async getUserRepos(page = 1, perPage = 50): Promise<GitHubRepo[]> {
    const response = await axios.get(`${this.baseUrl}/user/repos`, {
      headers: this.getHeaders(),
      params: { sort: 'updated', per_page: perPage, page, type: 'all' },
      timeout: 15000,
    });

    return response.data.map((r: any) => ({
      id: r.id,
      name: r.name,
      fullName: r.full_name,
      private: r.private,
      description: r.description,
      language: r.language,
      forksCount: r.forks_count,
      stargazersCount: r.stargazers_count,
      openIssuesCount: r.open_issues_count,
      defaultBranch: r.default_branch,
      owner: { login: r.owner.login, avatarUrl: r.owner.avatar_url },
      htmlUrl: r.html_url,
      topics: r.topics || [],
      pushedAt: r.pushed_at,
      updatedAt: r.updated_at,
      archived: r.archived,
      visibility: r.visibility,
    }));
  }

  async getBranches(owner: string, repo: string): Promise<GitHubBranch[]> {
    const response = await axios.get(
      `${this.baseUrl}/repos/${owner}/${repo}/branches`,
      { headers: this.getHeaders(), params: { per_page: 100 }, timeout: 10000 }
    );

    return response.data.map((b: any) => ({
      name: b.name,
      commit: { sha: b.commit.sha, url: b.commit.url },
      protected: b.protected,
    }));
  }

  async getCommits(
    owner: string,
    repo: string,
    branch = 'main',
    page = 1,
    perPage = 30
  ): Promise<GitHubCommit[]> {
    const response = await axios.get(
      `${this.baseUrl}/repos/${owner}/${repo}/commits`,
      {
        headers: this.getHeaders(),
        params: { sha: branch, per_page: perPage, page },
        timeout: 15000,
      }
    );

    return response.data.map((c: any) => ({
      sha: c.sha,
      author: c.commit.author
        ? { name: c.commit.author.name, email: c.commit.author.email, date: c.commit.author.date }
        : null,
      committer: c.commit.committer
        ? { name: c.commit.committer.name, email: c.commit.committer.email, date: c.commit.committer.date }
        : null,
      message: c.commit.message,
      htmlUrl: c.html_url,
      authorAvatar: c.author?.avatar_url || null,
    }));
  }

  async getFileTree(
    owner: string,
    repo: string,
    branch = 'main'
  ): Promise<GitHubFileEntry[]> {
    // Use the GitHub Contents API for root level (returns flat list for a path)
    const response = await axios.get(
      `${this.baseUrl}/repos/${owner}/${repo}/contents`,
      {
        headers: this.getHeaders(),
        params: { ref: branch },
        timeout: 10000,
      }
    );

    return response.data.map((f: any) => ({
      name: f.name,
      path: f.path,
      type: f.type,
      size: f.size || 0,
      sha: f.sha,
      htmlUrl: f.html_url,
      downloadUrl: f.download_url || null,
    }));
  }

  async getDirContents(
    owner: string,
    repo: string,
    path: string,
    branch = 'main'
  ): Promise<GitHubFileEntry[]> {
    const response = await axios.get(
      `${this.baseUrl}/repos/${owner}/${repo}/contents/${path}`,
      {
        headers: this.getHeaders(),
        params: { ref: branch },
        timeout: 10000,
      }
    );

    return response.data.map((f: any) => ({
      name: f.name,
      path: f.path,
      type: f.type,
      size: f.size || 0,
      sha: f.sha,
      htmlUrl: f.html_url,
      downloadUrl: f.download_url || null,
    }));
  }

  async getFileContent(
    owner: string,
    repo: string,
    path: string,
    branch = 'main'
  ): Promise<string> {
    const response = await axios.get(
      `${this.baseUrl}/repos/${owner}/${repo}/contents/${path}`,
      {
        headers: { ...this.getHeaders(), Accept: 'application/vnd.github.v3.raw' },
        params: { ref: branch },
        timeout: 10000,
      }
    );

    return typeof response.data === 'string' ? response.data : JSON.stringify(response.data);
  }
}

export const githubService = new GitHubService();
