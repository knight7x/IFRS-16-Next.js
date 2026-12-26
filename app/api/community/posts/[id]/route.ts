import { NextResponse } from 'next/server';
import { accountId } from '@/lib/serverAccount';
import { getDb } from '@/db';
import { communityPosts } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const [post] = await getDb().select().from(communityPosts).where(eq(communityPosts.id, id));

    if (!post) {
      return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
    }

    const { userId, ...publicPost } = post;
    const viewer = await accountId();
    return NextResponse.json(
      { ...publicPost, canDelete: !!viewer && userId === viewer },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (error) {
    console.error('Error fetching post:', error);
    return NextResponse.json({ error: 'Failed to fetch post' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await accountId();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const [post] = await getDb().select().from(communityPosts).where(eq(communityPosts.id, id));

    if (!post) {
      return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
    }

    if (post.userId !== userId) {
      return NextResponse.json({ error: 'You can only delete your own posts.' }, { status: 403 });
    }

    await getDb().delete(communityPosts).where(eq(communityPosts.id, id));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting post:', error);
    return NextResponse.json({ error: 'Failed to delete post' }, { status: 500 });
  }
}
