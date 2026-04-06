'use client';

import { useEduTrackStore } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Plus, ClipboardList, ScanText, CalendarCheck } from 'lucide-react';

export function QuickActions() {
  const { setCurrentView } = useEduTrackStore();

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="outline"
        size="sm"
        className="gap-1.5 text-xs"
        onClick={() => setCurrentView('courses')}
      >
        <Plus className="h-3.5 w-3.5" />
        Add Course
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="gap-1.5 text-xs"
        onClick={() => setCurrentView('assignments')}
      >
        <ClipboardList className="h-3.5 w-3.5" />
        Add Assignment
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="gap-1.5 text-xs"
        onClick={() => setCurrentView('exams')}
      >
        <CalendarCheck className="h-3.5 w-3.5" />
        Add Exam
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="gap-1.5 text-xs"
        onClick={() => setCurrentView('recognize')}
      >
        <ScanText className="h-3.5 w-3.5" />
        Scan Schedule
      </Button>
    </div>
  );
}
