import { Client, ResponseType } from "@microsoft/microsoft-graph-client";
import { acquireGraphToken, createGraphClient, executeGraphCall } from "../utils/graph.util.js";
import { RawGraphUsersResponse } from "../dtos/graph.dto.js";

export class GraphRepository {
    constructor(
        private readonly getToken: (token: string, tenantId: string) => Promise<string> = acquireGraphToken,
        private readonly makeClient: (graphToken: string) => Client = createGraphClient
    ) { }

    private async getClient(userAccessToken: string, tenantId: string): Promise<Client> {
        const graphToken = await this.getToken(userAccessToken, tenantId);
        const client = this.makeClient(graphToken);
        return client;
    }

    async findUsers(userAccessToken: string, tenantId: string, pageSize: number, cursor?: string) {
        const client = await this.getClient(userAccessToken, tenantId)
        let req = client
            .api('/users')
            .select(['id', 'displayName', 'userPrincipalName'])
            .top(pageSize);

        if (cursor) req = req.query({ $skiptoken: cursor });

        const response = (await executeGraphCall(req.get())) as RawGraphUsersResponse;
        const users = response.value ?? [];

        return {
            users,
            nextLink: response['@odata.nextLink']
        }
    }

    async findMyPhoto(userAccessToken: string, tenantId: string) {
        const client = await this.getClient(userAccessToken, tenantId);

        const data = await executeGraphCall(
            client
                .api('/me/photos/48x48/$value')
                .responseType(ResponseType.ARRAYBUFFER)
                .get(),
            { ignoreNotFound: true }
        );

        return data ? Buffer.from(data as ArrayBuffer) : null;
    }
}

export const graphRepository = new GraphRepository();