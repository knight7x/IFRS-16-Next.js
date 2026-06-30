import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import { getDb, initializeTables } from '@/lib/db';

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(req: Request) {
  try {
    const { subject, email, message } = await req.json();

    // Store feedback in Postgres if configured
    try {
      if (process.env.DATABASE_URL) {
        await initializeTables();
        const sql = getDb();
        await sql(
          'INSERT INTO feedback_messages (subject, email, message) VALUES ($1, $2, $3)',
          [subject, email, message]
        );
        console.log('Feedback stored in Postgres successfully.');
      }
    } catch (dbErr) {
      console.error('Error storing feedback in database:', dbErr);
    }

    const data = await resend.emails.send({
      from: 'LeaseAccounting.software <onboarding@resend.dev>',
      to: 'mlkabrar3@gmail.com',
      replyTo: email,
      subject: `[Platform Feedback] ${subject}`,
      text: `Sender: ${email}\n\nMessage:\n${message}`,
    });

    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ error }, { status: 500 });
  }
}

