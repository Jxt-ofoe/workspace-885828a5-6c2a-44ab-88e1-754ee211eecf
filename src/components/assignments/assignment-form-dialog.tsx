'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

import { cn } from '@/lib/utils';
import { useEduTrackStore } from '@/lib/store';
import type { Assignment } from '@/lib/types';
import { STATUS_CONFIG, PRIORITY_CONFIG } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface AssignmentFormDialogProps {
  open: boolean;
  onClose: () => void;
  assignment?: Assignment;
}

interface FormState {
  title: string;
  courseId: string;
  description: string;
  dueDate: string;
  status: 'todo' | 'in_progress' | 'completed';
  priority: 'low' | 'medium' | 'high';
  reminderDays: number;
}

interface FormErrors {
  title?: string;
  dueDate?: string;
}

const INITIAL_FORM: FormState = {
  title: '',
  courseId: '',
  description: '',
  dueDate: '',
  status: 'todo',
  priority: 'medium',
  reminderDays: 1,
};

const STATUS_OPTIONS: { value: FormState['status']; label: string }[] = [
  { value: 'todo', label: STATUS_CONFIG.todo.label },
  { value: 'in_progress', label: STATUS_CONFIG.in_progress.label },
  { value: 'completed', label: STATUS_CONFIG.completed.label },
];

const PRIORITY_OPTIONS: { value: FormState['priority']; label: string }[] = [
  { value: 'low', label: PRIORITY_CONFIG.low.label },
  { value: 'medium', label: PRIORITY_CONFIG.medium.label },
  { value: 'high', label: PRIORITY_CONFIG.high.label },
];

const REMINDER_OPTIONS = [
  { value: 1, label: '1 day before' },
  { value: 3, label: '3 days before' },
];

export function AssignmentFormDialog({ open, onClose, assignment }: AssignmentFormDialogProps) {
  const { courses, addAssignment, updateAssignment } = useEduTrackStore();
  const isEditing = !!assignment;

  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);

  // Reset form when dialog opens or assignment changes
  useEffect(() => {
    if (open && assignment) {
      setForm({
        title: assignment.title,
        courseId: assignment.courseId,
        description: assignment.description,
        dueDate: assignment.dueDate,
        status: assignment.status === 'overdue' ? 'todo' : assignment.status,
        priority: assignment.priority,
        reminderDays: assignment.reminderDays,
      });
      setErrors({});
    } else if (open && !assignment) {
      setForm(INITIAL_FORM);
      setErrors({});
    }
  }, [open, assignment]);

  const updateField = useCallback(<K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      if (key === 'title') delete next.title;
      if (key === 'dueDate') delete next.dueDate;
      return next;
    });
  }, []);

  const validate = useCallback((): boolean => {
    const newErrors: FormErrors = {};
    if (!form.title.trim()) {
      newErrors.title = 'Title is required';
    }
    if (!form.dueDate) {
      newErrors.dueDate = 'Due date is required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [form.title, form.dueDate]);

  const handleSubmit = useCallback(async () => {
    if (!validate()) return;

    setSubmitting(true);
    const now = new Date().toISOString();

    try {
      if (isEditing) {
        // Update existing
        const updatedData = {
          ...form,
          updatedAt: now,
        };

        // Optimistic update
        updateAssignment(assignment.id, {
          ...updatedData,
          course: form.courseId ? courses.find((c) => c.id === form.courseId) : undefined,
        });

        await fetch('/api/assignments', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: assignment.id, ...updatedData }),
        });

        toast.success('Assignment updated');
      } else {
        // Create new
        const id = crypto.randomUUID();
        const newAssignment: Assignment = {
          id,
          courseId: form.courseId,
          title: form.title.trim(),
          description: form.description,
          dueDate: form.dueDate,
          status: form.status,
          priority: form.priority,
          reminderDays: form.reminderDays,
          createdAt: now,
          updatedAt: now,
          course: form.courseId ? courses.find((c) => c.id === form.courseId) : undefined,
        };

        // Optimistic update
        addAssignment(newAssignment);

        await fetch('/api/assignments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newAssignment),
        });

        toast.success('Assignment created');
      }

      onClose();
    } catch {
      toast.error(isEditing ? 'Failed to update assignment' : 'Failed to create assignment');
    } finally {
      setSubmitting(false);
    }
  }, [form, isEditing, assignment, courses, updateAssignment, addAssignment, onClose, validate]);

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && e.metaKey) {
        e.preventDefault();
        handleSubmit();
      }
    },
    [handleSubmit]
  );

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-[480px] gap-0 p-0 overflow-hidden">
        {/* Header */}
        <DialogHeader className="px-6 pt-6 pb-4">
          <DialogTitle className="text-base">
            {isEditing ? 'Edit Assignment' : 'New Assignment'}
          </DialogTitle>
          <DialogDescription className="text-sm">
            {isEditing
              ? 'Update the details of your assignment.'
              : 'Add a new assignment to keep track of your work.'}
          </DialogDescription>
        </DialogHeader>

        <Separator />

        {/* Form */}
        <div className="px-6 py-4 space-y-4 max-h-[60vh] overflow-y-auto" onKeyDown={onKeyDown}>
          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title">
              Title <span className="text-destructive">*</span>
            </Label>
            <Input
              id="title"
              placeholder="e.g., Chapter 5 Homework"
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
              className={cn(errors.title && 'border-destructive')}
              autoFocus
            />
            {errors.title && (
              <p className="text-xs text-destructive">{errors.title}</p>
            )}
          </div>

          {/* Course */}
          <div className="space-y-2">
            <Label htmlFor="course">Course</Label>
            <Select value={form.courseId} onValueChange={(v) => updateField('courseId', v)}>
              <SelectTrigger id="course" className="w-full">
                <SelectValue placeholder="Select a course" />
              </SelectTrigger>
              <SelectContent>
                {courses.length === 0 ? (
                  <div className="px-2 py-3 text-sm text-muted-foreground text-center">
                    No courses yet
                  </div>
                ) : (
                  courses.map((course) => (
                    <SelectItem key={course.id} value={course.id}>
                      {course.name}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Due Date */}
          <div className="space-y-2">
            <Label htmlFor="dueDate">
              Due Date <span className="text-destructive">*</span>
            </Label>
            <Input
              id="dueDate"
              type="date"
              value={form.dueDate}
              onChange={(e) => updateField('dueDate', e.target.value)}
              className={cn(errors.dueDate && 'border-destructive')}
            />
            {errors.dueDate && (
              <p className="text-xs text-destructive">{errors.dueDate}</p>
            )}
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              placeholder="Add notes or details..."
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              className="min-h-[80px] resize-none"
              rows={3}
            />
          </div>

          {/* Status & Priority Row */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Status</Label>
              <Select
                value={form.status}
                onValueChange={(v) => updateField('status', v as FormState['status'])}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Priority</Label>
              <Select
                value={form.priority}
                onValueChange={(v) => updateField('priority', v as FormState['priority'])}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRIORITY_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      <div className="flex items-center gap-2">
                        <div
                          className={cn(
                            'size-2 rounded-full',
                            opt.value === 'high'
                              ? 'bg-red-500'
                              : opt.value === 'medium'
                                ? 'bg-amber-500'
                                : 'bg-slate-300 dark:bg-slate-600'
                          )}
                        />
                        {opt.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Reminder */}
          <div className="space-y-2">
            <Label>Reminder</Label>
            <Select
              value={String(form.reminderDays)}
              onValueChange={(v) => updateField('reminderDays', Number(v))}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REMINDER_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={String(opt.value)}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Separator />

        {/* Footer */}
        <DialogFooter className="px-6 py-4">
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting && <Loader2 className="size-3.5 animate-spin" />}
            {isEditing ? 'Save Changes' : 'Create Assignment'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
