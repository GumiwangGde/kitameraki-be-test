import { app, HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";
import { errorResponse, handleAuthenticatedHttp } from "../utils/response.util.js";
import { extractBearerToken } from "../utils/graph.util.js";
import { graphService } from "../services/graph.service.js";
import { verifyToken } from "../utils/auth.util.js";

export const getGraphUserController = handleAuthenticatedHttp(
    async (request, context, user) => {
        context.log(`[HTTP GET] Processing GetGraphUsers: ${request.url}`);
        const userToken = extractBearerToken(request.headers.get('authorization'));
        const query = Object.fromEntries(request.query.entries());
        return graphService.getTenantUsers(userToken, user.tenantId, query);
    }
)
app.http('GetGraphUsers', {
    methods: ['GET'],
    authLevel:  'anonymous',
    route: 'graph/users',
    handler: getGraphUserController
});

export async function getGraphMyPhotoHandler(
    request: HttpRequest,
    context: InvocationContext
): Promise<HttpResponseInit> {
    try {
        context.log(`[HTTP GET] Processing GetGraphMyPhoto: ${request.url}`);
        const authHeader = request.headers.get('authorization');
        const user = await verifyToken(authHeader);
        const userToken = extractBearerToken(authHeader);
        const photoBuffer = await graphService.getMyPhoto(userToken, user.tenantId);
        if (!photoBuffer) {
            return { status: 204 };
        }
        return {
            status: 200,
            body: photoBuffer,
            headers: {
                'Content-Type': 'image/jpeg',
            },
        };
    } catch (error) {
        return errorResponse(error, context);
    }
}
app.http('GetGraphMyPhoto', {
    methods: ['GET'],
    authLevel: 'anonymous',
    route: 'graph/me/photo',
    handler: getGraphMyPhotoHandler
})