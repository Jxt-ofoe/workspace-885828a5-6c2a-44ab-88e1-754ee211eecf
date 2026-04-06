import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(request: Request) {
  try {
    const data = await request.json();

    if (!data.app || data.app !== 'EduTrack') {
      return NextResponse.json({ error: 'Invalid EduTrack backup file' }, { status: 400 });
    }

    // Clear existing data (in correct order due to relations)
    await db.grade.deleteMany();
    await db.assignment.deleteMany();
    await db.exam.deleteMany();
    await db.course.deleteMany();
    await db.semester.deleteMany();

    // Import data
    if (data.semesters?.length) {
      await db.semester.createMany({ data: data.semesters.map(({ id, createdAt, updatedAt, ...rest }: Record<string, unknown>) => rest) });
    }
    if (data.courses?.length) {
      await db.course.createMany({ data: data.courses.map(({ id, createdAt, updatedAt, ...rest }: Record<string, unknown>) => rest) });
    }
    if (data.assignments?.length) {
      await db.assignment.createMany({ data: data.assignments.map(({ id, createdAt, updatedAt, ...rest }: Record<string, unknown>) => rest) });
    }
    if (data.exams?.length) {
      await db.exam.createMany({ data: data.exams.map(({ id, createdAt, updatedAt, ...rest }: Record<string, unknown>) => rest) });
    }
    if (data.grades?.length) {
      await db.grade.createMany({ data: data.grades.map(({ id, createdAt, updatedAt, ...rest }: Record<string, unknown>) => rest) });
    }

    return NextResponse.json({ success: true, message: 'Data imported successfully' });
  } catch (error) {
    console.error('Failed to import data:', error);
    return NextResponse.json({ error: 'Failed to import data' }, { status: 500 });
  }
}
