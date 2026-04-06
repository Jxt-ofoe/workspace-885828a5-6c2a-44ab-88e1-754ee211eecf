'use client';

import { useState, useEffect, useCallback } from 'react';
import { useEduTrackStore } from '@/lib/store';
import type { Course } from '@/lib/types';
import { DAY_NAMES, DAY_NAMES_SHORT, COURSE_COLORS, CATEGORY_CONFIG } from '@/lib/types';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

interface CourseFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  course?: Course | null;
}

interface FormData {
  name: string;
  instructor: string;
  location: string;
  credits: number;
  category: 'required' | 'elective' | 'general';
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  weekStart: number;
  weekEnd: number;
  color: string;
  semester: string;
}

const DEFAULT_FORM_DATA: FormData = {
  name: '',
  instructor: '',
  location: '',
  credits: 3,
  category: 'required',
  dayOfWeek: 0,
  startTime: '08:00',
  endTime: '09:30',
  weekStart: 1,
  weekEnd: 16,
  color: COURSE_COLORS[0],
  semester: '2024-Fall',
};

export function CourseFormDialog({ open, onOpenChange, course }: CourseFormDialogProps) {
  const { addCourse, updateCourse } = useEduTrackStore();
  const [formData, setFormData] = useState<FormData>(DEFAULT_FORM_DATA);
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});
  const [submitting, setSubmitting] = useState(false);

  const isEditing = !!course;

  const resetForm = useCallback(() => {
    if (course) {
      setFormData({
        name: course.name,
        instructor: course.instructor,
        location: course.location,
        credits: course.credits,
        category: course.category,
        dayOfWeek: course.dayOfWeek,
        startTime: course.startTime,
        endTime: course.endTime,
        weekStart: course.weekStart,
        weekEnd: course.weekEnd,
        color: course.color,
        semester: course.semester,
      });
    } else {
      setFormData(DEFAULT_FORM_DATA);
    }
    setErrors({});
    setSubmitting(false);
  }, [course]);

  useEffect(() => {
    if (open) resetForm();
  }, [open, resetForm]);

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof FormData, string>> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Course name is required';
    }
    if (formData.credits < 0 || formData.credits > 10) {
      newErrors.credits = 'Credits must be between 0 and 10';
    }
    if (formData.weekStart < 1 || formData.weekStart > 25) {
      newErrors.weekStart = 'Week start must be 1-25';
    }
    if (formData.weekEnd < 1 || formData.weekEnd > 25) {
      newErrors.weekEnd = 'Week end must be 1-25';
    }
    if (formData.weekStart > formData.weekEnd) {
      newErrors.weekEnd = 'Week end must be after week start';
    }
    if (formData.startTime >= formData.endTime) {
      newErrors.endTime = 'End time must be after start time';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);

    try {
      if (isEditing && course) {
        const now = new Date().toISOString();
        const updatedData = { ...formData, updatedAt: now };
        const res = await fetch('/api/courses', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: course.id, ...updatedData }),
        });
        if (!res.ok) throw new Error('Failed to update course');
        const updatedCourse = await res.json();
        updateCourse(course.id, updatedCourse);
        toast.success('Course updated', {
          description: `"${formData.name}" has been updated successfully.`,
        });
      } else {
        const now = new Date().toISOString();
        const newCourseData = {
          ...formData,
          createdAt: now,
          updatedAt: now,
        };
        const res = await fetch('/api/courses', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newCourseData),
        });
        if (!res.ok) throw new Error('Failed to create course');
        const newCourse = await res.json();
        addCourse(newCourse);
        toast.success('Course added', {
          description: `"${formData.name}" has been added to your schedule.`,
        });
      }

      onOpenChange(false);
    } catch {
      toast.error(isEditing ? 'Update failed' : 'Creation failed', {
        description: `Could not ${isEditing ? 'update' : 'add'} the course. Please try again.`,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const updateField = <K extends keyof FormData>(key: K, value: FormData[K]) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px] p-0 gap-0 max-h-[90vh] overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-4">
          <DialogTitle className="text-base">
            {isEditing ? 'Edit Course' : 'Add New Course'}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {isEditing
              ? 'Update the details of this course.'
              : 'Fill in the details to add a new course to your schedule.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <ScrollArea className="max-h-[calc(90vh-140px)]">
            <div className="px-6 pb-6 space-y-5">
              {/* Course Name */}
              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-xs">
                  Course Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="name"
                  placeholder="e.g. Linear Algebra"
                  value={formData.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  className="h-8 text-sm"
                  autoFocus
                />
                {errors.name && (
                  <p className="text-[11px] text-destructive">{errors.name}</p>
                )}
              </div>

              {/* Instructor & Location */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="instructor" className="text-xs">
                    Instructor
                  </Label>
                  <Input
                    id="instructor"
                    placeholder="e.g. Prof. Zhang"
                    value={formData.instructor}
                    onChange={(e) => updateField('instructor', e.target.value)}
                    className="h-8 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="location" className="text-xs">
                    Location
                  </Label>
                  <Input
                    id="location"
                    placeholder="e.g. Room 301"
                    value={formData.location}
                    onChange={(e) => updateField('location', e.target.value)}
                    className="h-8 text-sm"
                  />
                </div>
              </div>

              {/* Credits & Category */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="credits" className="text-xs">
                    Credits
                  </Label>
                  <Input
                    id="credits"
                    type="number"
                    min={0}
                    max={10}
                    step={0.5}
                    value={formData.credits}
                    onChange={(e) => updateField('credits', parseFloat(e.target.value) || 0)}
                    className="h-8 text-sm tabular-nums"
                  />
                  {errors.credits && (
                    <p className="text-[11px] text-destructive">{errors.credits}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Category</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(val) =>
                      updateField('category', val as 'required' | 'elective' | 'general')
                    }
                  >
                    <SelectTrigger className="h-8 text-sm w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(CATEGORY_CONFIG) as Array<keyof typeof CATEGORY_CONFIG>).map(
                        (key) => (
                          <SelectItem key={key} value={key}>
                            {CATEGORY_CONFIG[key].label}
                          </SelectItem>
                        )
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Day of Week */}
              <div className="space-y-1.5">
                <Label className="text-xs">Day of Week</Label>
                <Select
                  value={String(formData.dayOfWeek)}
                  onValueChange={(val) => updateField('dayOfWeek', parseInt(val))}
                >
                  <SelectTrigger className="h-8 text-sm w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DAY_NAMES.map((day, idx) => (
                      <SelectItem key={idx} value={String(idx)}>
                        {day}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Time */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="startTime" className="text-xs">
                    Start Time
                  </Label>
                  <Input
                    id="startTime"
                    type="time"
                    value={formData.startTime}
                    onChange={(e) => updateField('startTime', e.target.value)}
                    className="h-8 text-sm tabular-nums"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="endTime" className="text-xs">
                    End Time
                  </Label>
                  <Input
                    id="endTime"
                    type="time"
                    value={formData.endTime}
                    onChange={(e) => updateField('endTime', e.target.value)}
                    className="h-8 text-sm tabular-nums"
                  />
                  {errors.endTime && (
                    <p className="text-[11px] text-destructive">{errors.endTime}</p>
                  )}
                </div>
              </div>

              {/* Weeks */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="weekStart" className="text-xs">
                    Week Start
                  </Label>
                  <Input
                    id="weekStart"
                    type="number"
                    min={1}
                    max={25}
                    value={formData.weekStart}
                    onChange={(e) => updateField('weekStart', parseInt(e.target.value) || 1)}
                    className="h-8 text-sm tabular-nums"
                  />
                  {errors.weekStart && (
                    <p className="text-[11px] text-destructive">{errors.weekStart}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="weekEnd" className="text-xs">
                    Week End
                  </Label>
                  <Input
                    id="weekEnd"
                    type="number"
                    min={1}
                    max={25}
                    value={formData.weekEnd}
                    onChange={(e) => updateField('weekEnd', parseInt(e.target.value) || 16)}
                    className="h-8 text-sm tabular-nums"
                  />
                  {errors.weekEnd && (
                    <p className="text-[11px] text-destructive">{errors.weekEnd}</p>
                  )}
                </div>
              </div>

              {/* Color Picker */}
              <div className="space-y-2">
                <Label className="text-xs">Color</Label>
                <div className="flex flex-wrap gap-2">
                  {COURSE_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => updateField('color', color)}
                      className={`h-7 w-7 rounded-full transition-all duration-150 ${
                        formData.color === color
                          ? 'ring-2 ring-offset-2 ring-offset-background scale-110'
                          : 'hover:scale-110 opacity-70 hover:opacity-100'
                      }`}
                      style={{
                        backgroundColor: color,
                        ringColor: formData.color === color ? color : undefined,
                        ...(formData.color === color ? { boxShadow: `0 0 0 2px var(--background), 0 0 0 4px ${color}` } : {}),
                      }}
                      title={color}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <div
                    className="h-4 w-4 rounded-full"
                    style={{ backgroundColor: formData.color }}
                  />
                  <span className="text-[11px] text-muted-foreground font-mono">
                    {DAY_NAMES_SHORT[formData.dayOfWeek]} {formData.startTime}–{formData.endTime}
                  </span>
                </div>
              </div>
            </div>
          </ScrollArea>

          <DialogFooter className="px-6 pb-5 pt-3 border-t border-border/50">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={submitting}>
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {isEditing ? 'Save Changes' : 'Add Course'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
