'use client';

import { useState, useCallback } from 'react';
import { useEduTrackStore } from '@/lib/store';
import type { Course } from '@/lib/types';
import { DAY_NAMES_SHORT, CATEGORY_CONFIG } from '@/lib/types';
import { CourseFormDialog } from './course-form-dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import {
  Plus,
  Pencil,
  Trash2,
  Clock,
  MapPin,
  User,
  GraduationCap,
  BookOpen,
} from 'lucide-react';

export function CourseList() {
  const { courses, removeCourse } = useEduTrackStore();
  const [formOpen, setFormOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Course | null>(null);
  const [deleting, setDeleting] = useState(false);

  const sortedCourses = [...courses].sort((a, b) => {
    if (a.dayOfWeek !== b.dayOfWeek) return a.dayOfWeek - b.dayOfWeek;
    return a.startTime.localeCompare(b.startTime);
  });

  const handleEdit = useCallback((course: Course) => {
    setEditingCourse(course);
    setFormOpen(true);
  }, []);

  const handleAdd = useCallback(() => {
    setEditingCourse(null);
    setFormOpen(true);
  }, []);

  const handleFormClose = useCallback((open: boolean) => {
    setFormOpen(open);
    if (!open) setEditingCourse(null);
  }, []);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);

    try {
      const res = await fetch(`/api/courses?id=${deleteTarget.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to delete course');
      removeCourse(deleteTarget.id);
      toast.success('Course deleted', {
        description: `"${deleteTarget.name}" has been removed from your schedule.`,
      });
    } catch {
      toast.error('Delete failed', {
        description: 'Could not delete the course. Please try again.',
      });
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  const totalCredits = courses.reduce((sum, c) => sum + c.credits, 0);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4.5 w-4.5 text-muted-foreground" />
            <h2 className="text-sm font-semibold tracking-tight">
              All Courses
            </h2>
            <Badge variant="secondary" className="text-[11px] h-5 px-1.5">
              {courses.length}
            </Badge>
          </div>
          {courses.length > 0 && (
            <span className="text-[11px] text-muted-foreground">
              {totalCredits} credits total
            </span>
          )}
        </div>
        <Button size="sm" onClick={handleAdd} className="h-8 gap-1.5 text-xs">
          <Plus className="h-3.5 w-3.5" />
          Add Course
        </Button>
      </div>

      {/* Course Grid */}
      {sortedCourses.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/60 py-16 px-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted/60 mb-4">
            <BookOpen className="h-5 w-5 text-muted-foreground" />
          </div>
          <p className="text-sm font-medium text-muted-foreground">
            No courses yet
          </p>
          <p className="mt-1 text-xs text-muted-foreground/70 text-center max-w-xs">
            Start by adding your courses to build your weekly schedule and track your academic progress.
          </p>
          <Button
            size="sm"
            variant="outline"
            onClick={handleAdd}
            className="mt-4 h-8 gap-1.5 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Your First Course
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {sortedCourses.map((course) => (
            <div
              key={course.id}
              className="group relative flex flex-col rounded-lg border border-border/50 bg-card p-4 transition-all hover:bg-muted/30 hover:border-border cursor-pointer"
              onClick={() => handleEdit(course)}
            >
              {/* Top: color + name + actions */}
              <div className="flex items-start gap-2.5 mb-2.5">
                <div
                  className="mt-0.5 h-2.5 w-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: course.color }}
                />
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-medium leading-snug truncate">
                    {course.name}
                  </h3>
                </div>
                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEdit(course);
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-destructive hover:text-destructive"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteTarget(course);
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              {/* Meta info */}
              <div className="space-y-1.5 pl-5">
                {course.instructor && (
                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <User className="h-3 w-3 flex-shrink-0" />
                    <span className="truncate">{course.instructor}</span>
                  </div>
                )}
                {course.location && (
                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <MapPin className="h-3 w-3 flex-shrink-0" />
                    <span className="truncate">{course.location}</span>
                  </div>
                )}
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <Clock className="h-3 w-3 flex-shrink-0" />
                  <span className="tabular-nums">
                    {DAY_NAMES_SHORT[course.dayOfWeek]} {course.startTime}–{course.endTime}
                  </span>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <Badge
                    className="text-[10px] h-4 px-1.5 border-0"
                  >
                    <GraduationCap className="h-2.5 w-2.5 mr-0.5" />
                    {course.credits} cr
                  </Badge>
                  <Badge className={CATEGORY_CONFIG[course.category].color + ' border-0 text-[10px] h-4 px-1.5'}>
                    {CATEGORY_CONFIG[course.category].label}
                  </Badge>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Course Form Dialog */}
      <CourseFormDialog
        open={formOpen}
        onOpenChange={handleFormClose}
        course={editingCourse}
      />

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent className="sm:max-w-[400px]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-sm">Delete Course</AlertDialogTitle>
            <AlertDialogDescription className="text-xs">
              Are you sure you want to delete{' '}
              <span className="font-medium text-foreground">{deleteTarget?.name}</span>?
              This action cannot be undone and will also remove related assignments, exams, and grades.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-8 text-xs" disabled={deleting}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-destructive text-white hover:bg-destructive/90 h-8 text-xs"
            >
              {deleting ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
