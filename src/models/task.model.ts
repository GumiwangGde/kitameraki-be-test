export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskStatus = 'todo' | 'in-progress' | 'completed';

export interface Task {
    id: string;
    organizationId: string;
    title: string;
    description?: string;
    dueDate?: string;
    priority?: TaskPriority;
    status: TaskStatus;
    tags?: string[];
    customFields?: Record<string, any>;
    assignee?: {
        assigneeId?: string | null,
        assigneeName?: string | null,
    }
    createdAt?: string;
    updatedAt?: string;
}