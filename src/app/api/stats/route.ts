import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const courses = await db.course.findMany();
    const grades = await db.grade.findMany({ include: { course: true } });
    const assignments = await db.assignment.findMany();
    const exams = await db.exam.findMany();

    // Calculate GPA per semester
    const semesterMap: Record<string, { totalPoints: number; totalCredits: number }> = {};
    for (const grade of grades) {
      if (grade.gradePoint !== null && grade.course) {
        if (!semesterMap[grade.semester]) {
          semesterMap[grade.semester] = { totalPoints: 0, totalCredits: 0 };
        }
        semesterMap[grade.semester].totalPoints += grade.gradePoint * grade.course.credits;
        semesterMap[grade.semester].totalCredits += grade.course.credits;
      }
    }

    const gpaBySemester = Object.entries(semesterMap).map(([semester, data]) => ({
      semester,
      gpa: data.totalCredits > 0 ? parseFloat((data.totalPoints / data.totalCredits).toFixed(2)) : 0,
      totalCredits: data.totalCredits,
    }));

    // Overall GPA
    const totalPoints = Object.values(semesterMap).reduce((sum, s) => sum + s.totalPoints, 0);
    const totalCredits = Object.values(semesterMap).reduce((sum, s) => sum + s.totalCredits, 0);
    const overallGpa = totalCredits > 0 ? parseFloat((totalPoints / totalCredits).toFixed(2)) : 0;

    // Credit breakdown
    const creditBreakdown = {
      required: { completed: 0, total: 0 },
      elective: { completed: 0, total: 0 },
      general: { completed: 0, total: 0 },
    };
    for (const course of courses) {
      creditBreakdown[course.category as keyof typeof creditBreakdown].total += course.credits;
    }
    for (const grade of grades) {
      if (grade.course) {
        creditBreakdown[grade.course.category as keyof typeof creditBreakdown].completed += grade.course.credits;
      }
    }

    // Grade distribution
    const gradeDistribution = [
      { range: '90-100 (A)', count: grades.filter(g => g.score !== null && g.score >= 90).length },
      { range: '80-89 (B)', count: grades.filter(g => g.score !== null && g.score >= 80 && g.score < 90).length },
      { range: '70-79 (C)', count: grades.filter(g => g.score !== null && g.score >= 70 && g.score < 80).length },
      { range: '60-69 (D)', count: grades.filter(g => g.score !== null && g.score >= 60 && g.score < 70).length },
      { range: '<60 (F)', count: grades.filter(g => g.score !== null && g.score < 60).length },
    ];

    // Summary
    const scores = grades.filter(g => g.score !== null).map(g => g.score!);
    const summary = {
      totalCourses: courses.length,
      completedCourses: grades.length,
      averageScore: scores.length > 0 ? parseFloat((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1)) : 0,
      highestScore: scores.length > 0 ? Math.max(...scores) : 0,
      lowestScore: scores.length > 0 ? Math.min(...scores) : 0,
      pendingAssignments: assignments.filter(a => a.status !== 'completed').length,
      upcomingExams: exams.filter(e => e.status === 'upcoming').length,
    };

    return NextResponse.json({
      overallGpa,
      gpaBySemester,
      creditBreakdown,
      gradeDistribution,
      summary,
      totalCredits: {
        completed: Object.values(creditBreakdown).reduce((s, c) => s + c.completed, 0),
        total: Object.values(creditBreakdown).reduce((s, c) => s + c.total, 0),
      },
    });
  } catch (error) {
    console.error('Failed to fetch stats:', error);
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 });
  }
}
