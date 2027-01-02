import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

function redirectNoStore(url: string, request: NextRequest) {
  const response = NextResponse.redirect(new URL(url, request.url));
  response.headers.set('Cache-Control', 'private, no-store, no-cache, must-revalidate');
  return response;
}

export function middleware(request: NextRequest) {
  const token = request.cookies.get('token')?.value;
  const { pathname } = request.nextUrl;
  
  // 1. Instant root redirect (edge level - zero client JS or spinner overhead)
  if (pathname === '/') {
    return redirectNoStore(token ? '/owner/dashboard' : '/login', request);
  }

  // 2. /owner root fallback to dashboard
  if (pathname === '/owner' || pathname === '/owner/') {
    return redirectNoStore(token ? '/owner/dashboard' : '/login', request);
  }

  // 3. Protected routes: /owner/*
  const protectedRoutes = ['/owner'];
  if (protectedRoutes.some(r => pathname.startsWith(r))) {
    if (!token) {
      return redirectNoStore('/login', request);
    }
  }

  // 4. Auth routes: redirect already authenticated users straight to dashboard
  const authRoutes = ['/login', '/signup', '/forgot-password', '/reset-password'];
  if (authRoutes.some(r => pathname.startsWith(r))) {
    if (token) {
      return redirectNoStore('/owner/dashboard', request);
    }
  }
  
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|images).*)'],
};
