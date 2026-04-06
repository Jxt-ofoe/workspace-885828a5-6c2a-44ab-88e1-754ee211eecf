import { create } from 'zustand';
import type { ViewType, Course, Assignment, Exam, Grade, Bookmark } from './types';

interface EduTrackState {
  // Navigation
  currentView: ViewType;
  setCurrentView: (view: ViewType) => void;

  // UI State
  sidebarOpen: boolean;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;

  // Courses
  courses: Course[];
  setCourses: (courses: Course[]) => void;
  addCourse: (course: Course) => void;
  updateCourse: (id: string, data: Partial<Course>) => void;
  removeCourse: (id: string) => void;

  // Assignments
  assignments: Assignment[];
  setAssignments: (assignments: Assignment[]) => void;
  addAssignment: (assignment: Assignment) => void;
  updateAssignment: (id: string, data: Partial<Assignment>) => void;
  removeAssignment: (id: string) => void;

  // Exams
  exams: Exam[];
  setExams: (exams: Exam[]) => void;
  addExam: (exam: Exam) => void;
  updateExam: (id: string, data: Partial<Exam>) => void;
  removeExam: (id: string) => void;

  // Grades
  grades: Grade[];
  setGrades: (grades: Grade[]) => void;
  addGrade: (grade: Grade) => void;
  updateGrade: (id: string, data: Partial<Grade>) => void;
  removeGrade: (id: string) => void;

  // Bookmarks
  bookmarks: Bookmark[];
  setBookmarks: (bookmarks: Bookmark[]) => void;
  addBookmark: (bookmark: Bookmark) => void;
  removeBookmark: (id: string) => void;
  isBookmarked: (content: string) => boolean;

  // Data loaded flag
  dataLoaded: boolean;
  setDataLoaded: (loaded: boolean) => void;
}

export const useEduTrackStore = create<EduTrackState>((set, get) => ({
  // Navigation
  currentView: 'dashboard',
  setCurrentView: (view) => set({ currentView: view }),

  // UI State
  sidebarOpen: false,
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),

  // Courses
  courses: [],
  setCourses: (courses) => set({ courses }),
  addCourse: (course) => set((s) => ({ courses: [...s.courses, course] })),
  updateCourse: (id, data) =>
    set((s) => ({
      courses: s.courses.map((c) => (c.id === id ? { ...c, ...data } : c)),
    })),
  removeCourse: (id) =>
    set((s) => ({ courses: s.courses.filter((c) => c.id !== id) })),

  // Assignments
  assignments: [],
  setAssignments: (assignments) => set({ assignments }),
  addAssignment: (assignment) =>
    set((s) => ({ assignments: [...s.assignments, assignment] })),
  updateAssignment: (id, data) =>
    set((s) => ({
      assignments: s.assignments.map((a) =>
        a.id === id ? { ...a, ...data } : a
      ),
    })),
  removeAssignment: (id) =>
    set((s) => ({ assignments: s.assignments.filter((a) => a.id !== id) })),

  // Exams
  exams: [],
  setExams: (exams) => set({ exams }),
  addExam: (exam) => set((s) => ({ exams: [...s.exams, exam] })),
  updateExam: (id, data) =>
    set((s) => ({
      exams: s.exams.map((e) => (e.id === id ? { ...e, ...data } : e)),
    })),
  removeExam: (id) =>
    set((s) => ({ exams: s.exams.filter((e) => e.id !== id) })),

  // Grades
  grades: [],
  setGrades: (grades) => set({ grades }),
  addGrade: (grade) => set((s) => ({ grades: [...s.grades, grade] })),
  updateGrade: (id, data) =>
    set((s) => ({
      grades: s.grades.map((g) => (g.id === id ? { ...g, ...data } : g)),
    })),
  removeGrade: (id) =>
    set((s) => ({ grades: s.grades.filter((g) => g.id !== id) })),

  // Bookmarks
  bookmarks: [],
  setBookmarks: (bookmarks) => set({ bookmarks }),
  addBookmark: (bookmark) =>
    set((s) => ({ bookmarks: [...s.bookmarks, bookmark] })),
  removeBookmark: (id) =>
    set((s) => ({ bookmarks: s.bookmarks.filter((b) => b.id !== id) })),
  isBookmarked: (content) =>
    get().bookmarks.some((b) => b.content === content),

  // Data loaded
  dataLoaded: false,
  setDataLoaded: (loaded) => set({ dataLoaded: loaded }),
}));
