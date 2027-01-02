import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { token } = await request.json();
    if (!token) {
      return NextResponse.json({ error: 'Token is required' }, { status: 400 });
    }

    const isHttps =
      request.headers.get('x-forwarded-proto') === 'https' ||
      request.url.startsWith('https://');

    const response = NextResponse.json({ success: true });
    response.cookies.set('token', token, {
      path: '/',
      httpOnly: false,
      sameSite: 'lax',
      secure: isHttps,
      maxAge: 7 * 24 * 60 * 60, // 7 days
    });
    return response;
  } catch {
    return NextResponse.json({ error: 'Failed to set session' }, { status: 500 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.set('token', '', { path: '/', maxAge: 0 });
  return response;
}
