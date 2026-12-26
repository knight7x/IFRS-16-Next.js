import { NextResponse } from 'next/server';
import { Resend } from 'resend';

const categories = ['Business Inquiries', 'Report a Bug', 'Request a Feature', 'Communicate Findings'];
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const { subject, email, message } = body ?? {};
  if (
    !categories.includes(subject) ||
    typeof email !== 'string' ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    typeof message !== 'string' ||
    !message.trim() ||
    message.length > 5000
  )
    return NextResponse.json({ error: 'Check the category, email and message.' }, { status: 400 });
  if (!process.env.RESEND_API_KEY)
    return NextResponse.json({ error: 'Delivery unavailable.' }, { status: 503 });
  try {
    const client = new Resend(process.env.RESEND_API_KEY);
    const { data, error } = await client.emails.send({
      from: process.env.FEEDBACK_FROM || 'LeaseAccounting.software <onboarding@resend.dev>',
      to: 'mlkabrar3@gmail.com',
      replyTo: email,
      subject: '[Platform Feedback] ' + subject,
      text: 'Sender: ' + email + '\n\n' + message.trim(),
    });
    if (!data?.id || error) throw Error('Delivery failed');
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Delivery unavailable.' }, { status: 502 });
  }
}
