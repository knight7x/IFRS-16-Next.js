import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';

const globalWithPosts = global as typeof globalThis & { posts?: any[] };

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: 'Sign in required to vote' }, { status: 401 });
    }

    const { id } = await params;
    const { direction } = await req.json(); // 1 for upvote, -1 for downvote

    if (!globalWithPosts.posts) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    const postIndex = globalWithPosts.posts.findIndex(p => p.id === id);
    
    if (postIndex === -1) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    // In a real app we'd track user votes to prevent double voting.
    // For now we just apply the delta.
    globalWithPosts.posts[postIndex].upvotes += direction;

    return NextResponse.json(globalWithPosts.posts[postIndex]);

  } catch (error) {
    console.error('Vote error:', error);
    return NextResponse.json(
      { error: 'Failed to vote' },
      { status: 500 }
    );
  }
}
