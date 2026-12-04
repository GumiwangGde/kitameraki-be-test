
import { extractSkipToken} from '../utils/graph.util.js';
import { TenantUser, PaginatedUsersDTO } from '../dtos/graph.dto.js'
import { validateGraphUsersQuery } from '../validators/graph.validator.js';
import { GraphRepository, graphRepository } from '../repositories/graph.repository.js';

export class GraphService {
    constructor(private readonly repo: GraphRepository = graphRepository) { }

    async getTenantUsers(
        userAccessToken: string,
        tenantId: string,
        queryInput: unknown
    ): Promise<PaginatedUsersDTO> {
        const { pageSize, cursor } = validateGraphUsersQuery(queryInput);
        const { users, nextLink } = await this.repo.findUsers(
            userAccessToken,
            tenantId,
            pageSize,
            cursor
        );

        const items: TenantUser[] = users.map((user) => ({
            id: user.id,
            displayName: user.displayName ?? null,
            email: user.userPrincipalName || null,
        }));

        return { items, nextCursor: extractSkipToken(nextLink) };
    }

    async getMyPhoto(userAccessToken: string, tenantId: string): Promise<Buffer | null> {
        return this.repo.findMyPhoto(userAccessToken, tenantId);
    }
}

export const graphService = new GraphService();