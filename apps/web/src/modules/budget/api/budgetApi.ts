import { request } from '@/shared/lib/apiClient';
import type { CreateProjectInput, Project, Task } from '../types';

export interface AddTaskInput {
  name: string;
  /** In satang, like every amount crossing the API. */
  budgetSatang: number;
  durationDays?: number;
}

export const budgetApi = {
  projects: () => request<Project[]>('/projects'),
  createProject: (body: CreateProjectInput) =>
    request<Project>('/projects', { method: 'POST', body: JSON.stringify(body) }),
  addTask: (projectId: string, body: AddTaskInput) =>
    request<Project>(`/projects/${projectId}/tasks`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateProgress: (taskId: string, delta: number) =>
    request<Task>(`/tasks/${taskId}/progress`, {
      method: 'PATCH',
      body: JSON.stringify({ delta }),
    }),
};
