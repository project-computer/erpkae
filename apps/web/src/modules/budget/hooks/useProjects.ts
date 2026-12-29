import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useProjectStore } from '@/app/store/projectStore';
import type { AddTaskInput } from '../api/budgetApi';
import { budgetApi } from '../api/budgetApi';

export const projectKeys = {
  all: ['projects'] as const,
};

export function useProjects() {
  return useQuery({ queryKey: projectKeys.all, queryFn: budgetApi.projects });
}

/**
 * The project every page works in, and the list to switch between. The choice is remembered per
 * browser; when the remembered project no longer exists the first one takes its place.
 */
export function useSelectedProject() {
  const projectsQuery = useProjects();
  const selectedId = useProjectStore((state) => state.selectedId);
  const setSelectedId = useProjectStore((state) => state.setSelectedId);

  const projects = projectsQuery.data;
  const project = projects?.find((p) => p.id === selectedId) ?? projects?.[0];

  useEffect(() => {
    if (projects && projects.length > 0 && !projects.some((p) => p.id === selectedId)) {
      setSelectedId(projects[0]!.id);
    }
  }, [projects, selectedId, setSelectedId]);

  return {
    project,
    projects: projects ?? [],
    select: setSelectedId,
    isLoading: projectsQuery.isLoading,
    error: projectsQuery.error,
    refetch: projectsQuery.refetch,
  };
}

export function useCreateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: budgetApi.createProject,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: projectKeys.all }),
  });
}

export function useAddTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ projectId, ...body }: { projectId: string } & AddTaskInput) =>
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
