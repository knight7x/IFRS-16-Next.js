import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';

const globalWithPosts = global as typeof globalThis & { posts?: any[] };
if (!globalWithPosts.posts) {
  globalWithPosts.posts = [];
}

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const sortedPosts = [...(globalWithPosts.posts || [])].sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return NextResponse.json(sortedPosts);
  } catch (error) {
    console.error('Fetch posts error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch posts' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json(
        { error: 'Sign in required to post' },
        { status: 401 }
      );
    }

    const { category, title, body, userName } = await req.json();

    if (!title || !body) {
      return NextResponse.json(
        { error: 'Title and body are required' },
        { status: 400 }
      );
    }

    if (title.length > 200 || body.length > 5000) {
      return NextResponse.json(
        { error: 'Title or body too long' },
        { status: 400 }
      );
    }

    const newPost = {
      id: Math.random().toString(),
      userId,
      userName: userName || 'Anonymous',
      category: category || 'general',
      title,
      body,
      isFlagged: false,
      isHidden: false,
      createdAt: new Date().toISOString(),
      upvotes: 0
    };

    globalWithPosts.posts?.push(newPost);

    return NextResponse.json(newPost);

  } catch (error) {
    console.error('Create post error:', error);
    return NextResponse.json(
      { error: 'Failed to create post' },
      { status: 500 }
    );
  }
}
