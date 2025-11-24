import { NextResponse } from 'next/server';

export function middleware(request) {
  const authToken = request.cookies.get('adminAuthToken')?.value;

  if (request.nextUrl.pathname.startsWith('/dashboard')) {
    if (!authToken) {
      const url = request.nextUrl.clone();
      url.pathname = '/login';
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: '/dashboard/:path*',
};