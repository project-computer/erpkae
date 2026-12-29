export interface Task {
  id: string;
  name: string;
  /** Only returned to roles allowed to see cost; null otherwise. */
  budget: number | null;
  /** Only returned to roles allowed to see cost; null otherwise. */
  actualCost: number | null;
  /** Budget minus actual cost; returned to every role. */
  remainingBudget: number;
  progress: number;
  durationDays: number;
}

export interface Project {
  id: string;
  name: string;
  totalDays: number;
  remainingDays: number;
  tasks: Task[];
}

export interface CreateProjectInput {
  name: string;
}
