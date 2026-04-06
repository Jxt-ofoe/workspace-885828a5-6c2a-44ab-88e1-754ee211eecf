'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useEduTrackStore } from '@/lib/store';
import type { Course } from '@/lib/types';
import { DAY_NAMES_SHORT, COURSE_COLORS } from '@/lib/types';
import { CourseFormDialog } from './course-form-dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { MapPin } from 'lucide-react';

// Constants
const START_HOUR = 8;
const END_HOUR = 21;
const HOURS = END_HOUR - START_HOUR;
const HOUR_HEIGHT = 64; // px per hour
const HEADER_HEIGHT = 40; // px for day headers
const TIME_COL_WIDTH = 56; // px for time labels column
const MIN_COL_WIDTH = 100; // px minimum column width

// Utility: parse "HH:mm" to minutes from midnight
function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

// Utility: format minutes to "HH:mm" display
function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

interface CourseBlockProps {
  course: Course;
  onEdit: (course: Course) => void;
}

function CourseBlock({ course, onEdit }: CourseBlockProps) {
  const startMin = timeToMinutes(course.startTime);
  const endMin = timeToMinutes(course.endTime);
  const top = ((startMin - START_HOUR * 60) / 60) * HOUR_HEIGHT;
  const height = Math.max(((endMin - startMin) / 60) * HOUR_HEIGHT, 24);
  const isShort = height < 48;

  return (
    <div
      className="absolute left-1 right-1 rounded-md px-1.5 overflow-hidden cursor-pointer transition-all hover:opacity-90 hover:shadow-md hover:z-10"
      style={{
        top: `${top}px`,
        height: `${height}px`,
        backgroundColor: course.color,
        color: '#ffffff',
      }}
      onClick={() => onEdit(course)}
    >
      <div className="flex flex-col justify-start h-full">
        <p className={`font-medium leading-tight truncate ${isShort ? 'text-[10px]' : 'text-xs'}`}>
          {course.name}
        </p>
        {!isShort && (
          <>
            {course.location && (
              <p className="flex items-center gap-0.5 mt-0.5 text-[10px] opacity-80 truncate">
                <MapPin className="h-2.5 w-2.5 flex-shrink-0" />
                {course.location}
              </p>
            )}
            <p className="mt-0.5 text-[10px] tabular-nums opacity-80">
              {course.startTime}–{course.endTime}
            </p>
          </>
        )}
      </div>
    </div>
  );
}

export function WeeklySchedule() {
  const { courses } = useEduTrackStore();
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Get today's day index (0=Mon, 6=Sun)
  const todayIndex = useMemo(() => {
    const day = currentTime.getDay();
    return day === 0 ? 6 : day - 1;
  }, [currentTime]);

  // Current time in minutes
  const currentMinutes = useMemo(() => {
    return currentTime.getHours() * 60 + currentTime.getMinutes();
  }, [currentTime]);

  // Whether we should show the current time indicator
  const showTimeIndicator = useMemo(() => {
    const now = new Date();
    const isToday = now.getDay() === todayIndex + 1 || (todayIndex === 6 && now.getDay() === 0);
    return isToday && currentMinutes >= START_HOUR * 60 && currentMinutes <= END_HOUR * 60;
  }, [todayIndex, currentMinutes]);

  // Update current time every minute
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  // Auto-scroll to current time on mount (if today)
  useEffect(() => {
    if (scrollContainerRef.current) {
      const container = scrollContainerRef.current;
      const scrollTo = Math.max(0, ((currentMinutes - START_HOUR * 60) / 60) * HOUR_HEIGHT - 120);
      container.scrollTop = scrollTo;
    }
  // Only on mount
  }, []);

  // Group courses by day
  const coursesByDay = useMemo(() => {
    const grouped: Record<number, Course[]> = {};
    for (let i = 0; i < 7; i++) grouped[i] = [];
    courses.forEach((c) => {
      if (grouped[c.dayOfWeek]) {
        grouped[c.dayOfWeek].push(c);
      }
    });
    // Sort each day by start time
    Object.values(grouped).forEach((dayCourses) => {
      dayCourses.sort((a, b) => a.startTime.localeCompare(b.startTime));
    });
    return grouped;
  }, [courses]);

  const handleEdit = useCallback((course: Course) => {
    setEditingCourse(course);
    setFormOpen(true);
  }, []);

  const handleFormClose = useCallback((open: boolean) => {
    setFormOpen(open);
    if (!open) setEditingCourse(null);
  }, []);

  // Generate time labels
  const timeLabels = useMemo(() => {
    const labels: string[] = [];
    for (let h = START_HOUR; h <= END_HOUR; h++) {
      labels.push(`${String(h).padStart(2, '0')}:00`);
    }
    return labels;
  }, []);

  // Current time line position
  const timeLineTop = useMemo(() => {
    return ((currentMinutes - START_HOUR * 60) / 60) * HOUR_HEIGHT;
  }, [currentMinutes]);

  const totalHeight = HOURS * HOUR_HEIGHT;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold tracking-tight">Weekly Schedule</h2>
        <span className="text-[11px] text-muted-foreground">
          {DAY_NAMES_SHORT[todayIndex]} Today
        </span>
      </div>

      {/* Schedule Grid */}
      <div className="flex-1 rounded-lg border border-border/50 bg-card overflow-hidden">
        {/* Day Headers + Time Column Header */}
        <div
          className="flex border-b border-border/50 bg-muted/30 sticky top-0 z-20"
          style={{ height: `${HEADER_HEIGHT}px` }}
        >
          {/* Time column placeholder */}
          <div
            className="flex-shrink-0 border-r border-border/30"
            style={{ width: `${TIME_COL_WIDTH}px` }}
          />
          {/* Day headers */}
          <div className="flex flex-1 min-w-0">
            {DAY_NAMES_SHORT.map((day, idx) => (
              <div
                key={idx}
                className={`flex-1 min-w-[100px] flex items-center justify-center text-xs font-medium transition-colors ${
                  idx === todayIndex
                    ? 'bg-primary/5 text-primary'
                    : 'text-muted-foreground'
                }`}
              >
                <span
                  className={`inline-flex items-center justify-center rounded-md px-2 py-1 ${
                    idx === todayIndex ? 'bg-primary/10 font-semibold' : ''
                  }`}
                >
                  {day}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Scrollable Time Grid */}
        <ScrollArea className="flex-1" style={{ height: 'calc(100vh - 280px)', maxHeight: '600px' }}>
          <div ref={scrollContainerRef} className="overflow-y-auto overflow-x-auto">
            <div className="flex">
              {/* Time Labels Column */}
              <div
                className="flex-shrink-0 border-r border-border/30 relative"
                style={{ width: `${TIME_COL_WIDTH}px`, height: `${totalHeight}px` }}
              >
                {timeLabels.map((label, idx) => (
                  <div
                    key={label}
                    className="absolute right-2 text-[10px] tabular-nums text-muted-foreground/60 -translate-y-1/2"
                    style={{ top: `${idx * HOUR_HEIGHT}px` }}
                  >
                    {label}
                  </div>
                ))}
              </div>

              {/* Day Columns */}
              <div className="flex flex-1 min-w-0">
                {DAY_NAMES_SHORT.map((_, dayIdx) => (
                  <div
                    key={dayIdx}
                    className={`relative flex-1 min-w-[100px] border-r border-border/20 ${
                      dayIdx === todayIndex ? 'bg-primary/[0.02]' : ''
                    }`}
                    style={{ height: `${totalHeight}px` }}
                  >
                    {/* Hour grid lines */}
                    {timeLabels.map((_, hourIdx) => (
                      <div
                        key={hourIdx}
                        className="absolute left-0 right-0 border-t border-border/30"
                        style={{ top: `${hourIdx * HOUR_HEIGHT}px` }}
                      />
                    ))}

                    {/* Half-hour dashed lines */}
                    {timeLabels.map((_, hourIdx) => (
                      <div
                        key={`half-${hourIdx}`}
                        className="absolute left-0 right-0 border-t border-dashed border-border/15"
                        style={{ top: `${hourIdx * HOUR_HEIGHT + HOUR_HEIGHT / 2}px` }}
                      />
                    ))}

                    {/* Today's current time indicator */}
                    {dayIdx === todayIndex && showTimeIndicator && (
                      <div
                        className="absolute left-0 right-0 z-10 flex items-center"
                        style={{ top: `${timeLineTop}px` }}
                      >
                        <div className="w-1.5 h-1.5 rounded-full bg-red-500 -ml-0.5" />
                        <div className="flex-1 h-[2px] bg-red-500/80" />
                      </div>
                    )}

                    {/* Course blocks */}
                    {coursesByDay[dayIdx]?.map((course) => (
                      <CourseBlock key={course.id} course={course} onEdit={handleEdit} />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </ScrollArea>
      </div>

      {/* Edit Dialog */}
      <CourseFormDialog
        open={formOpen}
        onOpenChange={handleFormClose}
        course={editingCourse}
      />
    </div>
  );
}
