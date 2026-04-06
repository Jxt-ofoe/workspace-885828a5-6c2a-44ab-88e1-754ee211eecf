'use client';

import { useEffect, useCallback, useState } from 'react';
import { useEduTrackStore } from '@/lib/store';
import { Sidebar } from '@/components/sidebar';
import { DailyQuoteCard } from '@/components/daily-quote';
import { TodayCourses } from '@/components/dashboard/today-courses';
import { UpcomingDeadlines } from '@/components/dashboard/upcoming-deadlines';
import { DashboardStats } from '@/components/dashboard/dashboard-stats';
import { QuickActions } from '@/components/dashboard/quick-actions';
import { WeeklySchedule } from '@/components/courses/weekly-schedule';
import { CourseList } from '@/components/courses/course-list';
import { AssignmentList } from '@/components/assignments/assignment-list';
import { ExamList } from '@/components/exams/exam-list';
import StatisticsPage from '@/components/stats/statistics-page';
import { ScreenshotUpload } from '@/components/recognize/screenshot-upload';
import { SettingsPage } from '@/components/settings/settings-page';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';

function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-48" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    </div>
  );
}

function DashboardView() {
  return (
    <div className="space-y-5">
      <DashboardStats />
      <div className="grid gap-4 lg:grid-cols-2">
        <TodayCourses />
        <UpcomingDeadlines />
      </div>
      <div>
        <h3 className="text-sm font-semibold tracking-tight mb-3">Quick Actions</h3>
        <QuickActions />
      </div>
    </div>
  );
}

function CoursesView() {
  return (
    <Tabs defaultValue="schedule" className="space-y-4">
      <TabsList className="h-8">
        <TabsTrigger value="schedule" className="text-xs h-7 px-3">
          Schedule
        </TabsTrigger>
        <TabsTrigger value="list" className="text-xs h-7 px-3">
          All Courses
        </TabsTrigger>
      </TabsList>
      <TabsContent value="schedule" className="mt-0">
        <WeeklySchedule />
      </TabsContent>
      <TabsContent value="list" className="mt-0">
        <CourseList />
      </TabsContent>
    </Tabs>
  );
}

export default function EduTrackApp() {
  const {
    currentView,
    sidebarOpen,
    setSidebarOpen,
    setCourses,
    setAssignments,
    setExams,
    setGrades,
    setBookmarks,
    dataLoaded,
    setDataLoaded,
  } = useEduTrackStore();

  const [loading, setLoading] = useState(!dataLoaded);

  const loadAllData = useCallback(async () => {
    try {
      const [coursesRes, assignmentsRes, examsRes, gradesRes, bookmarksRes] =
        await Promise.all([
          fetch('/api/courses'),
          fetch('/api/assignments'),
          fetch('/api/exams'),
          fetch('/api/grades'),
          fetch('/api/quotes'),
        ]);

      const [courses, assignments, exams, grades, bookmarks] = await Promise.all([
        coursesRes.json(),
        assignmentsRes.json(),
        examsRes.json(),
        gradesRes.json(),
        bookmarksRes.json(),
      ]);

      setCourses(courses);
      setAssignments(assignments);
      setExams(exams);
      setGrades(grades);
      setBookmarks(bookmarks);
      setDataLoaded(true);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  }, [setCourses, setAssignments, setExams, setGrades, setBookmarks, setDataLoaded]);

  useEffect(() => {
    if (!dataLoaded) {
      loadAllData();
    } else {
      setLoading(false);
    }
  }, [dataLoaded, loadAllData]);

  // Keyboard shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Don't trigger shortcuts when typing in inputs
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const viewTitle: Record<string, string> = {
    dashboard: 'Dashboard',
    courses: 'Courses',
    assignments: 'Assignments',
    exams: 'Exams',
    statistics: 'Statistics',
    recognize: 'Screenshot Recognition',
    settings: 'Settings',
  };

  const renderView = () => {
    switch (currentView) {
      case 'dashboard':
        return <DashboardView />;
      case 'courses':
        return <CoursesView />;
      case 'assignments':
        return <AssignmentList />;
      case 'exams':
        return <ExamList />;
      case 'statistics':
        return <StatisticsPage />;
      case 'recognize':
        return <ScreenshotUpload />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar />
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top bar */}
        <header className="flex h-14 items-center gap-3 border-b border-border bg-card px-4 md:px-6 flex-shrink-0">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 md:hidden"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-4 w-4" />
          </Button>
          <div className="flex-1 min-w-0">
            <h1 className="text-sm font-semibold tracking-tight truncate">
              {viewTitle[currentView]}
            </h1>
          </div>
        </header>

        {/* Main content */}
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-5xl px-4 md:px-6 py-5">
            {/* Daily Quote - shown on dashboard */}
            {currentView === 'dashboard' && <DailyQuoteCard />}

            {currentView === 'dashboard' && (
              <div className="mt-5">{loading ? <LoadingSkeleton /> : renderView()}</div>
            )}

            {currentView !== 'dashboard' && (
              <div>{loading ? <LoadingSkeleton /> : renderView()}</div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
