import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { getDb, initializeTables } from '@/lib/db';

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Auto-create tables if they don't exist
    await initializeTables();

    const sql = getDb();
    const schedules = await sql(
      'SELECT id, name, calc_type, inputs, result, created_at FROM saved_schedules WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );

    return NextResponse.json(schedules);
  } catch (error: any) {
    console.error('Error fetching schedules:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { name, calcType, inputs, result } = await req.json();
    if (!name || !calcType || !inputs || !result) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    await initializeTables();

    const sql = getDb();
    const newSchedule = await sql(
      'INSERT INTO saved_schedules (user_id, name, calc_type, inputs, result) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [userId, name, calcType, JSON.stringify(inputs), JSON.stringify(result)]
    );

    return NextResponse.json(newSchedule[0]);
  } catch (error: any) {
    console.error('Error saving schedule:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const url = new URL(req.url);
    const idStr = url.searchParams.get('id');
    if (!idStr) {
      return NextResponse.json({ error: 'Missing schedule ID' }, { status: 400 });
    }

    const id = parseInt(idStr, 10);
    if (isNaN(id)) {
      return NextResponse.json({ error: 'Invalid schedule ID' }, { status: 400 });
    }

    await initializeTables();

    const sql = getDb();
    
    // Ensure the schedule belongs to the current user
    const schedule = await sql('SELECT id FROM saved_schedules WHERE id = $1 AND user_id = $2', [id, userId]);
    if (schedule.length === 0) {
      return NextResponse.json({ error: 'Schedule not found or unauthorized' }, { status: 404 });
    }

    await sql('DELETE FROM saved_schedules WHERE id = $1', [id]);

    return NextResponse.json({ success: true, message: 'Schedule deleted successfully' });
  } catch (error: any) {
    console.error('Error deleting schedule:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
