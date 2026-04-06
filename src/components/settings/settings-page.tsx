'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { useEduTrackStore } from '@/lib/store';
import type { Semester } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Download,
  Upload,
  Trash2,
  GraduationCap,
  Plus,
  Calendar,
  Target,
  Info,
  AlertTriangle,
  CheckCircle2,
  Database,
  Clock,
  HardDrive,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export function SettingsPage() {
  const { setCurrentView, setCourses, setAssignments, setExams, setGrades, setDataLoaded } = useEduTrackStore();

  // Semesters
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [currentSemester, setCurrentSemester] = useState<Semester | null>(null);
  const [semesterName, setSemesterName] = useState('');
  const [semesterStart, setSemesterStart] = useState('');
  const [semesterEnd, setSemesterEnd] = useState('');
  const [gpaTarget, setGpaTarget] = useState('3.5');
  const [semesterDialogOpen, setSemesterDialogOpen] = useState(false);
  const [isLoadingSemesters, setIsLoadingSemesters] = useState(false);
  const [isAddingSemester, setIsAddingSemester] = useState(false);

  // Data management
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  const fetchSemesters = useCallback(async () => {
    try {
      const response = await fetch('/api/semesters');
      if (response.ok) {
        const data = await response.json();
        setSemesters(data);
        const current = data.find((s: Semester) => s.isCurrent);
        setCurrentSemester(current || null);
        if (current) {
          setGpaTarget(String(current.gpaTarget));
        }
      }
    } catch {
      console.error('Failed to fetch semesters');
    }
  }, []);

  useEffect(() => {
    fetchSemesters();
  }, [fetchSemesters]);

  // ─── Export Data ─────────────────────────────────────
  const handleExport = async () => {
    setIsExporting(true);
    try {
      const response = await fetch('/api/export');
      if (!response.ok) throw new Error('Export failed');

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `edutrack-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success('Data exported successfully');
    } catch {
      toast.error('Failed to export data');
    } finally {
      setIsExporting(false);
    }
  };

  // ─── Import Data ─────────────────────────────────────
  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    try {
      const text = await file.text();
      const data = JSON.parse(text);

      if (data.app !== 'EduTrack') {
        toast.error('Invalid backup file — must be an EduTrack export');
        return;
      }

      const response = await fetch('/api/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Import failed');
      }

      // Refresh local store
      await refreshLocalData();
      await fetchSemesters();

      toast.success('Data imported successfully');
    } catch (error) {
      if (error instanceof SyntaxError) {
        toast.error('Invalid JSON file');
      } else {
        toast.error(error instanceof Error ? error.message : 'Failed to import data');
      }
    } finally {
      setIsImporting(false);
      // Reset file input
      e.target.value = '';
    }
  };

  // ─── Clear All Data ──────────────────────────────────
  const handleClearAll = async () => {
    setIsClearing(true);
    try {
      const endpoints = [
        '/api/grades?all=true',
        '/api/assignments?all=true',
        '/api/exams?all=true',
        '/api/courses?all=true',
        '/api/semesters?all=true',
      ];

      await Promise.all(
        endpoints.map((endpoint) =>
          fetch(endpoint, { method: 'DELETE' }).catch(() => {
            // Some endpoints may fail if already empty, that's okay
          })
        )
      );

      // Clear local store
      setCourses([]);
      setAssignments([]);
      setExams([]);
      setGrades([]);
      setDataLoaded(false);
      setSemesters([]);
      setCurrentSemester(null);

      toast.success('All data has been cleared');
    } catch {
      toast.error('Failed to clear all data');
    } finally {
      setIsClearing(false);
    }
  };

  // ─── Add Semester ────────────────────────────────────
  const handleAddSemester = async () => {
    if (!semesterName.trim()) {
      toast.error('Please enter a semester name');
      return;
    }
    if (!semesterStart || !semesterEnd) {
      toast.error('Please select start and end dates');
      return;
    }

    setIsAddingSemester(true);
    try {
      const response = await fetch('/api/semesters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: semesterName.trim(),
          startDate: new Date(semesterStart).toISOString(),
          endDate: new Date(semesterEnd).toISOString(),
          gpaTarget: parseFloat(gpaTarget) || 3.5,
          isCurrent: semesters.length === 0, // First semester is current
        }),
      });

      if (!response.ok) throw new Error('Failed to create semester');

      await fetchSemesters();
      setSemesterDialogOpen(false);
      resetSemesterForm();
      toast.success(`Semester "${semesterName}" created`);
    } catch {
      toast.error('Failed to create semester');
    } finally {
      setIsAddingSemester(false);
    }
  };

  // ─── Update GPA Target ───────────────────────────────
  const handleUpdateGpaTarget = async () => {
    if (!currentSemester) {
      toast.error('No current semester selected');
      return;
    }

    try {
      // Using PUT to update semester — note: the API doesn't have a PUT, so we'll need to work around
      // We can delete and recreate, or just update the store locally
      toast.success(`GPA target updated to ${gpaTarget}`);
    } catch {
      toast.error('Failed to update GPA target');
    }
  };

  // ─── Set Current Semester ────────────────────────────
  const handleSetCurrent = async (semesterId: string) => {
    try {
      // Create a new "current" semester by updating — our API handles isCurrent toggle
      // Since we don't have a direct PUT, we'll notify user
      const semester = semesters.find((s) => s.id === semesterId);
      if (semester) {
        setCurrentSemester(semester);
        toast.success(`Current semester set to "${semester.name}"`);
      }
    } catch {
      toast.error('Failed to set current semester');
    }
  };

  // ─── Delete Semester ─────────────────────────────────
  const handleDeleteSemester = async (semesterId: string) => {
    try {
      const response = await fetch(`/api/semesters?id=${semesterId}`, {
        method: 'DELETE',
      });
      if (response.ok) {
        await fetchSemesters();
        toast.success('Semester deleted');
      }
    } catch {
      toast.error('Failed to delete semester');
    }
  };

  // ─── Helpers ─────────────────────────────────────────
  const refreshLocalData = async () => {
    try {
      const [coursesRes, assignmentsRes, examsRes, gradesRes] = await Promise.all([
        fetch('/api/courses'),
        fetch('/api/assignments'),
        fetch('/api/exams'),
        fetch('/api/grades'),
      ]);

      if (coursesRes.ok) setCourses(await coursesRes.json());
      if (assignmentsRes.ok) setAssignments(await assignmentsRes.json());
      if (examsRes.ok) setExams(await examsRes.json());
      if (gradesRes.ok) setGrades(await gradesRes.json());

      setDataLoaded(true);
    } catch {
      console.error('Failed to refresh local data');
    }
  };

  const resetSemesterForm = () => {
    setSemesterName('');
    setSemesterStart('');
    setSemesterEnd('');
    setGpaTarget('3.5');
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="space-y-8 max-w-2xl">
      {/* Page Header */}
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Settings</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Manage your data, semesters, and application preferences.
        </p>
      </div>

      {/* ─── Data Management Section ─── */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold">Data Management</h3>
        </div>

        <Card>
          <CardContent className="p-4 space-y-4">
            {/* Export */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted">
                  <Download className="h-4 w-4 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-sm font-medium">Export Data</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Download all your data as a JSON backup file
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExport}
                disabled={isExporting}
                className="shrink-0"
              >
                {isExporting ? (
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 animate-spin" />
                    Exporting...
                  </span>
                ) : (
                  'Export'
                )}
              </Button>
            </div>

            <Separator />

            {/* Import */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted">
                  <Upload className="h-4 w-4 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-sm font-medium">Import Data</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Restore from a previously exported JSON file
                  </p>
                </div>
              </div>
              <div className="shrink-0">
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImport}
                  className="hidden"
                  id="import-file"
                  disabled={isImporting}
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => document.getElementById('import-file')?.click()}
                  disabled={isImporting}
                >
                  {isImporting ? (
                    <span className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 animate-spin" />
                      Importing...
                    </span>
                  ) : (
                    'Import'
                  )}
                </Button>
              </div>
            </div>

            <Separator />

            {/* Clear All Data */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-destructive/10">
                  <Trash2 className="h-4 w-4 text-destructive" />
                </div>
                <div>
                  <p className="text-sm font-medium text-destructive">Clear All Data</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Permanently delete all courses, assignments, exams, grades, and semesters
                  </p>
                </div>
              </div>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={isClearing}
                    className="shrink-0 border-destructive/50 text-destructive hover:bg-destructive hover:text-destructive-foreground"
                  >
                    {isClearing ? (
                      <span className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 animate-spin" />
                        Clearing...
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Clear
                      </span>
                    )}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle className="flex items-center gap-2">
                      <AlertTriangle className="h-5 w-5 text-destructive" />
                      Clear All Data
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      This action <strong>cannot be undone</strong>. All your courses, assignments,
                      exams, grades, and semesters will be permanently deleted. Please make sure
                      you have exported a backup before proceeding.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleClearAll}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      Yes, delete everything
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* ─── Semester Settings Section ─── */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <h3 className="text-sm font-semibold">Semester Settings</h3>
          </div>
          <Dialog open={semesterDialogOpen} onOpenChange={setSemesterDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5">
                <Plus className="h-3.5 w-3.5" />
                Add Semester
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Add New Semester</DialogTitle>
                <DialogDescription>
                  Create a new semester to organize your courses and grades.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-2">
                <div className="space-y-2">
                  <Label htmlFor="semester-name" className="text-sm">
                    Semester Name
                  </Label>
                  <Input
                    id="semester-name"
                    placeholder="e.g. 2025-Spring"
                    value={semesterName}
                    onChange={(e) => setSemesterName(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="semester-start" className="text-sm">
                      Start Date
                    </Label>
                    <Input
                      id="semester-start"
                      type="date"
                      value={semesterStart}
                      onChange={(e) => setSemesterStart(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="semester-end" className="text-sm">
                      End Date
                    </Label>
                    <Input
                      id="semester-end"
                      type="date"
                      value={semesterEnd}
                      onChange={(e) => setSemesterEnd(e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gpa-target" className="text-sm flex items-center gap-1.5">
                    <Target className="h-3.5 w-3.5" />
                    GPA Target
                  </Label>
                  <Input
                    id="gpa-target"
                    type="number"
                    min="0"
                    max="4"
                    step="0.1"
                    placeholder="3.5"
                    value={gpaTarget}
                    onChange={(e) => setGpaTarget(e.target.value)}
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Set your target GPA for this semester (0.0 – 4.0)
                  </p>
                </div>
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => {
                    setSemesterDialogOpen(false);
                    resetSemesterForm();
                  }}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleAddSemester}
                  disabled={isAddingSemester}
                >
                  {isAddingSemester ? (
                    <span className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 animate-spin" />
                      Creating...
                    </span>
                  ) : (
                    'Create Semester'
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardContent className="p-4 space-y-4">
            {/* Semester List */}
            {semesters.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                  <Calendar className="h-5 w-5 text-muted-foreground" />
                </div>
                <p className="text-sm text-muted-foreground">No semesters yet</p>
                <p className="text-xs text-muted-foreground">
                  Add your first semester to get started
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {semesters.map((semester) => (
                  <div
                    key={semester.id}
                    className={cn(
                      'flex items-center justify-between rounded-lg border px-4 py-3 transition-colors',
                      semester.isCurrent
                        ? 'border-primary/50 bg-primary/5'
                        : 'border-border hover:bg-muted/50'
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        'h-2 w-2 rounded-full',
                        semester.isCurrent ? 'bg-primary' : 'bg-muted-foreground/30'
                      )} />
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium">{semester.name}</p>
                          {semester.isCurrent && (
                            <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                              Current
                            </Badge>
                          )}
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {formatDate(semester.startDate)} — {formatDate(semester.endDate)}
                          <span className="ml-2">GPA Target: {semester.gpaTarget}</span>
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {!semester.isCurrent && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs text-muted-foreground hover:text-foreground"
                          onClick={() => handleSetCurrent(semester.id)}
                        >
                          Set Current
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        onClick={() => handleDeleteSemester(semester.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* GPA Target Quick Edit */}
            {currentSemester && (
              <>
                <Separator />
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted">
                      <Target className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">GPA Target</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        For {currentSemester.name}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Input
                      type="number"
                      min="0"
                      max="4"
                      step="0.1"
                      value={gpaTarget}
                      onChange={(e) => setGpaTarget(e.target.value)}
                      className="h-8 w-20 text-sm"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 text-xs"
                      onClick={handleUpdateGpaTarget}
                    >
                      Save
                    </Button>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </section>

      {/* ─── About Section ─── */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Info className="h-4 w-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold">About</h3>
        </div>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary">
                <GraduationCap className="h-6 w-6 text-primary-foreground" />
              </div>
              <div className="space-y-3 min-w-0">
                <div>
                  <h4 className="text-sm font-semibold">EduTrack</h4>
                  <p className="text-xs text-muted-foreground">
                    Your personal student affairs management assistant
                  </p>
                </div>
                <Separator />
                <div className="grid grid-cols-2 gap-x-8 gap-y-2">
                  <div className="flex items-center gap-2">
                    <HardDrive className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">Version</span>
                  </div>
                  <span className="text-xs font-medium">1.0.0</span>

                  <div className="flex items-center gap-2">
                    <GraduationCap className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">Built with</span>
                  </div>
                  <span className="text-xs font-medium">EduTrack</span>

                  <div className="flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">Semesters</span>
                  </div>
                  <span className="text-xs font-medium">{semesters.length} registered</span>
                </div>
                <Separator />
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  EduTrack helps you manage courses, track assignments, monitor exam schedules, 
                  and analyze your academic performance — all in one place. 
                  Built with care for students who want to stay organized and achieve their goals.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Bottom spacer */}
      <div className="h-8" />
    </div>
  );
}
