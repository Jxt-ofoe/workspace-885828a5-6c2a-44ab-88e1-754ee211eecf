'use client';

import { useEffect, useState, useMemo, useCallback } from 'react';
import {
  LineChart,
  PieChart,
  BarChart,
  Line,
  Bar,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Area,
  Tooltip,
} from 'recharts';
import {
  GraduationCap,
  TrendingUp,
  TrendingDown,
  Minus,
  BarChart3,
  PieChart as PieChartIcon,
  BookOpen,
  Target,
  ArrowUp,
  ArrowDown,
  Hash,
  Award,
  AlertTriangle,
  CreditCard,
} from 'lucide-react';

import { useEduTrackStore } from '@/lib/store';
import type { Grade, Course } from '@/lib/types';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';

// ─── Oklch Pastel Chart Colors ──────────────────────────────────────────────

const CHART_COLORS = {
  blue: 'oklch(0.72 0.14 220)',
  purple: 'oklch(0.72 0.12 300)',
  green: 'oklch(0.72 0.1 160)',
  pink: 'oklch(0.75 0.1 350)',
  amber: 'oklch(0.78 0.12 70)',
  teal: 'oklch(0.7 0.12 195)',
  rose: 'oklch(0.7 0.14 10)',
  sky: 'oklch(0.75 0.1 230)',
  lime: 'oklch(0.75 0.1 130)',
  orange: 'oklch(0.75 0.14 50)',
} as const;

// ─── Chart Configs ──────────────────────────────────────────────────────────

const gpaChartConfig: ChartConfig = {
  gpa: {
    label: 'GPA',
    color: CHART_COLORS.blue,
  },
  target: {
    label: 'Target GPA',
    color: CHART_COLORS.amber,
  },
};

const creditChartConfig: ChartConfig = {
  completed: {
    label: 'Completed',
    color: CHART_COLORS.blue,
  },
  remaining: {
    label: 'Remaining',
    color: CHART_COLORS.sky,
  },
};

const pieChartConfig: ChartConfig = {
  count: {
    label: 'Courses',
  },
  '90-100': { label: '90–100 (A)', color: CHART_COLORS.green },
  '80-89': { label: '80–89 (B)', color: CHART_COLORS.blue },
  '70-79': { label: '70–79 (C)', color: CHART_COLORS.amber },
  '60-69': { label: '60–69 (D)', color: CHART_COLORS.orange },
  '<60': { label: '<60 (F)', color: CHART_COLORS.rose },
};

const semesterGpaChartConfig: ChartConfig = {
  gpa: {
    label: 'GPA',
    color: CHART_COLORS.purple,
  },
};

// ─── API Response Type ──────────────────────────────────────────────────────

interface StatsApiResponse {
  overallGpa: number;
  gpaBySemester: { semester: string; gpa: number; totalCredits: number }[];
  creditBreakdown: {
    required: { completed: number; total: number };
    elective: { completed: number; total: number };
    general: { completed: number; total: number };
  };
  gradeDistribution: { range: string; count: number }[];
  summary: {
    totalCourses: number;
    completedCourses: number;
    averageScore: number;
    highestScore: number;
    lowestScore: number;
    pendingAssignments: number;
    upcomingExams: number;
  };
  totalCredits: { completed: number; total: number };
}

// ─── Helper: Compute GPA from store data ────────────────────────────────────

function computeGpaFromStore(grades: Grade[], courses: Course[]) {
  const semesterMap = new Map<
    string,
    { totalPoints: number; totalCredits: number }
  >();

  for (const grade of grades) {
    if (grade.gradePoint === null || grade.gradePoint === undefined) continue;
    const course = courses.find((c) => c.id === grade.courseId);
    if (!course) continue;

    const existing = semesterMap.get(grade.semester) ?? {
      totalPoints: 0,
      totalCredits: 0,
    };
    existing.totalPoints += grade.gradePoint * course.credits;
    existing.totalCredits += course.credits;
    semesterMap.set(grade.semester, existing);
  }

  let overallTotalPoints = 0;
  let overallTotalCredits = 0;

  const gpaBySemester = Array.from(semesterMap.entries())
    .map(([semester, data]) => {
      overallTotalPoints += data.totalPoints;
      overallTotalCredits += data.totalCredits;
      return {
        semester,
        gpa:
          data.totalCredits > 0
            ? parseFloat((data.totalPoints / data.totalCredits).toFixed(2))
            : 0,
        totalCredits: data.totalCredits,
      };
    })
    .sort((a, b) => a.semester.localeCompare(b.semester));

  const overallGpa =
    overallTotalCredits > 0
      ? parseFloat((overallTotalPoints / overallTotalCredits).toFixed(2))
      : 0;

  return { overallGpa, gpaBySemester };
}

// ─── Helper: Compute grade distribution from store data ─────────────────────

function computeGradeDistribution(grades: Grade[]) {
  const ranges = [
    { range: '90-100', min: 90, max: Infinity },
    { range: '80-89', min: 80, max: 89 },
    { range: '70-79', min: 70, max: 79 },
    { range: '60-69', min: 60, max: 69 },
    { range: '<60', min: 0, max: 59 },
  ];

  return ranges.map(({ range, min, max }) => ({
    range,
    count: grades.filter(
      (g) => g.score !== null && g.score !== undefined && g.score >= min && g.score <= max
    ).length,
  }));
}

// ─── Helper: Compute credit breakdown from store data ───────────────────────

function computeCreditBreakdown(grades: Grade[], courses: Course[]) {
  const breakdown = {
    required: { completed: 0, total: 0 },
    elective: { completed: 0, total: 0 },
    general: { completed: 0, total: 0 },
  };

  for (const course of courses) {
    const cat = course.category as keyof typeof breakdown;
    if (breakdown[cat]) {
      breakdown[cat].total += course.credits;
    }
  }

  const gradedCourseIds = new Set(
    grades.filter((g) => g.score !== null).map((g) => g.courseId)
  );
  for (const course of courses) {
    if (gradedCourseIds.has(course.id)) {
      const cat = course.category as keyof typeof breakdown;
      if (breakdown[cat]) {
        breakdown[cat].completed += course.credits;
      }
    }
  }

  return breakdown;
}

// ─── Helper: Compute summary metrics from store data ────────────────────────

function computeSummary(grades: Grade[], courses: Course[]) {
  const scores = grades
    .filter((g) => g.score !== null && g.score !== undefined)
    .map((g) => g.score!);

  return {
    totalCourses: courses.length,
    completedCourses: grades.filter((g) => g.score !== null).length,
    averageScore:
      scores.length > 0
        ? parseFloat((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1))
        : 0,
    highestScore: scores.length > 0 ? Math.max(...scores) : 0,
    lowestScore: scores.length > 0 ? Math.min(...scores) : 0,
  };
}

// ─── Skeleton Loaders ───────────────────────────────────────────────────────

function GpaOverviewSkeleton() {
  return (
    <Card className="border-border/50">
      <CardHeader className="pb-2">
        <Skeleton className="h-5 w-32" />
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-end gap-3">
          <Skeleton className="h-14 w-24" />
          <Skeleton className="h-4 w-40 mb-2" />
        </div>
        <Skeleton className="h-[120px] w-full rounded-lg" />
      </CardContent>
    </Card>
  );
}

function CreditStatsSkeleton() {
  return (
    <Card className="border-border/50">
      <CardHeader className="pb-2">
        <Skeleton className="h-5 w-32" />
      </CardHeader>
      <CardContent className="space-y-4">
        <Skeleton className="h-3 w-full rounded-full" />
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-2 flex-1 rounded-full" />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function ChartCardSkeleton() {
  return (
    <Card className="border-border/50">
      <CardHeader className="pb-2">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-4 w-56" />
      </CardHeader>
      <CardContent>
        <Skeleton className="aspect-[4/3] w-full rounded-lg" />
      </CardContent>
    </Card>
  );
}

// ─── Empty State ────────────────────────────────────────────────────────────

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/60 bg-muted/30 px-6 py-16">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
        <BarChart3 className="h-7 w-7 text-muted-foreground" />
      </div>
      <h3 className="mt-4 text-base font-medium text-foreground">
        No Academic Data Yet
      </h3>
      <p className="mt-1.5 max-w-sm text-center text-sm text-muted-foreground">
        Start by adding courses and recording your grades. Your academic statistics
        will appear here automatically.
      </p>
    </div>
  );
}

// ─── GPA Trend Indicator ────────────────────────────────────────────────────

function GpaTrendIndicator({
  current,
  previous,
}: {
  current: number;
  previous: number | null;
}) {
  if (previous === null || previous === 0) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
        <Minus className="h-3 w-3" />
        No previous data
      </span>
    );
  }

  const diff = current - previous;
  const isUp = diff > 0;
  const isDown = diff < 0;

  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-medium ${
        isUp
          ? 'text-emerald-600 dark:text-emerald-400'
          : isDown
            ? 'text-rose-600 dark:text-rose-400'
            : 'text-muted-foreground'
      }`}
    >
      {isUp ? (
        <ArrowUp className="h-3 w-3" />
      ) : isDown ? (
        <ArrowDown className="h-3 w-3" />
      ) : (
        <Minus className="h-3 w-3" />
      )}
      <span className="font-mono tabular-nums">
        {isUp ? '+' : ''}
        {diff.toFixed(2)}
      </span>
    </span>
  );
}

// ─── Key Metric Card ────────────────────────────────────────────────────────

interface MetricCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
  valueColor?: string;
  subLabel?: string;
}

function MetricCard({
  label,
  value,
  icon,
  iconBg,
  iconColor,
  subLabel,
}: MetricCardProps) {
  return (
    <Card className="border-border/50 transition-shadow hover:shadow-sm">
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${iconBg}`}
          >
            <span className={iconColor}>{icon}</span>
          </div>
        </div>
        <div className="mt-3">
          <p className="text-2xl font-bold font-mono tabular-nums tracking-tight text-foreground">
            {value}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground leading-tight">
            {label}
          </p>
          {subLabel && (
            <p className="mt-0.5 text-[11px] text-muted-foreground/70 leading-tight">
              {subLabel}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── GPA Overview Card ──────────────────────────────────────────────────────

interface GpaOverviewCardProps {
  overallGpa: number;
  gpaBySemester: { semester: string; gpa: number }[];
  targetGpa: string;
  onTargetGpaChange: (value: string) => void;
}

function GpaOverviewCard({
  overallGpa,
  gpaBySemester,
  targetGpa,
  onTargetGpaChange,
}: GpaOverviewCardProps) {
  const previousGpa =
    gpaBySemester.length >= 2
      ? gpaBySemester[gpaBySemester.length - 2].gpa
      : null;

  // Build sparkline data
  const sparklineData = useMemo(() => {
    return gpaBySemester.map((s) => ({
      semester: s.semester.replace(/20\d{2}/, '').replace('-', "'"),
      gpa: s.gpa,
      ...(targetGpa && !isNaN(parseFloat(targetGpa))
        ? { target: parseFloat(targetGpa) }
        : {}),
    }));
  }, [gpaBySemester, targetGpa]);

  const numericTarget = parseFloat(targetGpa);
  const hasTarget = !isNaN(numericTarget) && numericTarget > 0;
  const gapToTarget = hasTarget ? numericTarget - overallGpa : 0;

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-sky-50 dark:bg-sky-950/50">
              <TrendingUp className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            </div>
            <CardTitle className="text-sm font-medium">GPA Overview</CardTitle>
          </div>
          <GpaTrendIndicator current={overallGpa} previous={previousGpa} />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Current GPA display */}
        <div className="flex items-end gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
              Current GPA
            </p>
            <p className="text-4xl font-bold font-mono tabular-nums tracking-tight text-foreground leading-none mt-1">
              {overallGpa.toFixed(2)}
            </p>
          </div>
          <div className="mb-1">
            {hasTarget && gapToTarget > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-950/50 dark:text-amber-400">
                <Target className="h-3 w-3" />
                <span className="font-mono tabular-nums">
                  {gapToTarget.toFixed(2)} to target
                </span>
              </span>
            )}
            {hasTarget && gapToTarget <= 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">
                <Award className="h-3 w-3" />
                Target reached
              </span>
            )}
          </div>
        </div>

        {/* Target GPA input */}
        <div className="flex items-center gap-3">
          <Label
            htmlFor="target-gpa"
            className="shrink-0 text-xs text-muted-foreground"
          >
            Target
          </Label>
          <Input
            id="target-gpa"
            type="number"
            step="0.01"
            min="0"
            max="4.0"
            placeholder="e.g. 3.5"
            value={targetGpa}
            onChange={(e) => onTargetGpaChange(e.target.value)}
            className="h-7 w-28 text-xs font-mono tabular-nums"
          />
        </div>

        {/* Sparkline chart */}
        {gpaBySemester.length > 0 && (
          <ChartContainer
            config={gpaChartConfig}
            className="h-[120px] w-full"
          >
            <LineChart
              data={sparklineData}
              margin={{ top: 5, right: 5, left: -20, bottom: 0 }}
            >
              <defs>
                <linearGradient id="gpaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor="var(--color-gpa)"
                    stopOpacity={0.2}
                  />
                  <stop
                    offset="95%"
                    stopColor="var(--color-gpa)"
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="var(--color-border)"
                strokeOpacity={0.3}
              />
              <XAxis
                dataKey="semester"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: 'var(--color-muted-foreground)' }}
              />
              <YAxis
                domain={['auto', 'auto']}
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: 'var(--color-muted-foreground)' }}
                width={35}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    labelFormatter={(label) => `Semester ${label}`}
                    formatter={(value) => (
                      <span className="font-mono tabular-nums">
                        {Number(value).toFixed(2)}
                      </span>
                    )}
                  />
                }
              />
              {hasTarget && (
                <Line
                  type="monotone"
                  dataKey="target"
                  stroke="var(--color-target)"
                  strokeDasharray="4 4"
                  strokeWidth={1.5}
                  dot={false}
                  name="Target GPA"
                />
              )}
              <Area
                type="monotone"
                dataKey="gpa"
                stroke="var(--color-gpa)"
                fill="url(#gpaGradient)"
                strokeWidth={2}
                dot={{ r: 3, fill: 'var(--color-gpa)' }}
                activeDot={{ r: 4 }}
                name="GPA"
              />
            </LineChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Credit Statistics Card ─────────────────────────────────────────────────

interface CreditStatsCardProps {
  creditBreakdown: {
    required: { completed: number; total: number };
    elective: { completed: number; total: number };
    general: { completed: number; total: number };
  };
}

function CreditStatsCard({ creditBreakdown }: CreditStatsCardProps) {
  const totalCompleted =
    creditBreakdown.required.completed +
    creditBreakdown.elective.completed +
    creditBreakdown.general.completed;
  const totalTotal =
    creditBreakdown.required.total +
    creditBreakdown.elective.total +
    creditBreakdown.general.total;
  const progressPercent =
    totalTotal > 0
      ? Math.round((totalCompleted / totalTotal) * 100)
      : 0;

  const categories = [
    {
      key: 'required' as const,
      label: 'Required',
      color: CHART_COLORS.blue,
      bgLight: 'bg-sky-50 dark:bg-sky-950/50',
      textColor: 'text-sky-700 dark:text-sky-300',
    },
    {
      key: 'elective' as const,
      label: 'Elective',
      color: CHART_COLORS.purple,
      bgLight: 'bg-purple-50 dark:bg-purple-950/50',
      textColor: 'text-purple-700 dark:text-purple-300',
    },
    {
      key: 'general' as const,
      label: 'General',
      color: CHART_COLORS.teal,
      bgLight: 'bg-teal-50 dark:bg-teal-950/50',
      textColor: 'text-teal-700 dark:text-teal-300',
    },
  ];

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-violet-50 dark:bg-violet-950/50">
            <CreditCard className="h-4 w-4 text-violet-600 dark:text-violet-400" />
          </div>
          <CardTitle className="text-sm font-medium">Credit Progress</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Overall progress */}
        <div>
          <div className="flex items-baseline justify-between mb-2">
            <span className="text-xs text-muted-foreground">Total Credits</span>
            <span className="text-sm font-mono tabular-nums font-semibold text-foreground">
              {totalCompleted}
              <span className="text-muted-foreground font-normal">/{totalTotal}</span>
            </span>
          </div>
          <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full transition-all duration-500 ease-out"
              style={{
                width: `${Math.min(progressPercent, 100)}%`,
                background: `linear-gradient(90deg, ${CHART_COLORS.blue}, ${CHART_COLORS.purple})`,
              }}
            />
          </div>
          <p className="mt-1.5 text-right text-[11px] text-muted-foreground font-mono tabular-nums">
            {progressPercent}% complete
          </p>
        </div>

        {/* Category breakdown */}
        <div className="space-y-3">
          {categories.map((cat) => {
            const data = creditBreakdown[cat.key];
            const catPercent =
              data.total > 0
                ? Math.round((data.completed / data.total) * 100)
                : 0;

            return (
              <div key={cat.key}>
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-1.5">
                    <div
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="text-xs text-muted-foreground">
                      {cat.label}
                    </span>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-muted-foreground">
                    {data.completed}/{data.total}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full transition-all duration-500 ease-out"
                    style={{
                      width: `${Math.min(catPercent, 100)}%`,
                      backgroundColor: cat.color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Grade Distribution Card ────────────────────────────────────────────────

interface GradeDistributionCardProps {
  distribution: { range: string; count: number }[];
}

const PIE_COLORS = [
  CHART_COLORS.green,
  CHART_COLORS.blue,
  CHART_COLORS.amber,
  CHART_COLORS.orange,
  CHART_COLORS.rose,
];

function GradeDistributionCard({ distribution }: GradeDistributionCardProps) {
  const total = distribution.reduce((sum, d) => sum + d.count, 0);
  const hasData = total > 0;

  // Map to format expected by pie chart
  const pieData = distribution.map((d) => ({
    ...d,
    fill: PIE_COLORS[distribution.indexOf(d)] ?? CHART_COLORS.muted,
  }));

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-50 dark:bg-emerald-950/50">
            <PieChartIcon className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <CardTitle className="text-sm font-medium">Grade Distribution</CardTitle>
            <CardDescription className="text-xs mt-0.5">
              {total} course{total !== 1 ? 's' : ''} graded
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {hasData ? (
          <ChartContainer
            config={pieChartConfig}
            className="mx-auto h-[200px] w-full"
          >
            <PieChart>
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    formatter={(value, name) => {
                      const pct =
                        total > 0
                          ? ((Number(value) / total) * 100).toFixed(1)
                          : 0;
                      return (
                        <span className="font-mono tabular-nums">
                          {value} ({pct}%)
                        </span>
                      );
                    }}
                  />
                }
              />
              <Pie
                data={pieData}
                dataKey="count"
                nameKey="range"
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={2}
                strokeWidth={0}
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Pie>
              <ChartLegend
                content={<ChartLegendContent nameKey="range" />}
              />
            </PieChart>
          </ChartContainer>
        ) : (
          <div className="flex h-[200px] items-center justify-center rounded-lg bg-muted/30">
            <p className="text-xs text-muted-foreground">No grades recorded</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Semester GPA Trend Card ────────────────────────────────────────────────

interface SemesterGpaTrendCardProps {
  gpaBySemester: { semester: string; gpa: number }[];
}

function SemesterGpaTrendCard({
  gpaBySemester,
}: SemesterGpaTrendCardProps) {
  const hasData = gpaBySemester.length > 0;

  const barData = useMemo(() => {
    return gpaBySemester.map((s) => ({
      semester: s.semester.replace(/20\d{2}/, '').replace('-', "'"),
      gpa: s.gpa,
      fill:
        s.gpa >= 3.5
          ? CHART_COLORS.green
          : s.gpa >= 3.0
            ? CHART_COLORS.blue
            : s.gpa >= 2.5
              ? CHART_COLORS.amber
              : CHART_COLORS.rose,
    }));
  }, [gpaBySemester]);

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-orange-50 dark:bg-orange-950/50">
            <BarChart3 className="h-4 w-4 text-orange-600 dark:text-orange-400" />
          </div>
          <div>
            <CardTitle className="text-sm font-medium">
              Semester GPA Trend
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              {hasData
                ? `${gpaBySemester.length} semester${gpaBySemester.length !== 1 ? 's' : ''} tracked`
                : 'No semester data'}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {hasData ? (
          <ChartContainer
            config={semesterGpaChartConfig}
            className="h-[200px] w-full"
          >
            <BarChart
              data={barData}
              margin={{ top: 5, right: 10, left: -20, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="var(--color-border)"
                strokeOpacity={0.3}
              />
              <XAxis
                dataKey="semester"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: 'var(--color-muted-foreground)' }}
              />
              <YAxis
                domain={[0, 4]}
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: 'var(--color-muted-foreground)' }}
                width={30}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    labelFormatter={(label) => `Semester ${label}`}
                    formatter={(value) => (
                      <span className="font-mono tabular-nums">
                        {Number(value).toFixed(2)}
                      </span>
                    )}
                  />
                }
              />
              <Bar dataKey="gpa" radius={[4, 4, 0, 0]} name="GPA">
                {barData.map((entry, index) => (
                  <Cell key={`bar-${index}`} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ChartContainer>
        ) : (
          <div className="flex h-[200px] items-center justify-center rounded-lg bg-muted/30">
            <p className="text-xs text-muted-foreground">No GPA data available</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Main Statistics Page Component
// ═══════════════════════════════════════════════════════════════════════════

export default function StatisticsPage() {
  const { grades, courses } = useEduTrackStore();
  const [targetGpa, setTargetGpa] = useState('3.50');
  const [apiData, setApiData] = useState<StatsApiResponse | null>(null);
  const [loading, setLoading] = useState(true);

  // ── Fetch from API ──────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;

    async function fetchStats() {
      try {
        const res = await fetch('/api/stats');
        if (res.ok && !cancelled) {
          const data = await res.json();
          setApiData(data);
        }
      } catch {
        // Silently fail – we'll use local calculations as fallback
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchStats();
    return () => {
      cancelled = true;
    };
  }, []);

  // ── Compute from store (always available) ──────────────────────────────
  const localGpa = useMemo(
    () => computeGpaFromStore(grades, courses),
    [grades, courses]
  );
  const localDistribution = useMemo(
    () => computeGradeDistribution(grades),
    [grades]
  );
  const localCredits = useMemo(
    () => computeCreditBreakdown(grades, courses),
    [grades, courses]
  );
  const localSummary = useMemo(
    () => computeSummary(grades, courses),
    [grades, courses]
  );

  // ── Use API data if available, else fall back to local ──────────────────
  const overallGpa = apiData?.overallGpa ?? localGpa.overallGpa;
  const gpaBySemester =
    apiData?.gpaBySemester?.length
      ? apiData.gpaBySemester
      : localGpa.gpaBySemester;
  const gradeDistribution =
    apiData?.gradeDistribution ?? localDistribution;
  const creditBreakdown =
    apiData?.creditBreakdown ?? localCredits;
  const summary = apiData?.summary
    ? {
        totalCourses: apiData.summary.totalCourses,
        completedCourses: apiData.summary.completedCourses,
        averageScore: apiData.summary.averageScore,
        highestScore: apiData.summary.highestScore,
        lowestScore: apiData.summary.lowestScore,
      }
    : localSummary;

  const handleTargetGpaChange = useCallback((value: string) => {
    // Clamp to 0–4.0
    const num = parseFloat(value);
    if (value === '' || (num >= 0 && num <= 4.0)) {
      setTargetGpa(value);
    }
  }, []);

  // ── Determine if data is empty ─────────────────────────────────────────
  const hasGrades = grades.length > 0;
  const hasCourses = courses.length > 0;
  const isEmpty = !hasGrades && !hasCourses;

  // ── Loading state ──────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="space-y-4">
        {/* Key metrics skeleton */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-[110px] rounded-xl border border-border/30" />
          ))}
        </div>
        {/* GPA + Credit skeleton */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <GpaOverviewSkeleton />
          </div>
          <CreditStatsSkeleton />
        </div>
        {/* Chart skeletons */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <ChartCardSkeleton />
          <div className="lg:col-span-2">
            <ChartCardSkeleton />
          </div>
        </div>
      </div>
    );
  }

  // ── Empty state ────────────────────────────────────────────────────────
  if (isEmpty) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-lg font-semibold text-foreground tracking-tight">
            Academic Statistics
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Track your GPA, credit progress, and grade distribution.
          </p>
        </div>
        <EmptyState />
      </div>
    );
  }

  // ── Render ─────────────────────────────────────────────────────────────
  return (
    <div className="space-y-5">
      {/* Page header */}
      <div>
        <h2 className="text-lg font-semibold text-foreground tracking-tight">
          Academic Statistics
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Track your GPA, credit progress, and grade distribution across
          semesters.
        </p>
      </div>

      {/* Key metrics row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard
          label="Total Courses"
          value={summary.totalCourses}
          icon={<BookOpen className="h-4 w-4" />}
          iconBg="bg-sky-50 dark:bg-sky-950/50"
          iconColor="text-sky-600 dark:text-sky-400"
          subLabel={`${summary.completedCourses} completed`}
        />
        <MetricCard
          label="Average Score"
          value={summary.averageScore > 0 ? summary.averageScore : '—'}
          icon={<TrendingUp className="h-4 w-4" />}
          iconBg="bg-emerald-50 dark:bg-emerald-950/50"
          iconColor="text-emerald-600 dark:text-emerald-400"
          subLabel="Across all graded courses"
        />
        <MetricCard
          label="Highest Score"
          value={summary.highestScore > 0 ? summary.highestScore : '—'}
          icon={<Award className="h-4 w-4" />}
          iconBg="bg-amber-50 dark:bg-amber-950/50"
          iconColor="text-amber-600 dark:text-amber-400"
        />
        <MetricCard
          label="Lowest Score"
          value={summary.lowestScore > 0 ? summary.lowestScore : '—'}
          icon={<AlertTriangle className="h-4 w-4" />}
          iconBg="bg-rose-50 dark:bg-rose-950/50"
          iconColor="text-rose-600 dark:text-rose-400"
        />
      </div>

      {/* GPA Overview + Credit Statistics */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <GpaOverviewCard
            overallGpa={overallGpa}
            gpaBySemester={gpaBySemester}
            targetGpa={targetGpa}
            onTargetGpaChange={handleTargetGpaChange}
          />
        </div>
        <CreditStatsCard creditBreakdown={creditBreakdown} />
      </div>

      {/* Grade Distribution + Semester GPA Trend */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <GradeDistributionCard distribution={gradeDistribution} />
        <div className="lg:col-span-2">
          <SemesterGpaTrendCard gpaBySemester={gpaBySemester} />
        </div>
      </div>
    </div>
  );
}
