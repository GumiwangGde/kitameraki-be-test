import { Task, TaskPriority, TaskStatus } from '../models/task.model.js';

export interface CreateTaskDTO {
    id?: string;
    organizationId: string;
    title: string;
    description?: string;
    dueDate?: string;
    priority?: TaskPriority;
    status?: TaskStatus;
    tags?: string[];
    assignee?: {
        assigneeId?: string | null,
        assigneeName?: string | null,
    }
    customFields?: Record<string, any>;
}

export type UpdateTaskDTO = Partial<Omit<Task, 'id' | 'organizationId'>>;

export interface TaskQueryFilterDTO {
    organizationId: string;
    search?: string;
    status?: TaskStatus;
    priority?: TaskPriority;
    dueDate?: string,
    tags?: string,
    assigneeId?: string | null,
    assigneeName?: string | null,
    sortBy?: 'title' | 'dueDate' | 'priority' | 'status' | 'createdAt';
    sortOrder?: 'asc' | 'desc';
    page?: number;
    pageSize?: number;
}

export interface PaginatedTasksDTO {
    items: Task[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
}