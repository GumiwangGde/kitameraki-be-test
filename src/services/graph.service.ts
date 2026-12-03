import { Client, ResponseType } from '@microsoft/microsoft-graph-client';
import { acquireGraphToken, createGraphClient, extractSkipToken, mapGraphError } from '../utils/graph.util.js';
import { TenantUser, PaginatedUsersDTO, RawGraphUsersResponse } from '../dtos/graph.dto.js'
import { validateGraphUsersQuery } from '../validators/graph.validator.js';

export class GraphService {
    constructor(
        private readonly getToken: (token: string, tenantId: string) => Promise<string> = acquireGraphToken,
        private readonly makeClient: (graphToken: string) => Client = createGraphClient
    ) { }
    async getTenantUsers(
        userAccessToken: string,
        tenantId: string,
        queryInput: unknown
    ): Promise<PaginatedUsersDTO> {
        const { pageSize, cursor } = validateGraphUsersQuery(queryInput);
        const graphToken = await this.getToken(userAccessToken, tenantId);
        const client = this.makeClient(graphToken);
        try {
            let req = client
                .api('/users')
                .select(['id', 'displayName', 'mail', 'userPrincipalName'])
                .top(pageSize);
            if (cursor) {
                req = req.query({ $skiptoken: cursor });
            }
            const response = (await req.get()) as RawGraphUsersResponse;
            const items: TenantUser[] = (response.value ?? []).map((user) => ({
                id: user.id,
                displayName: user.displayName ?? null,
                email: user.mail || user.userPrincipalName || null,
            }));
            return {
                items,
                nextCursor: extractSkipToken(response['@odata.nextLink']),
            };
        } catch (error: unknown) {
            return mapGraphError(error);
        }
    }
    
    async getMyPhoto(userAccessToken: string, tenantId: string): Promise<Buffer | null> {
        const graphToken = await this.getToken(userAccessToken, tenantId);
        const client = this.makeClient(graphToken);
        try {
            const data = await client
                .api('/me/photo/$value')
                .responseType(ResponseType.ARRAYBUFFER)
                .get();
            return Buffer.from(data as ArrayBuffer);
        } catch (error: unknown) {
            const graphErr = error as { statusCode?: number };
            if (graphErr?.statusCode === 404) {
                return null;
            }
            return mapGraphError(error);
        }
    }
}
export const graphService = new GraphService();