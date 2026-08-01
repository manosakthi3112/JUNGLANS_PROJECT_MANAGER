import { describe, it, expect, vi, beforeEach } from 'vitest';
import axios from 'axios';
import { GitHubService } from './GitHubService';

vi.mock('axios');

describe('GitHubService', () => {
  let service: GitHubService;

  beforeEach(() => {
    service = new GitHubService();
    vi.clearAllMocks();
  });

  describe('parseGitHubUrl', () => {
    it('should parse standard GitHub URLs', () => {
      const result = service.parseGitHubUrl('https://github.com/facebook/react');
      expect(result).toEqual({ owner: 'facebook', repo: 'react' });
    });

    it('should parse GitHub URLs with .git extension', () => {
      const result = service.parseGitHubUrl('https://github.com/facebook/react.git');
      expect(result).toEqual({ owner: 'facebook', repo: 'react' });
    });

    it('should parse SSH GitHub URLs', () => {
      const result = service.parseGitHubUrl('git@github.com:facebook/react.git');
      expect(result).toEqual({ owner: 'facebook', repo: 'react' });
    });

    it('should return null for invalid URLs', () => {
      const result = service.parseGitHubUrl('https://gitlab.com/facebook/react');
      expect(result).toBeNull();
    });
  });

  describe('detectHostingProvider', () => {
    it('should return GitHub Pages for .github.io URLs', () => {
      expect(service.detectHostingProvider('https://facebook.github.io/react/')).toBe('GitHub Pages');
    });

    it('should return Vercel for vercel.app URLs', () => {
      expect(service.detectHostingProvider('https://my-app.vercel.app')).toBe('Vercel');
    });

    it('should return Custom Domain for unknown domains', () => {
      expect(service.detectHostingProvider('https://example.com')).toBe('Custom Domain');
    });

    it('should return null if homepage is empty', () => {
      expect(service.detectHostingProvider(null)).toBeNull();
    });
  });

  describe('validateRepo', () => {
    it('should return true for a valid repo', async () => {
      vi.mocked(axios.get).mockResolvedValueOnce({ status: 200 });
      const isValid = await service.validateRepo('https://github.com/owner/repo');
      expect(isValid).toBe(true);
    });

    it('should return false if request fails', async () => {
      vi.mocked(axios.get).mockRejectedValueOnce(new Error('Not Found'));
      const isValid = await service.validateRepo('https://github.com/owner/repo');
      expect(isValid).toBe(false);
    });
  });

  describe('getMetadata', () => {
    it('should fetch and map repository metadata correctly', async () => {
      const mockResponse = {
        data: {
          name: 'repo',
          full_name: 'owner/repo',
          description: 'A test repo',
          language: 'TypeScript',
          stargazers_count: 10,
          forks_count: 5,
          open_issues_count: 2,
          visibility: 'public',
          default_branch: 'main',
          homepage: 'https://example.com',
          has_pages: true,
          pushed_at: '2025-01-01T00:00:00Z',
          created_at: '2024-01-01T00:00:00Z',
          updated_at: '2025-01-01T00:00:00Z',
          topics: ['test', 'demo'],
          license: { spdx_id: 'MIT' }
        }
      };

      vi.mocked(axios.get).mockResolvedValueOnce(mockResponse);
      const metadata = await service.getMetadata('https://github.com/owner/repo');
      
      expect(metadata).toEqual({
        name: 'repo',
        fullName: 'owner/repo',
        description: 'A test repo',
        language: 'TypeScript',
        stars: 10,
        forks: 5,
        openIssues: 2,
        visibility: 'public',
        defaultBranch: 'main',
        homepage: 'https://example.com',
        hasPages: true,
        pushedAt: '2025-01-01T00:00:00Z',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2025-01-01T00:00:00Z',
        topics: ['test', 'demo'],
        license: 'MIT'
      });
    });
  });
});
