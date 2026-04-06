import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const semesters = await db.semester.findMany({
      orderBy: { startDate: 'desc' },
    });
    return NextResponse.json(semesters);
  } catch (error) {
    console.error('Failed to fetch semesters:', error);
    return NextResponse.json({ error: 'Failed to fetch semesters' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (body.isCurrent) {
      await db.semester.updateMany({ where: { isCurrent: true }, data: { isCurrent: false } });
    }
    const semester = await db.semester.create({ data: body });
    return NextResponse.json(semester, { status: 201 });
  } catch (error) {
    console.error('Failed to create semester:', error);
    return NextResponse.json({ error: 'Failed to create semester' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const all = searchParams.get('all');
    if (all === 'true') {
      await db.semester.deleteMany();
      return NextResponse.json({ success: true });
    }
    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 });
    await db.semester.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete semester:', error);
    return NextResponse.json({ error: 'Failed to delete semester' }, { status: 500 });
  }
}
