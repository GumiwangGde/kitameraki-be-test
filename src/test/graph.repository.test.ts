import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Client } from '@microsoft/microsoft-graph-client';
import { GraphRepository } from '../repositories/graph.repository.js';
import {
  BadGatewayError,
  ForbiddenError,
  UnauthorizedError,
} from '../utils/errors.util.js';

describe('GraphRepository Unit Tests', () => {
  const mockGetToken = vi.fn<() => Promise<string>>();
  const mockGet = vi.fn();
  const mockQuery = vi.fn();
  const mockTop = vi.fn();
  const mockSelect = vi.fn();
  const mockResponseType = vi.fn();
  const mockApi = vi.fn();
  const mockMakeClient = vi.fn();

  let graphRepository: GraphRepository;

  beforeEach(() => {
    vi.clearAllMocks();
    mockGet.mockReset();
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

    graphRepository = new GraphRepository(mockGetToken, mockMakeClient);
  });

  describe('findUsers', () => {
    it('harus mengambil daftar users dan nextLink dari Graph SDK', async () => {
      mockGet.mockResolvedValueOnce({
        value: [
          {
            id: 'user-1',
            displayName: 'Adele Vance',
            userPrincipalName: 'adelev@contoso.onmicrosoft.com',
          },
          {
            id: 'user-2',
            displayName: null,
            userPrincipalName: 'alex@contoso.onmicrosoft.com',
          },
        ],
        '@odata.nextLink': 'https://graph.microsoft.com/v1.0/users?$top=10&$skiptoken=cursor_abc',
      });

      const result = await graphRepository.findUsers('user-token', 'tenant-1', 10, 'cursor_0');

      expect(mockGetToken).toHaveBeenCalledWith('user-token', 'tenant-1');
      expect(mockApi).toHaveBeenCalledWith('/users');
      expect(mockSelect).toHaveBeenCalledWith(['id', 'displayName', 'userPrincipalName']);
      expect(mockTop).toHaveBeenCalledWith(10);
      expect(mockQuery).toHaveBeenCalledWith({ $skiptoken: 'cursor_0' });
      expect(result.users).toHaveLength(2);
      expect(result.nextLink).toBe(
        'https://graph.microsoft.com/v1.0/users?$top=10&$skiptoken=cursor_abc'
      );
    });

    it('harus memetakan error 401, 403, dan 500 dari Graph SDK', async () => {
      mockGet.mockRejectedValueOnce({ statusCode: 401 });
      await expect(
        graphRepository.findUsers('user-token', 'tenant-1', 10)
      ).rejects.toThrow(UnauthorizedError);

      mockGet.mockRejectedValueOnce({ statusCode: 403 });
      await expect(
        graphRepository.findUsers('user-token', 'tenant-1', 10)
      ).rejects.toThrow(ForbiddenError);

      mockGet.mockRejectedValueOnce({ statusCode: 500 });
      await expect(
        graphRepository.findUsers('user-token', 'tenant-1', 10)
      ).rejects.toThrow(BadGatewayError);
    });
  });

  describe('findMyPhoto', () => {
    it('harus mengembalikan Buffer dari /me/photos/48x48/$value', async () => {
      const sample = new Uint8Array([1, 2, 3]).buffer;
      mockGet.mockResolvedValueOnce(sample);

      const result = await graphRepository.findMyPhoto('user-token', 'tenant-1');

      expect(mockApi).toHaveBeenCalledWith('/me/photos/48x48/$value');
      expect(Buffer.isBuffer(result)).toBe(true);
    });

    it('harus mengembalikan null jika Graph mengembalikan 404', async () => {
      mockGet.mockRejectedValueOnce({ statusCode: 404 });

      const result = await graphRepository.findMyPhoto('user-token', 'tenant-1');
      expect(result).toBeNull();
    });
  });
});
