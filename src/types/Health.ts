export interface HealthResult {
  url: string;
  statusCode: number;
  responseTime: number;
  isUp: boolean;
  sslValid: boolean;
  sslExpiry: string | null;
  redirectCount: number;
  finalUrl: string;
  checkedAt: string;
}

export interface AnalysisResult {
  url: string;
  performance: {
    fcp: number | null;
    lcp: number | null;
    tti: number | null;
    totalJsSize: number;
    totalCssSize: number;
    loadTime: number;
  };
  seo: {
    title: string;
    description: string;
    canonical: string | null;
    hasRobotsTxt: boolean;
    hasSitemap: boolean;
    h1Count: number;
  };
  techStack: string[];
  links: {
    internal: number;
    external: number;
    broken: string[];
  };
  imageCount: number;
  imagesWithoutAlt: number;
}

export type HealthStatus = 'healthy' | 'degraded' | 'down' | 'unknown';

export function getHealthStatus(result: HealthResult | null): HealthStatus {
  if (!result) return 'unknown';
  if (!result.isUp) return 'down';
  if (result.responseTime > 2000) return 'degraded';
  return 'healthy';
}

export function getHealthColor(status: HealthStatus): string {
  switch (status) {
    case 'healthy': return 'text-emerald-400';
    case 'degraded': return 'text-amber-400';
    case 'down': return 'text-red-400';
    default: return 'text-zinc-500';
  }
}

export function getHealthBgColor(status: HealthStatus): string {
  switch (status) {
    case 'healthy': return 'bg-emerald-500/10 border-emerald-500/20';
    case 'degraded': return 'bg-amber-500/10 border-amber-500/20';
    case 'down': return 'bg-red-500/10 border-red-500/20';
    default: return 'bg-zinc-500/10 border-zinc-500/20';
  }
}

export function getHealthIcon(status: HealthStatus): string {
  switch (status) {
    case 'healthy': return '🟢';
    case 'degraded': return '🟡';
    case 'down': return '🔴';
    default: return '⬜';
  }
}
