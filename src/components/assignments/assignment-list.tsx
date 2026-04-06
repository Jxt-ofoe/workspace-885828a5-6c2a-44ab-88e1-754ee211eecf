'use client';

import { useState, useMemo, useCallback } from 'react';
import { format, differenceInDays, parseISO } from 'date-fns';
import {
  Plus,
  CalendarIcon,
  Clock,
  MoreHorizontal,
  Pencil,
  Trash2,
  CheckCircle2,
  Inbox,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';

import { cn } from '@/lib/utils';
import { useEduTrackStore } from '@/lib/store';
import type { Assignment } from '@/lib/types';
import { STATUS_CONFIG, PRIORITY_CONFIG } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { AssignmentFormDialog } from './assignment-form-dialog';

type FilterTab = 'all' | 'todo' | 'in_progress' | 'completed' | 'overdue';

const FILTER_TABS: { value: FilterTab; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'todo', label: 'To Do' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'overdue', label: 'Overdue' },
];

function getDaysInfo(dueDate: string, status: string) {
  if (status === 'completed') return { text: 'Completed', colorClass: 'text-emerald-500' };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = parseISO(dueDate);
  const diff = differenceInDays(due, today);

  if (diff < 0) return { text: `${Math.abs(diff)}d overdue`, colorClass: 'text-red-500' };
  if (diff === 0) return { text: 'Due today', colorClass: 'text-red-500' };
  if (diff === 1) return { text: 'Due tomorrow', colorClass: 'text-red-500' };
  if (diff <= 3) return { text: `${diff}d left`, colorClass: 'text-amber-500' };
  if (diff <= 7) return { text: `${diff}d left`, colorClass: 'text-muted-foreground' };
  return { text: format(due, 'MMM d'), colorClass: 'text-muted-foreground' };
}

export function AssignmentList() {
  const { assignments, courses, addAssignment, updateAssignment, removeAssignment } =
    useEduTrackStore();

  const [activeFilter, setActiveFilter] = useState<FilterTab>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<Assignment | undefined>(undefined);

  // Quick add state
  const [quickTitle, setQuickTitle] = useState('');
  const [quickCourseId, setQuickCourseId] = useState('');
  const [quickDueDate, setQuickDueDate] = useState('');
  const [quickAdding, setQuickAdding] = useState(false);

  const courseMap = useMemo(() => {
    const map = new Map<string, string>();
    courses.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [courses]);

  const filteredAssignments = useMemo(() => {
    let list = [...assignments];

    if (activeFilter === 'overdue') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      list = list.filter(
        (a) => a.status !== 'completed' && parseISO(a.dueDate) < today
      );
    } else if (activeFilter !== 'all') {
      list = list.filter((a) => a.status === activeFilter);
    }

    // Sort by due date (earliest first), completed items go to bottom
    list.sort((a, b) => {
      if (a.status === 'completed' && b.status !== 'completed') return 1;
      if (a.status !== 'completed' && b.status === 'completed') return -1;
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    });

    return list;
  }, [assignments, activeFilter]);

  const handleQuickAdd = useCallback(async () => {
    if (!quickTitle.trim() || !quickDueDate) return;

    setQuickAdding(true);
    try {
      const id = crypto.randomUUID();
      const now = new Date().toISOString();

      const newAssignment: Assignment = {
        id,
        courseId: quickCourseId || '',
        title: quickTitle.trim(),
        description: '',
        dueDate: quickDueDate,
        status: 'todo',
        priority: 'medium',
        reminderDays: 1,
        createdAt: now,
        updatedAt: now,
        course: quickCourseId ? courses.find((c) => c.id === quickCourseId) : undefined,
      };

      // Optimistic update
      addAssignment(newAssignment);

      // Persist to API
      await fetch('/api/assignments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newAssignment),
      });

      setQuickTitle('');
      setQuickCourseId('');
      setQuickDueDate('');
      toast.success('Assignment added');
    } catch {
      toast.error('Failed to add assignment');
    } finally {
      setQuickAdding(false);
    }
  }, [quickTitle, quickCourseId, quickDueDate, addAssignment, courses]);

  const handleToggleComplete = useCallback(
    async (assignment: Assignment) => {
      const newStatus = assignment.status === 'completed' ? 'todo' : 'completed';
      const now = new Date().toISOString();

      // Optimistic update
      updateAssignment(assignment.id, { status: newStatus, updatedAt: now });

      try {
        await fetch('/api/assignments', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: assignment.id, status: newStatus, updatedAt: now }),
        });

        if (newStatus === 'completed') {
          toast.success('Marked as completed');
        } else {
          toast.success('Marked as to do');
        }
      } catch {
        // Revert on error
        updateAssignment(assignment.id, {
          status: assignment.status,
          updatedAt: assignment.updatedAt,
        });
        toast.error('Failed to update assignment');
      }
    },
    [updateAssignment]
  );

  const handleEdit = useCallback((assignment: Assignment) => {
    setEditingAssignment(assignment);
    setFormOpen(true);
  }, []);

  const handleDelete = useCallback(
    async (assignment: Assignment) => {
      // Optimistic delete
      removeAssignment(assignment.id);

      try {
        await fetch(`/api/assignments?id=${assignment.id}`, { method: 'DELETE' });
        toast.success('Assignment deleted');
      } catch {
        // Re-add on error
        addAssignment(assignment);
        toast.error('Failed to delete assignment');
      }
    },
    [removeAssignment, addAssignment]
  );

  const handleFormClose = useCallback(() => {
    setFormOpen(false);
    setEditingAssignment(undefined);
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleQuickAdd();
      }
    },
    [handleQuickAdd]
  );

  const counts = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return {
      all: assignments.length,
      todo: assignments.filter((a) => a.status === 'todo').length,
      in_progress: assignments.filter((a) => a.status === 'in_progress').length,
      completed: assignments.filter((a) => a.status === 'completed').length,
      overdue: assignments.filter(
        (a) => a.status !== 'completed' && parseISO(a.dueDate) < today
      ).length,
    };
  }, [assignments]);

  return (
    <div className="flex flex-col gap-4">
      {/* Filter Tabs */}
      <div className="flex items-center gap-1 rounded-lg border border-border/50 bg-muted/30 p-1">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setActiveFilter(tab.value)}
            className={cn(
              'relative flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-all',
              activeFilter === tab.value
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {tab.label}
            <span
              className={cn(
                'inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-semibold',
                activeFilter === tab.value
                  ? 'bg-primary/10 text-primary'
                  : 'bg-muted text-muted-foreground'
              )}
            >
              {counts[tab.value]}
            </span>
          </button>
        ))}
      </div>

      {/* Quick Add */}
      <div className="rounded-lg border border-border/50 bg-card p-3">
        <div className="flex items-center gap-2">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
            <Plus className="size-4" />
          </div>
          <Input
            placeholder="Add assignment..."
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            onKeyDown={handleKeyDown}
            className="h-9 border-0 bg-transparent shadow-none focus-visible:ring-0"
          />
          <Select value={quickCourseId} onValueChange={setQuickCourseId}>
            <SelectTrigger className="h-8 w-auto shrink-0 border-border/50 text-xs">
              <SelectValue placeholder="Course" />
            </SelectTrigger>
            <SelectContent>
              {courses.map((course) => (
                <SelectItem key={course.id} value={course.id}>
                  {course.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            type="date"
            value={quickDueDate}
            onChange={(e) => setQuickDueDate(e.target.value)}
            className="h-8 w-[140px] shrink-0 border-border/50 text-xs"
          />
          <Button
            size="sm"
            onClick={handleQuickAdd}
            disabled={!quickTitle.trim() || !quickDueDate || quickAdding}
            className="shrink-0"
          >
            {quickAdding ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Plus className="size-3.5" />
            )}
            Add
          </Button>
        </div>
      </div>

      <Separator className="opacity-50" />

      {/* Assignment List */}
      <ScrollArea className="max-h-[calc(100vh-360px)]">
        <div className="flex flex-col gap-1 pr-2">
          {filteredAssignments.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground">
              <div className="flex size-12 items-center justify-center rounded-full bg-muted">
                <Inbox className="size-6" />
              </div>
              <div className="text-center">
                <p className="text-sm font-medium">No assignments found</p>
                <p className="mt-1 text-xs">
                  {activeFilter === 'all'
                    ? 'Add your first assignment using the input above'
                    : `No ${FILTER_TABS.find((t) => t.value === activeFilter)?.label.toLowerCase()} assignments`}
                </p>
              </div>
            </div>
          ) : (
            filteredAssignments.map((assignment) => {
              const daysInfo = getDaysInfo(assignment.dueDate, assignment.status);
              const priorityCfg = PRIORITY_CONFIG[assignment.priority];
              const isCompleted = assignment.status === 'completed';
              const courseName = assignment.course?.name || courseMap.get(assignment.courseId);

              return (
                <div
                  key={assignment.id}
                  className={cn(
                    'group flex items-center gap-3 rounded-lg border border-transparent px-3 py-2.5 transition-all hover:border-border/50 hover:bg-muted/40',
                    isCompleted && 'opacity-60'
                  )}
                >
                  {/* Checkbox - Notion style */}
                  <Checkbox
                    checked={isCompleted}
                    onCheckedChange={() => handleToggleComplete(assignment)}
                    className={cn(
                      'mt-0.5 shrink-0 rounded-md border-2 transition-all',
                      isCompleted
                        ? 'border-emerald-500 bg-emerald-500 data-[state=checked]:bg-emerald-500 data-[state=checked]:border-emerald-500'
                        : 'hover:border-primary/50'
                    )}
                  />

                  {/* Content */}
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    {/* Title + Course */}
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            'truncate text-sm font-medium',
                            isCompleted && 'text-muted-foreground line-through'
                          )}
                        >
                          {assignment.title}
                        </span>
                        {courseName && (
                          <Badge
                            variant="secondary"
                            className="shrink-0 text-[10px] font-normal px-1.5 py-0"
                          >
                            {courseName}
                          </Badge>
                        )}
                      </div>

                      {/* Due Date & Priority Row */}
                      <div className="flex items-center gap-3">
                        <div
                          className={cn(
                            'flex items-center gap-1 text-xs',
                            daysInfo.colorClass
                          )}
                        >
                          <CalendarIcon className="size-3" />
                          <span>{format(parseISO(assignment.dueDate), 'MMM d, yyyy')}</span>
                          <span className="mx-0.5 text-border">·</span>
                          <span className="font-medium">{daysInfo.text}</span>
                        </div>

                        {/* Priority Dot */}
                        <div className="flex items-center gap-1">
                          <div
                            className={cn(
                              'size-2 rounded-full',
                              assignment.priority === 'high'
                                ? 'bg-red-500'
                                : assignment.priority === 'medium'
                                  ? 'bg-amber-500'
                                  : 'bg-slate-300 dark:bg-slate-600'
                            )}
                          />
                          <span className={cn('text-[11px]', priorityCfg.color)}>
                            {priorityCfg.label}
                          </span>
                        </div>

                        {/* Status badge for in_progress */}
                        {assignment.status === 'in_progress' && (
                          <div className="flex items-center gap-1 text-amber-500">
                            <Clock className="size-3" />
                            <span className="text-[11px]">In Progress</span>
                          </div>
                        )}

                        {/* Overdue warning */}
                        {assignment.status !== 'completed' && daysInfo.colorClass === 'text-red-500' && (
                          <div className="flex items-center gap-1 text-red-500">
                            <AlertTriangle className="size-3" />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                      {isCompleted && (
                        <CheckCircle2 className="mr-1 size-4 text-emerald-500" />
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        onClick={() => handleEdit(assignment)}
                      >
                        <Pencil className="size-3.5" />
                        <span className="sr-only">Edit</span>
                      </Button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-8">
                            <MoreHorizontal className="size-3.5" />
                            <span className="sr-only">More</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40">
                          <DropdownMenuItem onClick={() => handleEdit(assignment)}>
                            <Pencil className="size-4" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => handleDelete(assignment)}
                            className="text-destructive focus:text-destructive"
                          >
                            <Trash2 className="size-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </ScrollArea>

      {/* Form Dialog */}
      <AssignmentFormDialog
        open={formOpen}
        onClose={handleFormClose}
        assignment={editingAssignment}
      />
    </div>
  );
}
