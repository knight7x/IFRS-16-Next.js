import { NextResponse } from 'next/server';
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(req: Request) {
  try {
    const { subject, email, message } = await req.json();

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

