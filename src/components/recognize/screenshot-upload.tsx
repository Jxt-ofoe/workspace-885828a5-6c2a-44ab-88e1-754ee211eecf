'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { toast } from 'sonner';
import { useEduTrackStore } from '@/lib/store';
import type { Course, Grade, RecognitionResult } from '@/lib/types';
import { COURSE_COLORS, DAY_NAMES } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Upload,
  ImageIcon,
  ScanText,
  Loader2,
  Check,
  Plus,
  Download,
  Trash2,
  Eye,
  FileText,
  CalendarDays,
  ClipboardPaste,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ParsedCourse {
  name: string;
  instructor: string;
  location: string;
  credits: number;
  category: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  weekStart: number;
  weekEnd: number;
}

interface ParsedGrade {
  courseName: string;
  credits: number;
  score: number | null;
  gradePoint: number | null;
  level: string;
  semester: string;
}

export function ScreenshotUpload() {
  const { addCourse, addGrade } = useEduTrackStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);

  // State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [recognitionType, setRecognitionType] = useState<'schedule' | 'transcript'>('schedule');
  const [isRecognizing, setIsRecognizing] = useState(false);
  const [recognitionProgress, setRecognitionProgress] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [results, setResults] = useState<RecognitionResult | null>(null);
  const [rawTextVisible, setRawTextVisible] = useState(false);
  const [importedIds, setImportedIds] = useState<Set<string>>(new Set());

  // Editable parsed data
  const [parsedCourses, setParsedCourses] = useState<ParsedCourse[]>([]);
  const [parsedGrades, setParsedGrades] = useState<ParsedGrade[]>([]);
  const [rawText, setRawText] = useState('');

  // Progress animation text
  const progressMessages = [
    'Uploading image...',
    'Analyzing image content...',
    'Extracting text from image...',
    'Parsing academic data...',
    'Structuring results...',
    'Almost done...',
  ];

  useEffect(() => {
    if (!isRecognizing) return;
    let step = 0;
    setRecognitionProgress(progressMessages[0]);
    const interval = setInterval(() => {
      step++;
      if (step < progressMessages.length) {
        setRecognitionProgress(progressMessages[step]);
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [isRecognizing]);

  // Paste from clipboard handler
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          e.preventDefault();
          const file = items[i].getAsFile();
          if (file) {
            handleFileSelect(file);
          }
          return;
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, []);

  const handleFileSelect = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file (PNG, JPG, WebP)');
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      toast.error('Image size must be less than 20MB');
      return;
    }

    setSelectedFile(file);
    setResults(null);
    setParsedCourses([]);
    setParsedGrades([]);
    setRawText('');
    setImportedIds(new Set());

    const reader = new FileReader();
    reader.onload = (e) => {
      setImagePreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  }, [handleFileSelect]);

  const handleClickUpload = () => {
    fileInputRef.current?.click();
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileSelect(files[0]);
    }
    // Reset input so same file can be re-selected
    e.target.value = '';
  };

  const removeFile = () => {
    setSelectedFile(null);
    setImagePreview(null);
    setResults(null);
    setParsedCourses([]);
    setParsedGrades([]);
    setRawText('');
    setImportedIds(new Set());
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const convertToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleRecognize = async () => {
    if (!selectedFile) {
      toast.error('Please select an image first');
      return;
    }

    setIsRecognizing(true);
    setRecognitionProgress(progressMessages[0]);
    setResults(null);
    setImportedIds(new Set());

    try {
      const base64 = await convertToBase64(selectedFile);

      const response = await fetch('/api/recognize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: base64, type: recognitionType }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Recognition failed');
      }

      const data = await response.json();
      setResults(data);
      setRawText(data.rawText || '');

      if (data.courses?.length > 0) {
        const courses: ParsedCourse[] = data.courses.map(
          (c: Record<string, unknown>, index: number) => ({
            name: (c.name as string) || `Course ${index + 1}`,
            instructor: (c.instructor as string) || '',
            location: (c.location as string) || '',
            credits: Number(c.credits) || 3,
            category: (c.category as string) || 'required',
            dayOfWeek: Number(c.dayOfWeek) ?? 0,
            startTime: (c.startTime as string) || '08:00',
            endTime: (c.endTime as string) || '09:30',
            weekStart: Number(c.weekStart) || 1,
            weekEnd: Number(c.weekEnd) || 16,
          })
        );
        setParsedCourses(courses);
      }

      if (data.grades?.length > 0) {
        const grades: ParsedGrade[] = data.grades.map(
          (g: Record<string, unknown>, index: number) => ({
            courseName: (g.courseName as string) || `Course ${index + 1}`,
            credits: Number(g.credits) || 3,
            score: g.score != null ? Number(g.score) : null,
            gradePoint: g.gradePoint != null ? Number(g.gradePoint) : null,
            level: (g.level as string) || '',
            semester: (g.semester as string) || '2024-Fall',
          })
        );
        setParsedGrades(grades);
      }

      const totalItems = (data.courses?.length || 0) + (data.grades?.length || 0);
      if (totalItems > 0) {
        toast.success(`Recognition complete! Found ${totalItems} item(s)`);
      } else {
        toast.warning('No data could be extracted from the image');
      }
    } catch (error) {
      console.error('Recognition error:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to recognize image');
    } finally {
      setIsRecognizing(false);
      setRecognitionProgress('');
    }
  };

  const updateParsedCourse = (index: number, field: keyof ParsedCourse, value: string | number) => {
    setParsedCourses((prev) =>
      prev.map((c, i) => (i === index ? { ...c, [field]: value } : c))
    );
  };

  const updateParsedGrade = (index: number, field: keyof ParsedGrade, value: string | number | null) => {
    setParsedGrades((prev) =>
      prev.map((g, i) => (i === index ? { ...g, [field]: value } : g))
    );
  };

  const removeParsedCourse = (index: number) => {
    setParsedCourses((prev) => prev.filter((_, i) => i !== index));
  };

  const removeParsedGrade = (index: number) => {
    setParsedGrades((prev) => prev.filter((_, i) => i !== index));
  };

  const importSingleCourse = async (index: number) => {
    const course = parsedCourses[index];
    const colorIndex = index % COURSE_COLORS.length;
    const now = new Date().toISOString();

    const newCourse: Course = {
      id: `local-${Date.now()}-${index}`,
      name: course.name,
      instructor: course.instructor,
      location: course.location,
      credits: course.credits,
      category: course.category as Course['category'],
      dayOfWeek: course.dayOfWeek,
      startTime: course.startTime,
      endTime: course.endTime,
      weekStart: course.weekStart,
      weekEnd: course.weekEnd,
      color: COURSE_COLORS[colorIndex],
      semester: '2024-Fall',
      createdAt: now,
      updatedAt: now,
    };

    try {
      // POST to API
      const { id, createdAt, updatedAt, ...courseData } = newCourse;
      const response = await fetch('/api/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(courseData),
      });

      if (!response.ok) throw new Error('Failed to save course');

      const saved = await response.json();
      addCourse({ ...newCourse, id: saved.id || newCourse.id });

      setImportedIds((prev) => new Set(prev).add(`course-${index}`));
      toast.success(`Imported "${course.name}"`);
    } catch {
      // Even if API fails, add to local store
      addCourse(newCourse);
      setImportedIds((prev) => new Set(prev).add(`course-${index}`));
      toast.success(`Imported "${course.name}" (local)`);
    }
  };

  const importSingleGrade = async (index: number) => {
    const grade = parsedGrades[index];
    const now = new Date().toISOString();

    try {
      // First create the course if it doesn't exist
      const existingCourse = useEduTrackStore.getState().courses.find(
        (c) => c.name === grade.courseName
      );

      let courseId: string;

      if (existingCourse) {
        courseId = existingCourse.id;
      } else {
        // Create a minimal course entry
        const courseData = {
          name: grade.courseName,
          instructor: '',
          location: '',
          credits: grade.credits,
          category: 'general' as const,
          dayOfWeek: 0,
          startTime: '08:00',
          endTime: '09:30',
          weekStart: 1,
          weekEnd: 16,
          color: COURSE_COLORS[index % COURSE_COLORS.length],
          semester: grade.semester,
        };

        const courseRes = await fetch('/api/courses', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(courseData),
        });
        if (!courseRes.ok) throw new Error('Failed to create course');
        const savedCourse = await courseRes.json();

        const newCourse: Course = {
          ...courseData,
          id: savedCourse.id || `local-${Date.now()}`,
          createdAt: now,
          updatedAt: now,
        };
        addCourse(newCourse);
        courseId = newCourse.id;
      }

      // Create grade
      const newGrade: Grade = {
        id: `local-grade-${Date.now()}-${index}`,
        courseId,
        score: grade.score,
        gradePoint: grade.gradePoint,
        level: grade.level,
        semester: grade.semester,
        createdAt: now,
        updatedAt: now,
      };

      const { id, createdAt, updatedAt, ...gradeData } = newGrade;
      const gradeRes = await fetch('/api/grades', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(gradeData),
      });

      if (!gradeRes.ok) throw new Error('Failed to save grade');

      const savedGrade = await gradeRes.json();
      addGrade({ ...newGrade, id: savedGrade.id || newGrade.id });

      setImportedIds((prev) => new Set(prev).add(`grade-${index}`));
      toast.success(`Imported grade for "${grade.courseName}"`);
    } catch {
      // Fallback: add to local store only
      const newGrade: Grade = {
        id: `local-grade-${Date.now()}-${index}`,
        courseId: `local-${Date.now()}`,
        score: grade.score,
        gradePoint: grade.gradePoint,
        level: grade.level,
        semester: grade.semester,
        createdAt: now,
        updatedAt: now,
      };
      addGrade(newGrade);
      setImportedIds((prev) => new Set(prev).add(`grade-${index}`));
      toast.success(`Imported grade for "${grade.courseName}" (local)`);
    }
  };

  const handleImportAll = async () => {
    const totalItems = parsedCourses.length + parsedGrades.length;
    let importedCount = 0;

    toast.info(`Importing ${totalItems} item(s)...`);

    for (let i = 0; i < parsedCourses.length; i++) {
      if (!importedIds.has(`course-${i}`)) {
        await importSingleCourse(i);
        importedCount++;
      }
    }

    for (let i = 0; i < parsedGrades.length; i++) {
      if (!importedIds.has(`grade-${i}`)) {
        await importSingleGrade(i);
        importedCount++;
      }
    }

    if (importedCount > 0) {
      toast.success(`Successfully imported ${importedCount} item(s)`);
    } else {
      toast.info('All items have already been imported');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Screenshot Recognition</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Upload a screenshot of your class schedule or transcript to automatically extract academic data.
        </p>
      </div>

      {/* Type Selector */}
      <div className="flex items-center gap-3">
        <Label className="text-sm font-medium shrink-0">Recognition Type</Label>
        <Select value={recognitionType} onValueChange={(v) => setRecognitionType(v as 'schedule' | 'transcript')}>
          <SelectTrigger className="w-[220px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="schedule">
              <span className="flex items-center gap-2">
                <CalendarDays className="h-3.5 w-3.5" />
                Class Schedule
              </span>
            </SelectItem>
            <SelectItem value="transcript">
              <span className="flex items-center gap-2">
                <FileText className="h-3.5 w-3.5" />
                Transcript / Grades
              </span>
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Separator />

      {/* Drop Zone */}
      {!imagePreview ? (
        <div
          ref={dropZoneRef}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={handleClickUpload}
          className={cn(
            'relative flex flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed p-12 cursor-pointer transition-all duration-200',
            isDragging
              ? 'border-primary bg-primary/5 scale-[1.01]'
              : 'border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/30'
          )}
        >
          <div className={cn(
            'flex h-16 w-16 items-center justify-center rounded-2xl transition-colors',
            isDragging ? 'bg-primary/10' : 'bg-muted'
          )}>
            <Upload className={cn(
              'h-7 w-7 transition-colors',
              isDragging ? 'text-primary' : 'text-muted-foreground'
            )} />
          </div>

          <div className="text-center space-y-1.5">
            <p className="text-sm font-medium">
              {isDragging ? 'Drop your image here' : 'Drop an image here or click to browse'}
            </p>
            <p className="text-xs text-muted-foreground">
              Supports PNG, JPG, WebP up to 20MB
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Badge variant="secondary" className="gap-1 text-[10px] px-2 py-0">
              <ClipboardPaste className="h-3 w-3" />
              Ctrl+V
            </Badge>
            <span>to paste from clipboard</span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleFileInputChange}
            className="hidden"
          />
        </div>
      ) : (
        <div className="space-y-4">
          {/* Image Preview */}
          <div className="relative rounded-xl border overflow-hidden">
            <div className="relative aspect-video bg-muted/30">
              <img
                src={imagePreview}
                alt="Selected screenshot"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="absolute top-2 right-2 flex items-center gap-1.5">
              <Badge variant="secondary" className="text-[10px] bg-background/80 backdrop-blur-sm">
                {selectedFile?.name}
              </Badge>
              <Button
                variant="secondary"
                size="icon"
                className="h-7 w-7 bg-background/80 backdrop-blur-sm hover:bg-destructive hover:text-destructive-foreground"
                onClick={(e) => {
                  e.stopPropagation();
                  removeFile();
                }}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          {/* Recognize Button */}
          <Button
            onClick={handleRecognize}
            disabled={isRecognizing}
            className="w-full gap-2"
            size="lg"
          >
            {isRecognizing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {recognitionProgress}
              </>
            ) : (
              <>
                <ScanText className="h-4 w-4" />
                {recognitionType === 'schedule' ? 'Recognize Schedule' : 'Recognize Transcript'}
              </>
            )}
          </Button>
        </div>
      )}

      {/* Loading State */}
      {isRecognizing && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-10 gap-4">
            <div className="relative">
              <div className="h-12 w-12 rounded-full border-4 border-muted" />
              <div className="absolute inset-0 h-12 w-12 rounded-full border-4 border-primary border-t-transparent animate-spin" />
            </div>
            <div className="text-center space-y-1">
              <p className="text-sm font-medium">{recognitionProgress}</p>
              <p className="text-xs text-muted-foreground">
                This may take a few seconds depending on image complexity
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Results Section */}
      {results && !isRecognizing && (
        <div className="space-y-6">
          <Separator />

          {/* Results Header */}
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h3 className="text-lg font-semibold tracking-tight">Recognition Results</h3>
              <p className="text-sm text-muted-foreground">
                {parsedCourses.length + parsedGrades.length} item(s) found — review and edit before importing
              </p>
            </div>
            <div className="flex items-center gap-2">
              {(parsedCourses.length > 0 || parsedGrades.length > 0) && (
                <Button onClick={handleImportAll} className="gap-2">
                  <Download className="h-4 w-4" />
                  Import All
                </Button>
              )}
              <Button
                variant="outline"
                size="icon"
                onClick={() => setRawTextVisible(!rawTextVisible)}
                title="Toggle raw text"
              >
                <Eye className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Raw Text Preview */}
          {rawTextVisible && rawText && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Raw Text Preview</CardTitle>
                <CardDescription className="text-xs">
                  Original text extracted from the image
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Textarea
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  rows={8}
                  className="font-mono text-xs resize-none"
                  readOnly
                />
              </CardContent>
            </Card>
          )}

          {/* Parsed Courses Table */}
          {parsedCourses.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-sm flex items-center gap-2">
                      <CalendarDays className="h-4 w-4" />
                      Parsed Courses
                    </CardTitle>
                    <CardDescription className="text-xs mt-1">
                      Edit any field before importing
                    </CardDescription>
                  </div>
                  <Badge variant="secondary" className="text-xs">
                    {parsedCourses.length} course(s)
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="max-h-96 overflow-y-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[140px]">Name</TableHead>
                        <TableHead className="w-[100px]">Instructor</TableHead>
                        <TableHead className="w-[80px]">Location</TableHead>
                        <TableHead className="w-[70px]">Day</TableHead>
                        <TableHead className="w-[70px]">Time</TableHead>
                        <TableHead className="w-[60px]">Credits</TableHead>
                        <TableHead className="w-[80px]">Category</TableHead>
                        <TableHead className="w-[80px] text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {parsedCourses.map((course, index) => (
                        <TableRow key={index}>
                          <TableCell>
                            <Input
                              value={course.name}
                              onChange={(e) => updateParsedCourse(index, 'name', e.target.value)}
                              className="h-8 text-xs"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              value={course.instructor}
                              onChange={(e) => updateParsedCourse(index, 'instructor', e.target.value)}
                              className="h-8 text-xs"
                              placeholder="—"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              value={course.location}
                              onChange={(e) => updateParsedCourse(index, 'location', e.target.value)}
                              className="h-8 text-xs"
                              placeholder="—"
                            />
                          </TableCell>
                          <TableCell>
                            <Select
                              value={String(course.dayOfWeek)}
                              onValueChange={(v) => updateParsedCourse(index, 'dayOfWeek', Number(v))}
                            >
                              <SelectTrigger className="h-8 text-xs w-[70px]">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {DAY_NAMES.map((day, i) => (
                                  <SelectItem key={i} value={String(i)} className="text-xs">
                                    {day}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Input
                                value={course.startTime}
                                onChange={(e) => updateParsedCourse(index, 'startTime', e.target.value)}
                                className="h-8 text-xs w-[55px]"
                                placeholder="08:00"
                              />
                              <span className="text-xs text-muted-foreground">-</span>
                              <Input
                                value={course.endTime}
                                onChange={(e) => updateParsedCourse(index, 'endTime', e.target.value)}
                                className="h-8 text-xs w-[55px]"
                                placeholder="09:30"
                              />
                            </div>
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              value={course.credits}
                              onChange={(e) => updateParsedCourse(index, 'credits', Number(e.target.value))}
                              className="h-8 text-xs w-[50px]"
                              min={0}
                              max={10}
                              step={0.5}
                            />
                          </TableCell>
                          <TableCell>
                            <Select
                              value={course.category}
                              onValueChange={(v) => updateParsedCourse(index, 'category', v)}
                            >
                              <SelectTrigger className="h-8 text-xs w-[80px]">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="required" className="text-xs">Required</SelectItem>
                                <SelectItem value="elective" className="text-xs">Elective</SelectItem>
                                <SelectItem value="general" className="text-xs">General</SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              {importedIds.has(`course-${index}`) ? (
                                <Badge variant="secondary" className="gap-1 text-[10px] bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                                  <Check className="h-3 w-3" />
                                  Added
                                </Badge>
                              ) : (
                                <>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 text-muted-foreground hover:text-destructive"
                                    onClick={() => removeParsedCourse(index)}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-7 gap-1 text-xs"
                                    onClick={() => importSingleCourse(index)}
                                  >
                                    <Plus className="h-3 w-3" />
                                    Add
                                  </Button>
                                </>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Parsed Grades Table */}
          {parsedGrades.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-sm flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      Parsed Grades
                    </CardTitle>
                    <CardDescription className="text-xs mt-1">
                      Review grades before importing
                    </CardDescription>
                  </div>
                  <Badge variant="secondary" className="text-xs">
                    {parsedGrades.length} grade(s)
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="max-h-96 overflow-y-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[160px]">Course</TableHead>
                        <TableHead className="w-[70px]">Credits</TableHead>
                        <TableHead className="w-[70px]">Score</TableHead>
                        <TableHead className="w-[80px]">Grade Pt</TableHead>
                        <TableHead className="w-[60px]">Level</TableHead>
                        <TableHead className="w-[100px]">Semester</TableHead>
                        <TableHead className="w-[80px] text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {parsedGrades.map((grade, index) => (
                        <TableRow key={index}>
                          <TableCell>
                            <Input
                              value={grade.courseName}
                              onChange={(e) => updateParsedGrade(index, 'courseName', e.target.value)}
                              className="h-8 text-xs"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              value={grade.credits}
                              onChange={(e) => updateParsedGrade(index, 'credits', Number(e.target.value))}
                              className="h-8 text-xs w-[50px]"
                              min={0}
                              max={10}
                              step={0.5}
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              value={grade.score ?? ''}
                              onChange={(e) => updateParsedGrade(
                                index,
                                'score',
                                e.target.value === '' ? null : Number(e.target.value)
                              )}
                              className="h-8 text-xs w-[60px]"
                              placeholder="—"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              value={grade.gradePoint ?? ''}
                              onChange={(e) => updateParsedGrade(
                                index,
                                'gradePoint',
                                e.target.value === '' ? null : Number(e.target.value)
                              )}
                              className="h-8 text-xs w-[60px]"
                              placeholder="—"
                              step={0.1}
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              value={grade.level}
                              onChange={(e) => updateParsedGrade(index, 'level', e.target.value)}
                              className="h-8 text-xs w-[50px]"
                              placeholder="—"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              value={grade.semester}
                              onChange={(e) => updateParsedGrade(index, 'semester', e.target.value)}
                              className="h-8 text-xs w-[100px]"
                            />
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              {importedIds.has(`grade-${index}`) ? (
                                <Badge variant="secondary" className="gap-1 text-[10px] bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                                  <Check className="h-3 w-3" />
                                  Added
                                </Badge>
                              ) : (
                                <>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 text-muted-foreground hover:text-destructive"
                                    onClick={() => removeParsedGrade(index)}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-7 gap-1 text-xs"
                                    onClick={() => importSingleGrade(index)}
                                  >
                                    <Plus className="h-3 w-3" />
                                    Add
                                  </Button>
                                </>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}

          {/* No Results */}
          {parsedCourses.length === 0 && parsedGrades.length === 0 && rawText && (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-10 gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                  <ImageIcon className="h-5 w-5 text-muted-foreground" />
                </div>
                <div className="text-center space-y-1">
                  <p className="text-sm font-medium">No structured data found</p>
                  <p className="text-xs text-muted-foreground max-w-sm">
                    The image was processed but no courses or grades could be extracted. 
                    Try a clearer screenshot or check the raw text above.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Tips */}
      {!results && !isRecognizing && (
        <Card className="bg-muted/30 border-dashed">
          <CardContent className="py-4">
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted">
                <ImageIcon className="h-4 w-4 text-muted-foreground" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium">Tips for better recognition</p>
                <ul className="text-[11px] text-muted-foreground space-y-0.5 list-disc list-inside">
                  <li>Use clear, high-resolution screenshots</li>
                  <li>Ensure the full table/schedule is visible</li>
                  <li>Avoid heavy shadows or glare on the image</li>
                  <li>Chinese and English text are both supported</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
