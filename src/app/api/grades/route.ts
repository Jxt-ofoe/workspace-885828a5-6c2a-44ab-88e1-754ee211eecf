import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const grades = await db.grade.findMany({
      orderBy: { semester: 'asc' },
      include: { course: true },
    });
    return NextResponse.json(grades);
  } catch (error) {
    console.error('Failed to fetch grades:', error);
    return NextResponse.json({ error: 'Failed to fetch grades' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const grade = await db.grade.create({ data: body });
    return NextResponse.json(grade, { status: 201 });
  } catch (error) {
    console.error('Failed to create grade:', error);
    return NextResponse.json({ error: 'Failed to create grade' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const { id, ...data } = await request.json();
    const grade = await db.grade.update({ where: { id }, data });
    return NextResponse.json(grade);
  } catch (error) {
    console.error('Failed to update grade:', error);
    return NextResponse.json({ error: 'Failed to update grade' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const all = searchParams.get('all');
    if (all === 'true') {
      await db.grade.deleteMany();
      return NextResponse.json({ success: true });
    }
    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 });
    await db.grade.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete grade:', error);
    return NextResponse.json({ error: 'Failed to delete grade' }, { status: 500 });
  }
}
