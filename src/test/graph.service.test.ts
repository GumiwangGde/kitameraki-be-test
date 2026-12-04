import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GraphService } from '../services/graph.service.js';
import { GraphRepository } from '../repositories/graph.repository.js';
import { BadRequestError } from '../utils/errors.util.js';

describe('GraphService Unit Tests', () => {
  let graphService: GraphService;
  let mockFindUsers: ReturnType<typeof vi.fn>;
  let mockFindMyPhoto: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockFindUsers = vi.fn();
    mockFindMyPhoto = vi.fn();

    const mockRepo: Partial<GraphRepository> = {
      findUsers: mockFindUsers as GraphRepository['findUsers'],
      findMyPhoto: mockFindMyPhoto as GraphRepository['findMyPhoto'],
    };

    graphService = new GraphService(mockRepo as GraphRepository);
  });

  describe('getTenantUsers', () => {
    it('harus mengembalikan daftar user dan nextCursor', async () => {
      mockFindUsers.mockResolvedValueOnce({
        users: [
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
        nextLink: 'https://graph.microsoft.com/v1.0/users?$top=10&$skiptoken=cursor_abc',
      });

      const result = await graphService.getTenantUsers('user-token', 'tenant-1', {
        pageSize: '10',
      });

      expect(mockFindUsers).toHaveBeenCalledWith('user-token', 'tenant-1', 10, undefined);
      expect(result).toEqual({
        items: [
          {
            id: 'user-1',
            displayName: 'Adele Vance',
            email: 'adelev@contoso.onmicrosoft.com',
          },
          {
            id: 'user-2',
            displayName: null,
            email: 'alex@contoso.onmicrosoft.com',
          },
        ],
        nextCursor: 'cursor_abc',
      });
    });

    it('harus meneruskan cursor jika valid dikirim', async () => {
      mockFindUsers.mockResolvedValueOnce({
        users: [],
        nextLink: undefined,
      });

      const result = await graphService.getTenantUsers('user-token', 'tenant-1', {
        cursor: 'token_page_2',
      });

      expect(mockFindUsers).toHaveBeenCalledWith('user-token', 'tenant-1', 10, 'token_page_2');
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
  });

  describe('getMyPhoto', () => {
    it('harus mengembalikan Buffer jika foto tersedia', async () => {
      const sample = Buffer.from([1, 2, 3]);
      mockFindMyPhoto.mockResolvedValueOnce(sample);

      const result = await graphService.getMyPhoto('user-token', 'tenant-1');
      expect(mockFindMyPhoto).toHaveBeenCalledWith('user-token', 'tenant-1');
      expect(Buffer.isBuffer(result)).toBe(true);
    });

    it('harus mengembalikan null jika repository mengembalikan null', async () => {
      mockFindMyPhoto.mockResolvedValueOnce(null);

      const result = await graphService.getMyPhoto('user-token', 'tenant-1');
      expect(result).toBeNull();
    });
  });
});
