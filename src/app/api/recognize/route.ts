import { NextResponse } from 'next/server';
import ZAI from 'z-ai-web-dev-sdk';

export async function POST(request: Request) {
  try {
    const { image, type } = await request.json();

    if (!image) {
      return NextResponse.json({ error: 'Image is required' }, { status: 400 });
    }

    const zai = await ZAI.create();

    const prompt = type === 'transcript'
      ? `You are an academic data extraction assistant. Analyze this transcript/screenshot and extract the following information as JSON:
{
  "type": "transcript",
  "grades": [
    {
      "courseName": "Course Name",
      "credits": 3,
      "score": 90,
      "gradePoint": 4.0,
      "level": "A",
      "semester": "2024-Fall"
    }
  ]
}
If the semester is not clear, use "2024-Fall" as default. Extract ALL visible courses. Return ONLY valid JSON, no markdown formatting.`
      : `You are an academic schedule data extraction assistant. Analyze this class schedule screenshot and extract the following information as JSON:
{
  "type": "schedule",
  "courses": [
    {
      "name": "Course Name",
      "instructor": "Professor Name",
      "location": "Room Number",
      "credits": 3,
      "dayOfWeek": 0,
      "startTime": "08:00",
      "endTime": "09:30",
      "weekStart": 1,
      "weekEnd": 16,
      "category": "required"
    }
  ]
}
For dayOfWeek: 0=Monday, 1=Tuesday, 2=Wednesday, 3=Thursday, 4=Friday, 5=Saturday, 6=Sunday.
For category: use "required", "elective", or "general" based on your best judgment.
Extract ALL visible courses. Return ONLY valid JSON, no markdown formatting.`;

    const response = await zai.chat.completions.createVision({
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: image } },
          ],
        },
      ],
      thinking: { type: 'disabled' },
    });

    const content = response.choices[0]?.message?.content || '';

    let parsed;
    try {
      const cleanContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      parsed = JSON.parse(cleanContent);
    } catch {
      return NextResponse.json({
        success: true,
        rawText: content,
        courses: [],
        grades: [],
        type: type || 'schedule',
      });
    }

    return NextResponse.json({
      success: true,
      ...parsed,
      rawText: content,
    });
  } catch (error) {
    console.error('Failed to recognize image:', error);
    return NextResponse.json(
      { error: 'Failed to recognize image: ' + (error instanceof Error ? error.message : 'Unknown error') },
      { status: 500 }
    );
  }
}
