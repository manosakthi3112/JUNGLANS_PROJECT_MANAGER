export interface GitHubMetadata {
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

export interface GitHubUser {
  login: string;
  id: number;
  avatarUrl: string;
  name: string | null;
  email: string | null;
  bio: string | null;
  publicRepos: number;
  followers: number;
  following: number;
  htmlUrl: string;
}

export interface GitHubTokenScope {
  token: string;
  scopes: string[];
  user: GitHubUser | null;
  isValid: boolean;
  rateLimit: {
    limit: number;
    remaining: number;
    reset: number;
  };
}

export interface GitHubRepo {
  id: number;
  name: string;
  fullName: string;
  private: boolean;
  description: string | null;
  language: string | null;
  forksCount: number;
  stargazersCount: number;
  openIssuesCount: number;
  defaultBranch: string;
  owner: {
    login: string;
    avatarUrl: string;
  };
  htmlUrl: string;
  topics: string[];
  pushedAt: string;
  updatedAt: string;
  archived: boolean;
  visibility: string;
}

export interface GitHubBranch {
  name: string;
  commit: {
    sha: string;
    url: string;
  };
  protected: boolean;
}

export interface GitHubCommit {
  sha: string;
  author: {
    name: string;
    email: string;
    date: string;
  } | null;
  committer: {
    name: string;
    email: string;
    date: string;
  } | null;
  message: string;
  htmlUrl: string;
  authorAvatar: string | null;
}

export interface GitHubFileEntry {
  name: string;
  path: string;
  type: 'file' | 'dir' | 'symlink';
  size: number;
  sha: string;
  htmlUrl: string;
  downloadUrl: string | null;
}
