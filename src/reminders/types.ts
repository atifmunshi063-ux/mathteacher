export interface Reminder {
  id: string;
  title: string;
  description?: string;
  dueDate: string; // ISO date string
  isCompleted: boolean;
  createdAt: string;
}
