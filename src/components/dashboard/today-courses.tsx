'use client';

import { useEduTrackStore } from '@/lib/store';
import { DAY_NAMES_SHORT } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Clock, MapPin } from 'lucide-react';

export function TodayCourses() {
  const { courses } = useEduTrackStore();

  const today = new Date().getDay();
  const dayIndex = today === 0 ? 6 : today - 1;

  const todayCourses = courses
    .filter((c) => c.dayOfWeek === dayIndex)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold">
          Today&apos;s Courses
          <span className="ml-2 text-xs font-normal text-muted-foreground">
            {DAY_NAMES_SHORT[dayIndex]}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {todayCourses.length === 0 ? (
          <div className="py-6 text-center">
            <p className="text-sm text-muted-foreground">No classes today 🎉</p>
            <p className="mt-1 text-xs text-muted-foreground/70">
              Enjoy your free time!
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {todayCourses.map((course) => (
              <div
                key={course.id}
                className="flex items-start gap-3 rounded-lg border border-border/50 p-3 transition-colors hover:bg-muted/30"
              >
                <div
                  className="mt-0.5 h-8 w-1.5 flex-shrink-0 rounded-full"
                  style={{ backgroundColor: course.color }}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{course.name}</p>
                  <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {course.startTime} - {course.endTime}
                    </span>
                    {course.location && (
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {course.location}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
