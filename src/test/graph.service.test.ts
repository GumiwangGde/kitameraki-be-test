import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Client } from '@microsoft/microsoft-graph-client';
import { GraphService } from '../services/graph.service.js';
import {
  BadGatewayError,
  BadRequestError,
  ForbiddenError,
  UnauthorizedError,
} from '../utils/errors.util.js';

describe('GraphService Unit Tests', () => {
  const mockGetToken = vi.fn<() => Promise<string>>();
  const mockGet = vi.fn();
  const mockQuery = vi.fn();
  const mockTop = vi.fn();
  const mockSelect = vi.fn();
  const mockResponseType = vi.fn();
  const mockApi = vi.fn();
  const mockMakeClient = vi.fn();

  let graphService: GraphService;

  beforeEach(() => {
    vi.clearAllMocks();
    mockGetToken.mockResolvedValue('mock-graph-token');

    const chain = {
      select: mockSelect,
      top: mockTop,
      query: mockQuery,
      responseType: mockResponseType,
      get: mockGet,
    };

    mockSelect.mockReturnValue(chain);
    mockTop.mockReturnValue(chain);
    mockQuery.mockReturnValue(chain);
    mockResponseType.mockReturnValue(chain);
    mockApi.mockReturnValue(chain);
    mockMakeClient.mockReturnValue({ api: mockApi } as unknown as Client);

    graphService = new GraphService(mockGetToken, mockMakeClient);
  });

  describe('getTenantUsers', () => {
    it('harus mengembalikan daftar user dengan fallback email dan nextCursor', async () => {
      mockGet.mockResolvedValue({
        value: [
          {
            id: 'user-1',
            displayName: 'Adele Vance',
            mail: 'adele@contoso.com',
            userPrincipalName: 'adelev@contoso.onmicrosoft.com',
          },
          {
            id: 'user-2',
            displayName: null,
            mail: null,
            userPrincipalName: 'alex@contoso.onmicrosoft.com',
          },
        ],
        '@odata.nextLink':
          'https://graph.microsoft.com/v1.0/users?$top=10&$skiptoken=cursor_abc',
      });

      const result = await graphService.getTenantUsers('user-token', 'tenant-1', {
        pageSize: '10',
      });

      expect(mockGetToken).toHaveBeenCalledWith('user-token', 'tenant-1');
      expect(mockApi).toHaveBeenCalledWith('/users');
      expect(mockSelect).toHaveBeenCalledWith([
        'id',
        'displayName',
        'mail',
        'userPrincipalName',
      ]);
      expect(mockTop).toHaveBeenCalledWith(10);
      expect(result).toEqual({
        items: [
          { id: 'user-1', displayName: 'Adele Vance', email: 'adele@contoso.com' },
          {
            id: 'user-2',
            displayName: null,
            email: 'alex@contoso.onmicrosoft.com',
          },
        ],
        nextCursor: 'cursor_abc',
      });
    });

    it('harus meneruskan $skiptoken jika cursor valid dikirim', async () => {
      mockGet.mockResolvedValue({ value: [] });

      const result = await graphService.getTenantUsers('user-token', 'tenant-1', {
        cursor: 'token_page_2',
      });

      expect(mockQuery).toHaveBeenCalledWith({ $skiptoken: 'token_page_2' });
      expect(result.nextCursor).toBeNull();
    });

    it('harus melempar BadRequestError jika pageSize melebihi batas atau cursor berupa URL', async () => {
      await expect(
        graphService.getTenantUsers('user-token', 'tenant-1', { pageSize: 100 })
      ).rejects.toThrow(BadRequestError);

      await expect(
        graphService.getTenantUsers('user-token', 'tenant-1', {
          cursor: 'https://graph.microsoft.com/v1.0/me',
        })
      ).rejects.toThrow(BadRequestError);
    });

    it('harus memetakan error 401, 403, dan 500 dari Graph SDK', async () => {
      mockGet.mockRejectedValueOnce({ statusCode: 401 });
      await expect(
        graphService.getTenantUsers('user-token', 'tenant-1', {})
      ).rejects.toThrow(UnauthorizedError);

      mockGet.mockRejectedValueOnce({ statusCode: 403 });
      await expect(
        graphService.getTenantUsers('user-token', 'tenant-1', {})
      ).rejects.toThrow(ForbiddenError);

      mockGet.mockRejectedValueOnce({ statusCode: 500 });
      await expect(
        graphService.getTenantUsers('user-token', 'tenant-1', {})
      ).rejects.toThrow(BadGatewayError);
    });
  });

  describe('getMyPhoto', () => {
    it('harus mengembalikan Buffer jika foto tersedia', async () => {
      const sample = new Uint8Array([1, 2, 3]).buffer;
      mockGet.mockResolvedValue(sample);

      const result = await graphService.getMyPhoto('user-token', 'tenant-1');
      expect(mockApi).toHaveBeenCalledWith('/me/photo/$value');
      expect(Buffer.isBuffer(result)).toBe(true);
    });

    it('harus mengembalikan null jika Graph mengembalikan 404', async () => {
      mockGet.mockRejectedValue({ statusCode: 404 });

      const result = await graphService.getMyPhoto('user-token', 'tenant-1');
      expect(result).toBeNull();
    });
  });
});