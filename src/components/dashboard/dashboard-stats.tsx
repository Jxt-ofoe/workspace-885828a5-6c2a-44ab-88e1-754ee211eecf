'use client';

import { useEduTrackStore } from '@/lib/store';
import { Card, CardContent } from '@/components/ui/card';
import { TrendingUp, Target, BookOpen, Award } from 'lucide-react';

export function DashboardStats() {
  const { courses, grades, assignments, exams } = useEduTrackStore();

  let totalPoints = 0;
  let totalCredits = 0;
  const gradedCourses = grades.filter((g) => g.gradePoint !== null);
  for (const grade of gradedCourses) {
    const course = courses.find((c) => c.id === grade.courseId);
    if (course) {
      totalPoints += grade.gradePoint! * course.credits;
      totalCredits += course.credits;
    }
  }
  const currentGPA =
    totalCredits > 0 ? (totalPoints / totalCredits).toFixed(2) : 'N/A';

  const pendingAssignments = assignments.filter(
    (a) => a.status !== 'completed'
  ).length;
  const upcomingExams = exams.filter((e) => e.status === 'upcoming').length;
  const completedCourses = grades.length;

  const stats = [
    {
      label: 'Current GPA',
      value: currentGPA,
      icon: <TrendingUp className="h-4 w-4" />,
      color: 'text-emerald-600 dark:text-emerald-400',
      bg: 'bg-emerald-50 dark:bg-emerald-950/50',
    },
    {
      label: 'Pending Tasks',
      value: pendingAssignments.toString(),
      icon: <Target className="h-4 w-4" />,
      color: 'text-amber-600 dark:text-amber-400',
      bg: 'bg-amber-50 dark:bg-amber-950/50',
    },
    {
      label: 'Upcoming Exams',
      value: upcomingExams.toString(),
      icon: <Award className="h-4 w-4" />,
      color: 'text-orange-600 dark:text-orange-400',
      bg: 'bg-orange-50 dark:bg-orange-950/50',
    },
    {
      label: 'Completed Courses',
      value: completedCourses.toString(),
      icon: <BookOpen className="h-4 w-4" />,
      color: 'text-sky-600 dark:text-sky-400',
      bg: 'bg-sky-50 dark:bg-sky-950/50',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {stats.map((stat) => (
        <Card key={stat.label} className="transition-shadow hover:shadow-md">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-lg ${stat.bg}`}
              >
                <span className={stat.color}>{stat.icon}</span>
              </div>
            </div>
            <div className="mt-3">
              <p
                className={`text-2xl font-bold tabular-nums tracking-tight ${stat.color}`}
              >
                {stat.value}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">{stat.label}</p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
