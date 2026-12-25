import { request } from '@/shared/lib/apiClient';
import type { Project } from '../types';

export interface AddTaskInput {
  name: string;
  budget: number;
  durationDays?: number;
}

export const budgetApi = {
  projects: () => request<Project[]>('/projects'),
  addTask: (projectId: string, body: AddTaskInput) =>
    request<Project>(`/projects/${projectId}/tasks`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateProgress: (taskId: string, delta: number) =>
    request(`/tasks/${taskId}/progress`, { method: 'PATCH', body: JSON.stringify({ delta }) }),
};
