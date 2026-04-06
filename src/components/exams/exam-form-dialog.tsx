'use client';

import { useState, useEffect, useCallback } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useEduTrackStore } from '@/lib/store';
import type { Exam } from '@/lib/types';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';

interface ExamFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  exam: Exam | null; // null = creating new, Exam = editing
}

interface FormData {
  title: string;
  courseId: string;
  date: string;
  startTime: string;
  location: string;
  seat: string;
  note: string;
  status: Exam['status'];
}

const INITIAL_FORM: FormData = {
  title: '',
  courseId: '',
  date: '',
  startTime: '',
  location: '',
  seat: '',
  note: '',
  status: 'upcoming',
};

export function ExamFormDialog({ open, onOpenChange, exam }: ExamFormDialogProps) {
  const { courses, addExam, updateExam } = useEduTrackStore();
  const [form, setForm] = useState<FormData>(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  const isEditing = exam !== null;

  // Populate form when editing
  useEffect(() => {
    if (open && exam) {
      setForm({
        title: exam.title,
        courseId: exam.courseId,
        date: exam.date,
        startTime: exam.startTime,
        location: exam.location,
        seat: exam.seat,
        note: exam.note,
        status: exam.status,
      });
    } else if (open && !exam) {
      setForm(INITIAL_FORM);
    }
  }, [open, exam]);

  const updateField = useCallback(
    <K extends keyof FormData>(key: K, value: FormData[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const handleSubmit = async () => {
    // Validation
    if (!form.title.trim()) {
      toast.error('Please enter an exam title');
      return;
    }
    if (!form.courseId) {
      toast.error('Please select a course');
      return;
    }
    if (!form.date) {
      toast.error('Please select a date');
      return;
    }

    setSubmitting(true);

    try {
      const now = new Date().toISOString();

      if (isEditing && exam) {
        // ── Update ──────────────────────────────────────────────────────
        const updateData = {
          ...form,
          updatedAt: now,
        };

        const res = await fetch('/api/exams', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: exam.id, ...updateData }),
        });

        if (!res.ok) throw new Error('Failed to update exam');

        const updatedExam = await res.json();
        updateExam(exam.id, updateData);
        toast.success('Exam updated successfully');
      } else {
        // ── Create ──────────────────────────────────────────────────────
        const newExamData = {
          ...form,
          createdAt: now,
          updatedAt: now,
        };

        const res = await fetch('/api/exams', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newExamData),
        });

        if (!res.ok) throw new Error('Failed to create exam');

        const createdExam = await res.json();
        addExam(createdExam);
        toast.success('Exam created successfully');
      }

      onOpenChange(false);
    } catch (error) {
      console.error('Exam form submission error:', error);
      toast.error(isEditing ? 'Failed to update exam' : 'Failed to create exam');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">
            {isEditing ? 'Edit Exam' : 'New Exam'}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            {isEditing
              ? 'Update the details for this exam.'
              : 'Add a new exam to your schedule.'}
          </DialogDescription>
        </DialogHeader>

        <Separator />

        <div className="grid gap-4 py-1">
          {/* Title */}
          <div className="grid gap-1.5">
            <Label htmlFor="exam-title">
              Title <span className="text-destructive">*</span>
            </Label>
            <Input
              id="exam-title"
              placeholder="e.g., Midterm Exam"
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
            />
          </div>

          {/* Course */}
          <div className="grid gap-1.5">
            <Label htmlFor="exam-course">
              Course <span className="text-destructive">*</span>
            </Label>
            <Select
              value={form.courseId}
              onValueChange={(value) => updateField('courseId', value)}
            >
              <SelectTrigger className="w-full" id="exam-course">
                <SelectValue placeholder="Select a course" />
              </SelectTrigger>
              <SelectContent>
                {courses.length === 0 ? (
                  <div className="px-2 py-1.5 text-sm text-muted-foreground">
                    No courses available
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

          {/* Date & Time row */}
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="exam-date">
                Date <span className="text-destructive">*</span>
              </Label>
              <Input
                id="exam-date"
                type="date"
                value={form.date}
                onChange={(e) => updateField('date', e.target.value)}
                className="tabular-nums"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="exam-time">Start Time</Label>
              <Input
                id="exam-time"
                type="time"
                value={form.startTime}
                onChange={(e) => updateField('startTime', e.target.value)}
                className="tabular-nums"
              />
            </div>
          </div>

          {/* Location & Seat row */}
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="exam-location">Location</Label>
              <Input
                id="exam-location"
                placeholder="e.g., Room 301"
                value={form.location}
                onChange={(e) => updateField('location', e.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="exam-seat">Seat Number</Label>
              <Input
                id="exam-seat"
                placeholder="e.g., A-12"
                value={form.seat}
                onChange={(e) => updateField('seat', e.target.value)}
                className="tabular-nums"
              />
            </div>
          </div>

          {/* Status */}
          <div className="grid gap-1.5">
            <Label htmlFor="exam-status">Status</Label>
            <Select
              value={form.status}
              onValueChange={(value) =>
                updateField('status', value as Exam['status'])
              }
            >
              <SelectTrigger className="w-full" id="exam-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="upcoming">Upcoming</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Note */}
          <div className="grid gap-1.5">
            <Label htmlFor="exam-note">Note</Label>
            <Textarea
              id="exam-note"
              placeholder="Any additional notes..."
              value={form.note}
              onChange={(e) => updateField('note', e.target.value)}
              className="min-h-[80px] resize-none"
            />
          </div>
        </div>

        <Separator />

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting && <Loader2 className="size-4 animate-spin" />}
            {isEditing ? 'Save Changes' : 'Create Exam'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
