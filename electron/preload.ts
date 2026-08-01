import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('api', {
  project: {
    create: (payload: unknown) => ipcRenderer.invoke('project:create', payload),
    list: (includeArchived?: boolean) => ipcRenderer.invoke('project:list', includeArchived),
    get: (id: string) => ipcRenderer.invoke('project:get', id),
    update: (id: string, data: unknown) => ipcRenderer.invoke('project:update', id, data),
    delete: (id: string) => ipcRenderer.invoke('project:delete', id),
    archive: (id: string) => ipcRenderer.invoke('project:archive', id),
    restore: (id: string) => ipcRenderer.invoke('project:restore', id),
    hardDelete: (id: string) => ipcRenderer.invoke('project:hardDelete', id),
    addDocument: (projectId: string, filePath: string) =>
      ipcRenderer.invoke('project:addDocument', projectId, filePath),
    removeDocument: (documentId: string) =>
      ipcRenderer.invoke('project:removeDocument', documentId),
    readDocument: (filePath: string) =>
      ipcRenderer.invoke('project:readDocument', filePath),
  },

  github: {
    validateRepo: (url: string) => ipcRenderer.invoke('github:validateRepo', url),
    getMetadata: (url: string) => ipcRenderer.invoke('github:getMetadata', url),
    detectPages: (url: string) => ipcRenderer.invoke('github:detectPages', url),
    setToken: (token: string) => ipcRenderer.invoke('github:setToken', token),
    checkTokenScopes: () => ipcRenderer.invoke('github:checkTokenScopes'),
    getUser: () => ipcRenderer.invoke('github:getUser'),
    getUserRepos: (page?: number, perPage?: number) =>
      ipcRenderer.invoke('github:getUserRepos', page, perPage),
    getBranches: (owner: string, repo: string) =>
      ipcRenderer.invoke('github:getBranches', owner, repo),
    getCommits: (owner: string, repo: string, branch?: string, page?: number) =>
      ipcRenderer.invoke('github:getCommits', owner, repo, branch, page),
    getFileTree: (owner: string, repo: string, branch?: string) =>
      ipcRenderer.invoke('github:getFileTree', owner, repo, branch),
    getDirContents: (owner: string, repo: string, path: string, branch?: string) =>
      ipcRenderer.invoke('github:getDirContents', owner, repo, path, branch),
    getFileContent: (owner: string, repo: string, path: string, branch?: string) =>
      ipcRenderer.invoke('github:getFileContent', owner, repo, path, branch),
  },

  git: {
    isRepo: (folderPath: string) => ipcRenderer.invoke('git:isRepo', folderPath),
    commitCount: (folderPath: string) => ipcRenderer.invoke('git:commitCount', folderPath),
    recentCommits: (folderPath: string, projectName: string, limit?: number) =>
      ipcRenderer.invoke('git:recentCommits', folderPath, projectName, limit),
    contributorsCount: (folderPath: string) => ipcRenderer.invoke('git:contributorsCount', folderPath),
  },

  health: {
    check: (url: string, projectId?: string) =>
      ipcRenderer.invoke('health:check', url, projectId),
    ssl: (url: string) => ipcRenderer.invoke('health:ssl', url),
    analyze: (url: string) => ipcRenderer.invoke('health:analyze', url),
    getLogs: (projectId: string, limit?: number) =>
      ipcRenderer.invoke('health:getLogs', projectId, limit),
  },

  ai: {
    generateGeminiReport: (projectId: string, folderPath: string, model: string, apiKey: string) => ipcRenderer.invoke('ai:generateGeminiReport', projectId, folderPath, model, apiKey),
    generateOpenRouterReport: (projectId: string, folderPath: string, model: string, apiKey: string) => ipcRenderer.invoke('ai:generateOpenRouterReport', projectId, folderPath, model, apiKey),
    generateOllamaReport: (projectId: string, folderPath: string, model: string) => ipcRenderer.invoke('ai:generateOllamaReport', projectId, folderPath, model),
    checkOllama: () => ipcRenderer.invoke('ai:checkOllama'),
    listOllamaModels: () => ipcRenderer.invoke('ai:listOllamaModels'),
    cancelStream: () => ipcRenderer.invoke('ai:cancelStream'),
    onChunk: (callback: (chunk: string) => void) => {
      ipcRenderer.on('ai:chunk', (_event, chunk) => callback(chunk));
    },
    removeChunkListener: () => {
      ipcRenderer.removeAllListeners('ai:chunk');
    },
  },

  export: {
    summary: (projectId: string) => ipcRenderer.invoke('export:summary', projectId),
    techstack: (projectId: string) => ipcRenderer.invoke('export:techstack', projectId),
    architecture: (projectId: string) => ipcRenderer.invoke('export:architecture', projectId),
    health: (projectId: string) => ipcRenderer.invoke('export:health', projectId),
    full: (projectId: string) => ipcRenderer.invoke('export:full', projectId),
    'ai-generated': (projectId: string) => ipcRenderer.invoke('export:ai-generated', projectId),
    save: (content: string, defaultName: string) =>
      ipcRenderer.invoke('export:save', content, defaultName),
  },

  dialog: {
    selectFolder: () => ipcRenderer.invoke('dialog:selectFolder'),
    selectFiles: (filters?: { name: string; extensions: string[] }[]) =>
      ipcRenderer.invoke('dialog:selectFiles', filters),
  },

  activity: {
    list: (startDate?: string, endDate?: string) =>
      ipcRenderer.invoke('activity:list', startDate, endDate),
    getByProject: (projectId: string, limit?: number) =>
      ipcRenderer.invoke('activity:getByProject', projectId, limit),
    getTotalHoursByProject: (projectId: string) =>
      ipcRenderer.invoke('activity:getTotalHoursByProject', projectId),
    create: (payload: unknown) => ipcRenderer.invoke('activity:create', payload),
    update: (id: string, payload: unknown) => ipcRenderer.invoke('activity:update', id, payload),
    delete: (id: string) => ipcRenderer.invoke('activity:delete', id),
    exportWeekly: (startDate: string, endDate: string) =>
      ipcRenderer.invoke('activity:exportWeekly', startDate, endDate),
  },

  team: {
    list: () => ipcRenderer.invoke('team:list'),
    create: (payload: unknown) => ipcRenderer.invoke('team:create', payload),
    update: (id: string, payload: unknown) => ipcRenderer.invoke('team:update', id, payload),
    delete: (id: string) => ipcRenderer.invoke('team:delete', id),
  },

  analytics: {
    getSummary: (startDate?: string, endDate?: string) =>
      ipcRenderer.invoke('analytics:getSummary', startDate, endDate),
    getProjectAnalytics: (projectId: string) =>
      ipcRenderer.invoke('analytics:getProjectAnalytics', projectId),
    export: (startDate?: string, endDate?: string) =>
      ipcRenderer.invoke('analytics:export', startDate, endDate),
  },
  notification: {
    list: (filters?: unknown) => ipcRenderer.invoke('notification:list', filters),
    markRead: (id: string, isRead?: boolean) => ipcRenderer.invoke('notification:markRead', id, isRead),
    markAllRead: () => ipcRenderer.invoke('notification:markAllRead'),
    delete: (id: string) => ipcRenderer.invoke('notification:delete', id),
    clearAll: () => ipcRenderer.invoke('notification:clearAll'),
    simulate: (payload: unknown) => ipcRenderer.invoke('notification:simulate', payload),
    onNotificationReceived: (callback: (notif: unknown) => void) => {
      ipcRenderer.on('notification:received', (_event, notif) => callback(notif));
    },
    removeNotificationListener: () => {
      ipcRenderer.removeAllListeners('notification:received');
    },
  },

  search: {
    global: (query: string) => ipcRenderer.invoke('search:global', query),
  },

  database: {
    getInfo: () => ipcRenderer.invoke('db:getInfo'),
    backup: () => ipcRenderer.invoke('db:backup'),
    restore: () => ipcRenderer.invoke('db:restore'),
  },

  timeline: {
    listMilestones: (projectId: string) => ipcRenderer.invoke('timeline:listMilestones', projectId),
    createMilestone: (payload: unknown) => ipcRenderer.invoke('timeline:createMilestone', payload),
    updateMilestone: (id: string, payload: unknown) => ipcRenderer.invoke('timeline:updateMilestone', id, payload),
    deleteMilestone: (id: string) => ipcRenderer.invoke('timeline:deleteMilestone', id),
    updateProjectPlanning: (projectId: string, payload: unknown) => ipcRenderer.invoke('timeline:updateProjectPlanning', projectId, payload),
    getAnalytics: (projectId: string) => ipcRenderer.invoke('timeline:getAnalytics', projectId),
  },
  explorer: {
    scanProject: (dirPath: string, includeHidden?: boolean) => ipcRenderer.invoke('explorer:scanProject', dirPath, includeHidden),
    getFileDetails: (filePath: string) => ipcRenderer.invoke('explorer:getFileDetails', filePath),
    explainFile: (filePath: string, provider: 'gemini' | 'openrouter', apiKey: string, model?: string) => ipcRenderer.invoke('explorer:explainFile', filePath, provider, apiKey, model),
    auditProject: (dirPath: string) => ipcRenderer.invoke('explorer:auditProject', dirPath),
    getDependencies: (filePath: string) => ipcRenderer.invoke('explorer:getDependencies', filePath),
  },

  template: {
    list: () => ipcRenderer.invoke('template:list'),
    get: (id: string) => ipcRenderer.invoke('template:get', id),
    create: (payload: unknown) => ipcRenderer.invoke('template:create', payload),
    delete: (id: string) => ipcRenderer.invoke('template:delete', id),
  },

  note: {
    get: (projectId: string) => ipcRenderer.invoke('note:get', projectId),
    upsert: (projectId: string, content: string) => ipcRenderer.invoke('note:upsert', projectId, content),
    delete: (projectId: string) => ipcRenderer.invoke('note:delete', projectId),
  },
});
