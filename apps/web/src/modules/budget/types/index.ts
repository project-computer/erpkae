export interface Task {
  id: string;
  name: string;
  /** Money fields are integer satang (1 baht = 100 satang). Only returned to roles allowed to see cost; null otherwise. */
  budgetSatang: number | null;
  /** Only returned to roles allowed to see cost; null otherwise. */
  actualCostSatang: number | null;
  /** Budget minus actual cost; returned to every role. */
  remainingBudgetSatang: number;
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
