import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const exams = await db.exam.findMany({
      orderBy: { date: 'asc' },
      include: { course: true },
    });
    return NextResponse.json(exams);
  } catch (error) {
    console.error('Failed to fetch exams:', error);
    return NextResponse.json({ error: 'Failed to fetch exams' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const exam = await db.exam.create({ data: body });
    return NextResponse.json(exam, { status: 201 });
  } catch (error) {
    console.error('Failed to create exam:', error);
    return NextResponse.json({ error: 'Failed to create exam' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const { id, ...data } = await request.json();
    const exam = await db.exam.update({ where: { id }, data });
    return NextResponse.json(exam);
  } catch (error) {
    console.error('Failed to update exam:', error);
    return NextResponse.json({ error: 'Failed to update exam' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const all = searchParams.get('all');
    if (all === 'true') {
      await db.exam.deleteMany();
      return NextResponse.json({ success: true });
    }
    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 });
    await db.exam.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete exam:', error);
    return NextResponse.json({ error: 'Failed to delete exam' }, { status: 500 });
  }
}
