// EduTrack Type Definitions

export interface Course {
  id: string;
  name: string;
  instructor: string;
  location: string;
  credits: number;
  category: 'required' | 'elective' | 'general';
  dayOfWeek: number; // 0=Monday
  startTime: string;
  endTime: string;
  weekStart: number;
  weekEnd: number;
  color: string;
  semester: string;
  createdAt: string;
  updatedAt: string;
}

export interface Assignment {
  id: string;
  courseId: string;
  title: string;
  description: string;
  dueDate: string;
  status: 'todo' | 'in_progress' | 'completed' | 'overdue';
  priority: 'low' | 'medium' | 'high';
  reminderDays: number;
  createdAt: string;
  updatedAt: string;
  course?: Course;
}

export interface Exam {
  id: string;
  courseId: string;
  title: string;
  date: string;
  startTime: string;
  location: string;
  seat: string;
  status: 'upcoming' | 'completed';
  note: string;
  createdAt: string;
  updatedAt: string;
  course?: Course;
}

export interface Grade {
  id: string;
  courseId: string;
  score: number | null;
  gradePoint: number | null;
  level: string;
  semester: string;
  createdAt: string;
  updatedAt: string;
  course?: Course;
}

export interface Semester {
  id: string;
  name: string;
  startDate: string;
  endDate: DateTime;
  gpaTarget: number;
  isCurrent: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Bookmark {
  id: string;
  content: string;
  author: string;
  category: string;
  createdAt: string;
}

export interface DailyQuote {
  content: string;
  author: string;
  category: string;
}

export interface RecognitionResult {
  type: 'schedule' | 'transcript';
  courses: Partial<Course>[];
  grades: Partial<Grade>[];
  rawText: string;
}

export type ViewType = 'dashboard' | 'courses' | 'assignments' | 'exams' | 'statistics' | 'recognize' | 'settings';

export const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
export const DAY_NAMES_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export const COURSE_COLORS = [
  '#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f97316',
  '#eab308', '#22c55e', '#14b8a6', '#06b6d4', '#3b82f6',
  '#a855f7', '#d946ef', '#0ea5e9', '#10b981', '#f59e0b',
] as const;

export const STATUS_CONFIG = {
  todo: { label: 'To Do', color: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300' },
  in_progress: { label: 'In Progress', color: 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300' },
  completed: { label: 'Completed', color: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' },
  overdue: { label: 'Overdue', color: 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300' },
} as const;

export const PRIORITY_CONFIG = {
  low: { label: 'Low', color: 'text-slate-500' },
  medium: { label: 'Medium', color: 'text-amber-500' },
  high: { label: 'High', color: 'text-red-500' },
} as const;

export const CATEGORY_CONFIG = {
  required: { label: 'Required', color: 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300' },
  elective: { label: 'Elective', color: 'bg-purple-50 text-purple-700 dark:bg-purple-950 dark:text-purple-300' },
  general: { label: 'General', color: 'bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300' },
} as const;

export type DateTime = string;
