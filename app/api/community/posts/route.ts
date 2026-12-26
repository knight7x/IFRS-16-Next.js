import { NextResponse } from 'next/server';
import { accountId } from '@/lib/serverAccount';
import { currentUser } from '@clerk/nextjs/server';
import { getDb } from '@/db';
import { communityPosts } from '@/db/schema';
import { isRateLimited } from '@/lib/communityRateLimit';
import { validateContent } from '@/lib/communityModeration';
import { desc } from 'drizzle-orm';

export async function GET() {
  try {
    const posts = await getDb()
      .select()
      .from(communityPosts)
      .orderBy(desc(communityPosts.createdAt))
      .limit(50);
    return NextResponse.json(posts.map(({ userId, ...item }) => item));
  } catch (error) {
    console.error('Error fetching posts:', error);
    return NextResponse.json({ error: 'Failed to fetch posts' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const userId = await accountId();
    if (!userId) {
      return NextResponse.json({ error: 'You must be signed in to create a post.' }, { status: 401 });
    }

    if (isRateLimited(userId)) {
      return NextResponse.json(
        { error: 'You are posting too frequently. Please wait a few minutes.' },
        { status: 429 },
      );
    }

    const body = await request.json();
    const { title, content } = body;

    const validation = validateContent(title, content);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const author = await currentUser();
    const userName = author?.username || author?.fullName || 'Member';
    const [newPost] = await getDb()
      .insert(communityPosts)
      .values({
        userId,
        userName,
        title,
        content,
      })
      .returning();

    return NextResponse.json(newPost, { status: 201 });
  } catch (error) {
    console.error('Error creating post:', error);
    return NextResponse.json({ error: 'Failed to create post' }, { status: 500 });
  }
}
