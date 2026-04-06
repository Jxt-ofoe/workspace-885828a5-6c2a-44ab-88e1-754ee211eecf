import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const [courses, assignments, exams, grades, semesters] = await Promise.all([
      db.course.findMany(),
      db.assignment.findMany(),
      db.exam.findMany(),
      db.grade.findMany(),
      db.semester.findMany(),
    ]);

    const data = {
      exportDate: new Date().toISOString(),
      version: '1.0',
      app: 'EduTrack',
      courses,
      assignments,
      exams,
      grades,
      semesters,
    };

    return new Response(JSON.stringify(data, null, 2), {
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="edutrack-backup-${new Date().toISOString().split('T')[0]}.json"`,
      },
    });
  } catch (error) {
    console.error('Failed to export data:', error);
    return NextResponse.json({ error: 'Failed to export data' }, { status: 500 });
  }
}
