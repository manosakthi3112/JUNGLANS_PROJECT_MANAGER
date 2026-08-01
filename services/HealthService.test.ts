import { describe, it, expect, vi, beforeEach } from 'vitest';
import { HealthService } from './HealthService';
import axios from 'axios';
import tls from 'tls';

vi.mock('axios');
vi.mock('tls');
vi.mock('../database/db', () => ({
  getDatabase: vi.fn(() => ({
    prepare: vi.fn(() => ({
      run: vi.fn(),
      all: vi.fn(() => []),
    })),
  })),
}));

describe('HealthService', () => {
  let service: HealthService;

  beforeEach(() => {
    service = new HealthService();
    vi.clearAllMocks();
  });

  describe('getHealthStatus', () => {
    it('should return down if isUp is false', () => {
      const result = { isUp: false, responseTime: 100, sslValid: true, url: 'https://test.com' } as any;
      expect(service.getHealthStatus(result)).toBe('down');
    });

    it('should return degraded if response time is > 2000', () => {
      const result = { isUp: true, responseTime: 2500, sslValid: true, url: 'https://test.com' } as any;
      expect(service.getHealthStatus(result)).toBe('degraded');
    });

    it('should return degraded if SSL is invalid on HTTPS', () => {
      const result = { isUp: true, responseTime: 500, sslValid: false, url: 'https://test.com' } as any;
      expect(service.getHealthStatus(result)).toBe('degraded');
    });

    it('should return healthy if up, fast, and valid SSL', () => {
      const result = { isUp: true, responseTime: 500, sslValid: true, url: 'https://test.com' } as any;
      expect(service.getHealthStatus(result)).toBe('healthy');
    });
  });

  describe('check', () => {
    it('should return health result for successful check', async () => {
      vi.mocked(axios.get).mockResolvedValueOnce({
        status: 200,
        request: { _redirectable: { _redirectCount: 1 }, res: { responseUrl: 'https://test.com/final' } },
      } as any);

      vi.spyOn(service, 'checkSSL').mockResolvedValueOnce({
        valid: true,
        expiry: '2026-01-01T00:00:00.000Z',
        issuer: 'Let\'s Encrypt',
        daysRemaining: 100,
      });

      const result = await service.check('https://test.com');

      expect(result.statusCode).toBe(200);
      expect(result.isUp).toBe(true);
      expect(result.redirectCount).toBe(1);
      expect(result.finalUrl).toBe('https://test.com/final');
      expect(result.sslValid).toBe(true);
      expect(result.sslExpiry).toBe('2026-01-01T00:00:00.000Z');
      expect(result.checkedAt).toBeDefined();
    });

    it('should return isUp false for failed requests', async () => {
      vi.mocked(axios.get).mockRejectedValueOnce(new Error('Network Error'));
      
      vi.spyOn(service, 'checkSSL').mockResolvedValueOnce({
        valid: false,
        expiry: null,
        issuer: null,
        daysRemaining: null,
      });

      const result = await service.check('https://fail.com');

      expect(result.statusCode).toBe(0);
      expect(result.isUp).toBe(false);
      expect(result.sslValid).toBe(false);
    });
  });
});
