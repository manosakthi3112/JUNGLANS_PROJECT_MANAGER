import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ProjectManager } from './ProjectManager';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';

vi.mock('uuid', () => ({
  v4: vi.fn(() => 'test-uuid'),
}));

vi.mock('fs', () => ({
  default: {
    existsSync: vi.fn(),
    unlinkSync: vi.fn(),
  },
}));

vi.mock('electron-log', () => ({
  default: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}));

const mockRun = vi.fn();
const mockAll = vi.fn();
const mockGet = vi.fn();

vi.mock('../database/db', () => ({
  getDatabase: vi.fn(() => ({
    prepare: vi.fn((query) => {
      // Return chained mock methods
      return {
        run: mockRun,
        all: mockAll,
        get: mockGet,
      };
    }),
  })),
}));

describe('ProjectManager', () => {
  let manager: ProjectManager;

  beforeEach(() => {
    manager = new ProjectManager();
    vi.clearAllMocks();
  });

  describe('create', () => {
    it('should throw if folder path does not exist', () => {
      vi.mocked(fs.existsSync).mockReturnValueOnce(false);
      
      expect(() => {
        manager.create({
          name: 'Test Project',
          folderPath: '/invalid/path',
          type: 'webapp',
          primaryCategory: 'Web',
        });
      }).toThrow('Folder path does not exist');
    });

    it('should create a project and insert into database', () => {
      vi.mocked(fs.existsSync).mockReturnValueOnce(true);
      
      const mockProjectData = {
        id: 'test-uuid',
        name: 'Test Project',
        folder_path: '/valid/path',
        type: 'webapp',
        primary_category: 'Web',
        is_on_github: 0,
        is_hosted: 0,
        status: 'active',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      mockGet.mockReturnValueOnce(mockProjectData); // for getById call after create
      mockAll.mockReturnValueOnce([]); // for documents in getById

      const result = manager.create({
        name: 'Test Project',
        folderPath: '/valid/path',
        type: 'webapp',
        primaryCategory: 'Web',
      });

      expect(mockRun).toHaveBeenCalled();
      expect(result.id).toBe('test-uuid');
      expect(result.name).toBe('Test Project');
    });
  });

  describe('list', () => {
    it('should return a list of projects', () => {
      const mockRows = [
        { id: '1', name: 'Project 1', folder_path: '/path1', type: 'webapp' },
        { id: '2', name: 'Project 2', folder_path: '/path2', type: 'api' },
      ];
      mockAll.mockReturnValueOnce(mockRows); // first call for projects
      mockAll.mockReturnValueOnce([]); // docs for Project 1
      mockAll.mockReturnValueOnce([]); // docs for Project 2

      const result = manager.list();
      
      expect(result).toHaveLength(2);
      expect(result[0].name).toBe('Project 1');
      expect(result[1].name).toBe('Project 2');
    });
  });

  describe('delete', () => {
    it('should execute delete query', () => {
      manager.delete('test-uuid');
      expect(mockRun).toHaveBeenCalledWith('test-uuid');
    });
  });
});
