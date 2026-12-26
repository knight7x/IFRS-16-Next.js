import { NextResponse } from 'next/server';
import { accountId } from '@/lib/serverAccount';
import { currentUser } from '@clerk/nextjs/server';
import { getDb } from '@/db';
import { communityReplies } from '@/db/schema';
import { isRateLimited } from '@/lib/communityRateLimit';
import { validateContent } from '@/lib/communityModeration';
import { eq, asc } from 'drizzle-orm';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: postId } = await params;
    const replies = await getDb()
      .select()
      .from(communityReplies)
      .where(eq(communityReplies.postId, postId))
      .orderBy(asc(communityReplies.createdAt));

    return NextResponse.json(replies.map(({ userId, ...item }) => item));
  } catch (error) {
    console.error('Error fetching replies:', error);
    return NextResponse.json({ error: 'Failed to fetch replies' }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await accountId();
    if (!userId) {
      return NextResponse.json({ error: 'You must be signed in to reply.' }, { status: 401 });
    }

    if (isRateLimited(userId)) {
      return NextResponse.json(
        { error: 'You are replying too frequently. Please wait a few minutes.' },
        { status: 429 },
      );
    }

    const { id: postId } = await params;
    const body = await request.json();
    const { content } = body;

    const validation = validateContent('reply', content);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const author = await currentUser();
    const userName = author?.username || author?.fullName || 'Member';
    const [newReply] = await getDb()
      .insert(communityReplies)
      .values({
        postId,
        userId,
        userName,
        content,
      })
      .returning();

    return NextResponse.json(newReply, { status: 201 });
  } catch (error) {
    console.error('Error creating reply:', error);
    return NextResponse.json({ error: 'Failed to create reply' }, { status: 500 });
  }
}
