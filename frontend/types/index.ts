export type User = { id: string; email: string; timezone: string; createdAt: string };

export type Habit = {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt?: string;
  checkedInToday: boolean;
  currentStreak: number;
  longestStreak: number;
};

export type CheckIn = {
  id: string;
  localDate: string;
  checkedInAt: string;
  timezone: string;
};

export type PaginationState = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};
