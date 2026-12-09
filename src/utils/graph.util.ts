import { ConfidentialClientApplication } from "@azure/msal-node";
import { Client } from "@microsoft/microsoft-graph-client";
import {
    BadGatewayError,
    ForbiddenError,
    InternalServerError,
    UnauthorizedError,
} from './errors.util.js';

export function extractBearerToken(authHeader: string | null): string {
    if (!authHeader || !authHeader?.startsWith('Bearer ')) {
        throw new UnauthorizedError('Authorization header wajib disertakan dengan format Bearer');
    }

    const token = authHeader.substring(7).trim();
    if (!token) throw new UnauthorizedError('Token tidak boleh kosong');

    return token;
}

export async function acquireGraphToken(
    userAccessToken: string,
    tenantId: string
): Promise<string> {
    const clientId = process.env.AZURE_CLIENT_ID;
    const clientSecret = process.env.AZURE_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
        throw new InternalServerError("Konfigurasi AZURE_CLIENT_ID belum diatur di server");
    }

    const cca = new ConfidentialClientApplication({
        auth: {
            clientId,
            clientSecret,
            authority: `https://login.microsoftonline.com/${tenantId}`
        }
    })

    try {
        const result = await cca.acquireTokenOnBehalfOf({
            oboAssertion: userAccessToken,
            scopes: ['https://graph.microsoft.com/.default']
        });

        if (!result?.accessToken) {
            throw new BadGatewayError('Gagal memperoleh token akses Microsoft Graph.');
        }

        return result.accessToken;
    } catch (error: unknown) {
        if (error instanceof UnauthorizedError || error instanceof ForbiddenError || error instanceof BadGatewayError) {
            throw error;
        }

        const msalErr = error as { errorCode?: string, message?: string };
        const msg = `${msalErr?.errorCode || ''} || ${msalErr?.message || ''}`.toLowerCase();

        if (
            msg.includes('consent_required') ||
            msg.includes('interaction_required') ||
            msg.includes('aadsts65001') ||
            msg.includes('insufficient')
        ) {
            throw new ForbiddenError(
                'Izin Microsoft Graph belum mencukupi atau memerlukan persetujuan admin.'
            );
        }

        if (
            msg.includes('invalid_grant') ||
            msg.includes('aadsts50013') ||
            msg.includes('expired')
        ) {
            throw new UnauthorizedError(
                'Sesi autentikasi tidak valid atau telah kedaluwarsa. Silakan login ulang.'
            );
        }

        throw new BadGatewayError('Gagal melakukan pertukaran token dengan Microsoft Entra.')
    }
}

export function createGraphClient(graphAccessToken: string): Client {
    return Client.init({
        authProvider: (done) => {
            done(null, graphAccessToken);
        }
    })
}

export const extractSkipToken = (nextLink?: string): string | null => {
    if (!nextLink) return null;
    try {
        const url = new URL(nextLink);
        return url.searchParams.get('$skiptoken');
    } catch {
        return null;
    }
}

export const mapGraphError = (err: unknown): never => {
    const graphErr = err as { statusCode?: number };
    if (graphErr?.statusCode === 401) {
        throw new UnauthorizedError('Autentikasi Microsoft Graph tidak valid atau kedaluwarsa.');
    }
    if (graphErr?.statusCode === 403) {
        throw new ForbiddenError('Izin Microsoft Graph tidak mencukupi untuk mengakses data ini.');
    }
    if (graphErr?.statusCode === 429) {
        throw new BadGatewayError('Terlalu banyak permintaan ke Microsoft Graph. Silakan coba lagi.');
    }
    throw new BadGatewayError('Gagal mengambil data dari Microsoft Graph.');
}

export async function executeGraphCall<T>(promise: Promise<T>): Promise<T>;
export async function executeGraphCall<T>(
    promise: Promise<T>,
    options: { ignoreNotFound: true }
): Promise<T | null>;
export async function executeGraphCall<T>(
    promise: Promise<T>,
    options?: { ignoreNotFound?: boolean }
): Promise<T | null> {
    try {
        return await promise;
    } catch (error: unknown) {
        const graphErr = error as { statusCode?: number };
        if (options?.ignoreNotFound && graphErr?.statusCode === 404) return null;
        return mapGraphError(error);
    }
}