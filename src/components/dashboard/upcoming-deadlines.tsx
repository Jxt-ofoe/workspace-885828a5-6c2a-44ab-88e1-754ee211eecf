'use client';

import { useEduTrackStore } from '@/lib/store';
import { STATUS_CONFIG } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar } from 'lucide-react';
import { differenceInDays, format } from 'date-fns';

export function UpcomingDeadlines() {
  const { assignments, exams } = useEduTrackStore();

  const now = new Date();
  const upcomingAssignments = assignments
    .filter((a) => a.status !== 'completed' && new Date(a.dueDate) >= now)
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    .slice(0, 4);

  const upcomingExams = exams
    .filter((e) => e.status === 'upcoming' && new Date(e.date) >= now)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 2);

  const combined = [
    ...upcomingAssignments.map((a) => ({
      id: a.id,
      title: a.title,
      subtitle: a.course?.name || '',
      date: new Date(a.dueDate),
      type: 'assignment' as const,
      badge: STATUS_CONFIG[a.status],
    })),
    ...upcomingExams.map((e) => ({
      id: e.id,
      title: e.title,
      subtitle: e.course?.name || '',
      date: new Date(e.date),
      type: 'exam' as const,
      badge: {
        label: 'Exam',
        color:
          'bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-300',
      },
    })),
  ]
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, 5);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold">Upcoming Deadlines</CardTitle>
      </CardHeader>
      <CardContent>
        {combined.length === 0 ? (
          <div className="py-6 text-center">
            <p className="text-sm text-muted-foreground">All caught up! ✨</p>
            <p className="mt-1 text-xs text-muted-foreground/70">
              No upcoming deadlines
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {combined.map((item) => {
              const daysLeft = differenceInDays(item.date, now);
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-lg border border-border/50 p-3 transition-colors hover:bg-muted/30"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-muted">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{item.title}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        {item.subtitle && (
                          <p className="text-xs text-muted-foreground truncate">
                            {item.subtitle}
                          </p>
                        )}
                        <Badge
                          variant="secondary"
                          className="text-[10px] px-1.5 py-0 h-4"
                        >
                          {item.badge.label}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0 ml-2">
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      {format(item.date, 'MMM d')}
                    </span>
                    <span
                      className={`text-xs font-medium tabular-nums ${
                        daysLeft <= 1
                          ? 'text-red-500'
                          : daysLeft <= 3
                            ? 'text-amber-500'
                            : 'text-muted-foreground'
                      }`}
                    >
                      {daysLeft === 0 ? 'Today' : `${daysLeft}d`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
