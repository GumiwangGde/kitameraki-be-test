interface RawGraphUser {
    id: string;
    displayName?: string | null;
    mail?: string | null;
    userPrincipalName?: string | null;
}

export interface TenantUser {
    id: string;
    displayName: string | null;
    email: string | null;
}

export interface PaginatedUsersDTO {
    items: TenantUser[];
    nextCursor: string | null;
}

export interface RawGraphUsersResponse {
    value?: RawGraphUser[];
    '@odata.nextLink'?: string;
}