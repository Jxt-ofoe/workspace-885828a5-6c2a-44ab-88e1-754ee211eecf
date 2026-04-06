'use client';

import { useState, useMemo } from 'react';
import {
  format,
  parseISO,
  differenceInCalendarDays,
  isBefore,
  startOfDay,
} from 'date-fns';
import {
  Pencil,
  Trash2,
  CalendarClock,
  MapPin,
  Armchair,
  BookOpenCheck,
  Clock,
  GraduationCap,
  ListChecks,
} from 'lucide-react';
import { useEduTrackStore } from '@/lib/store';
import type { Exam } from '@/lib/types';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { ExamFormDialog } from './exam-form-dialog';

// ── Countdown badge ──────────────────────────────────────────────────────────
function CountdownBadge({ examDate }: { examDate: string }) {
  const days = differenceInCalendarDays(parseISO(examDate), startOfDay(new Date()));

  if (days < 0) return null;

  const colorClass =
    days < 3
      ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-400 dark:border-red-800'
      : days < 7
        ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-800'
        : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800';

  const label = days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `${days}d left`;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium tabular-nums ${colorClass}`}
    >
      <CalendarClock className="size-3" />
      {label}
    </span>
  );
}

// ── Status badge ─────────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: Exam['status'] }) {
  const config = {
    upcoming: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-400 dark:border-sky-800',
    completed: 'bg-stone-100 text-stone-500 border-stone-200 dark:bg-stone-800 dark:text-stone-400 dark:border-stone-700',
  }[status];

  const label = status === 'upcoming' ? 'Upcoming' : 'Completed';

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${config}`}
    >
      {status === 'upcoming' && <Clock className="size-3 mr-1" />}
      {status === 'completed' && <BookOpenCheck className="size-3 mr-1" />}
      {label}
    </span>
  );
}

// ── Exam card ────────────────────────────────────────────────────────────────
function ExamCard({
  exam,
  onEdit,
  onDelete,
}: {
  exam: Exam;
  onEdit: (exam: Exam) => void;
  onDelete: (id: string) => void;
}) {
  const courseName = exam.course?.name ?? 'Unknown Course';
  const courseColor = exam.course?.color ?? '#94a3b8';
  const displayDate = format(parseISO(exam.date), 'EEE, MMM d, yyyy');
  const isPast = isBefore(parseISO(exam.date), startOfDay(new Date()));

  return (
    <Card className="group relative gap-0 overflow-hidden py-0 transition-all duration-200 hover:shadow-md hover:border-foreground/15">
      {/* Top accent bar */}
      <div
        className="h-1 w-full"
        style={{ backgroundColor: courseColor }}
      />

      <CardContent className="p-4 sm:p-5 space-y-3">
        {/* Row 1: Course badge + title + actions */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            {/* Course badge */}
            <span
              className="mt-0.5 shrink-0 inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium"
              style={{
                backgroundColor: `${courseColor}12`,
                color: courseColor,
                borderColor: `${courseColor}30`,
              }}
            >
              <GraduationCap className="size-3" />
              <span className="max-w-[120px] truncate">{courseName}</span>
            </span>

            {/* Title */}
            <h3 className="text-sm font-semibold leading-snug truncate">
              {exam.title}
            </h3>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              onClick={() => onEdit(exam)}
              aria-label="Edit exam"
            >
              <Pencil className="size-3.5" />
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 text-destructive hover:text-destructive"
                  aria-label="Delete exam"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete Exam</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to delete &quot;{exam.title}&quot;? This action
                    cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => onDelete(exam.id)}
                    className="bg-destructive text-white hover:bg-destructive/90"
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>

        <Separator />

        {/* Row 2: Details */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
          {/* Date */}
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <CalendarClock className="size-3.5 text-muted-foreground/60" />
            {displayDate}
          </span>

          {/* Time */}
          {exam.startTime && (
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Clock className="size-3.5 text-muted-foreground/60" />
              {exam.startTime}
            </span>
          )}

          {/* Location */}
          {exam.location && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-3.5 text-muted-foreground/60" />
              {exam.location}
            </span>
          )}

          {/* Seat */}
          {exam.seat && (
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Armchair className="size-3.5 text-muted-foreground/60" />
              Seat {exam.seat}
            </span>
          )}
        </div>

        {/* Row 3: Badges */}
        <div className="flex items-center gap-2">
          <StatusBadge status={exam.status} />
          {!isPast && <CountdownBadge examDate={exam.date} />}
        </div>

        {/* Note preview */}
        {exam.note && (
          <p className="text-xs text-muted-foreground/70 leading-relaxed line-clamp-2">
            {exam.note}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

// ── Empty state ──────────────────────────────────────────────────────────────
function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="flex size-16 items-center justify-center rounded-2xl bg-muted mb-4">
        <ListChecks className="size-7 text-muted-foreground" />
      </div>
      <h3 className="text-sm font-medium text-foreground mb-1">No exams yet</h3>
      <p className="text-sm text-muted-foreground max-w-[260px]">
        Click the &quot;New Exam&quot; button to add your first exam schedule.
      </p>
    </div>
  );
}

// ── Main exam list component ─────────────────────────────────────────────────
export function ExamList() {
  const { exams, courses } = useEduTrackStore();
  const [editingExam, setEditingExam] = useState<Exam | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const { upcomingExams, pastExams } = useMemo(() => {
    const today = startOfDay(new Date());
    const sorted = [...exams]
      // Enrich exams with course data from the store
      .map((exam) => {
        const course = courses.find((c) => c.id === exam.courseId);
        return { ...exam, course: course ?? exam.course };
      })
      .sort((a, b) => parseISO(a.date).getTime() - parseISO(b.date).getTime());

    return {
      upcomingExams: sorted.filter(
        (e) => !isBefore(parseISO(e.date), today) || e.status === 'upcoming'
      ),
      pastExams: sorted.filter(
        (e) => isBefore(parseISO(e.date), today) && e.status === 'completed'
      ),
    };
  }, [exams, courses]);

  const handleEdit = (exam: Exam) => {
    setEditingExam(exam);
    setFormOpen(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await fetch(`/api/exams?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    } catch {
      // Optimistic: remove from store regardless
    }
    // Optimistically remove from store
    const { removeExam } = useEduTrackStore.getState();
    removeExam(id);
  };

  return (
    <div className="space-y-4">
      <Tabs defaultValue="upcoming" className="w-full">
        <TabsList>
          <TabsTrigger value="upcoming" className="gap-1.5">
            <Clock className="size-3.5" />
            Upcoming
            {upcomingExams.length > 0 && (
              <Badge variant="secondary" className="ml-1 tabular-nums h-5 min-w-5 px-1.5 text-[10px]">
                {upcomingExams.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="past" className="gap-1.5">
            <BookOpenCheck className="size-3.5" />
            Past
            {pastExams.length > 0 && (
              <Badge variant="secondary" className="ml-1 tabular-nums h-5 min-w-5 px-1.5 text-[10px]">
                {pastExams.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming">
          {upcomingExams.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {upcomingExams.map((exam) => (
                <ExamCard
                  key={exam.id}
                  exam={exam}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="past">
          {pastExams.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {pastExams.map((exam) => (
                <ExamCard
                  key={exam.id}
                  exam={exam}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Edit dialog */}
      <ExamFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditingExam(null);
        }}
        exam={editingExam}
      />
    </div>
  );
}
