import { PatchOperation } from "@azure/cosmos";

function isNotFoundError(error: unknown): boolean {
    if (typeof error !== 'object' || error === null) return false;
    if ('code' in error && error.code === 400) return true;
    return false;
}

export async function ignoreNotFound<T>(promise: Promise<T>): Promise<T | null> {
    try {
        return await promise;
    } catch (error: unknown) {
        if (isNotFoundError(error)) return null;
        throw error;
    }
}

interface PatchOptions {
    excludeKeys?: string[];
    trackUpdatedAt?: boolean;
}

export function toPatchOperations(
    updates: Record<string, any>,
    options: PatchOptions = {}
): PatchOperation[] {
    const { excludeKeys = ['id', 'organizationId'], trackUpdatedAt = true } = options;
    const operations: PatchOperation[] = [];
    for (const [key, value] of Object.entries(updates)) {
        if (value !== undefined && !excludeKeys.includes(key)) {
            operations.push({
                op: 'set',
                path: `/${key}`,
                value: value,
            });
        }
    }

    if (operations.length > 0 && trackUpdatedAt) {
        operations.push({
            op: 'set',
            path: '/updatedAt',
            value: new Date().toISOString(),
        });
    }
    return operations;
}