import axios from 'axios';
import log from 'electron-log';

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

/**
 * Lightweight web analysis service using HTTP requests.
 * Falls back from Puppeteer to fetch-based analysis for portability.
 */
export class AnalysisService {
  async analyze(url: string): Promise<AnalysisResult> {
    log.info(`[Analysis] Starting analysis for: ${url}`);

    const startTime = Date.now();

    try {
      const response = await axios.get(url, {
        timeout: 30000,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        },
        maxRedirects: 5,
      });

      const loadTime = Date.now() - startTime;
      const html = response.data as string;

      // Parse basic SEO info from HTML
      const seo = this.extractSEO(html);

      // Detect tech stack from headers and HTML
      const techStack = this.detectTechStack(html, response.headers);

      // Count links
      const links = this.countLinks(html, url);

      // Count images
      const { imageCount, imagesWithoutAlt } = this.countImages(html);

      // Estimate asset sizes from HTML
      const jsSize = this.estimateAssetSize(html, 'script');
      const cssSize = this.estimateAssetSize(html, 'style');

      // Check robots.txt and sitemap
      const hasRobotsTxt = await this.checkResourceExists(`${new URL(url).origin}/robots.txt`);
      const hasSitemap = await this.checkResourceExists(`${new URL(url).origin}/sitemap.xml`);

      return {
        url,
        performance: {
          fcp: null,
          lcp: null,
          tti: null,
          totalJsSize: jsSize,
          totalCssSize: cssSize,
          loadTime,
        },
        seo: {
          ...seo,
          hasRobotsTxt,
          hasSitemap,
        },
        techStack,
        links,
        imageCount,
        imagesWithoutAlt,
      };
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error(`[Analysis] Failed to analyze ${url}:`, (error as Error).message);
      throw new Error(`Analysis failed: ${(error as Error).message}`);
    }
  }

  private extractSEO(html: string): {
    title: string;
    description: string;
    canonical: string | null;
    h1Count: number;
  } {
    const titleMatch = html.match(/<title[^>]*>(.*?)<\/title>/is);
    const descMatch = html.match(
      /<meta[^>]*name=["']description["'][^>]*content=["'](.*?)["']/is
    );
    const canonicalMatch = html.match(
      /<link[^>]*rel=["']canonical["'][^>]*href=["'](.*?)["']/is
    );
    const h1Matches = html.match(/<h1[^>]*>/gi);

    return {
      title: titleMatch ? titleMatch[1].trim() : '',
      description: descMatch ? descMatch[1].trim() : '',
      canonical: canonicalMatch ? canonicalMatch[1].trim() : null,
      h1Count: h1Matches ? h1Matches.length : 0,
    };
  }

  private detectTechStack(
    html: string,
    headers: Record<string, any>
  ): string[] {
    const stack: string[] = [];

    // Detect from HTML content
    if (html.includes('__NEXT_DATA__') || html.includes('_next/')) stack.push('Next.js');
    if (html.includes('__NUXT__') || html.includes('_nuxt/')) stack.push('Nuxt.js');
    if (html.includes('data-reactroot') || html.includes('__react')) stack.push('React');
    if (html.includes('ng-version') || html.includes('ng-app')) stack.push('Angular');
    if (html.includes('data-v-') || html.includes('Vue.js')) stack.push('Vue.js');
    if (html.includes('__svelte') || html.includes('svelte')) stack.push('Svelte');
    if (html.includes('jquery') || html.includes('jQuery')) stack.push('jQuery');
    if (html.includes('bootstrap')) stack.push('Bootstrap');
    if (html.includes('tailwindcss') || html.includes('tailwind')) stack.push('Tailwind CSS');
    if (html.includes('googleapis.com/ajax') || html.includes('google-analytics')) stack.push('Google Analytics');
    if (html.includes('gtag') || html.includes('googletagmanager')) stack.push('Google Tag Manager');
    if (html.includes('wp-content') || html.includes('wordpress')) stack.push('WordPress');
    if (html.includes('shopify')) stack.push('Shopify');

    // Detect from headers
    const server = headers['server'] || headers['x-powered-by'] || '';
    if (server.toLowerCase().includes('nginx')) stack.push('Nginx');
    if (server.toLowerCase().includes('apache')) stack.push('Apache');
    if (server.toLowerCase().includes('cloudflare')) stack.push('Cloudflare');
    if (headers['x-vercel-id']) stack.push('Vercel');
    if (headers['x-netlify-request-id']) stack.push('Netlify');

    return [...new Set(stack)]; // Deduplicate
  }

  private countLinks(
    html: string,
    baseUrl: string
  ): { internal: number; external: number; broken: string[] } {
    const linkMatches = html.match(/href=["'](.*?)["']/gi) || [];
    let internal = 0;
    let external = 0;
    const origin = new URL(baseUrl).origin;

    for (const match of linkMatches) {
      const hrefMatch = match.match(/href=["'](.*?)["']/i);
      if (!hrefMatch) continue;
      const href = hrefMatch[1];

      if (href.startsWith('#') || href.startsWith('javascript:') || href.startsWith('mailto:'))
        continue;

      if (href.startsWith('/') || href.startsWith(origin)) {
        internal++;
      } else if (href.startsWith('http')) {
        external++;
      }
    }

    return { internal, external, broken: [] };
  }

  private countImages(html: string): {
    imageCount: number;
    imagesWithoutAlt: number;
  } {
    const imgMatches = html.match(/<img[^>]*>/gi) || [];
    let imagesWithoutAlt = 0;

    for (const img of imgMatches) {
      if (!img.includes('alt=') || img.match(/alt=["']\s*["']/)) {
        imagesWithoutAlt++;
      }
    }

    return { imageCount: imgMatches.length, imagesWithoutAlt };
  }

  private estimateAssetSize(html: string, tag: string): number {
    const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'gi');
    let totalSize = 0;
    let match;

    while ((match = regex.exec(html)) !== null) {
      totalSize += match[1].length;
    }

    return totalSize;
  }

  private async checkResourceExists(url: string): Promise<boolean> {
    try {
      const response = await axios.head(url, { timeout: 5000 });
      return response.status === 200;
    } catch {
      return false;
    }
  }
}

export const analysisService = new AnalysisService();
