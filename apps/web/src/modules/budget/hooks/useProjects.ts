import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { budgetApi } from '../api/budgetApi';

export const projectKeys = {
  all: ['projects'] as const,
};

export function useProjects() {
  return useQuery({ queryKey: projectKeys.all, queryFn: budgetApi.projects });
}

export function useAddTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ projectId, ...body }: { projectId: string; name: string; budget: number; durationDays?: number }) =>
      budgetApi.addTask(projectId, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: projectKeys.all }),
  });
}

export function useUpdateProgress() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, delta }: { taskId: string; delta: number }) =>
      budgetApi.updateProgress(taskId, delta),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: projectKeys.all }),
  });
}
