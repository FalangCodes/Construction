import { cookies, headers } from 'next/headers';
import { NextResponse } from 'next/server';

export async function GET(request) {
  // Next.js 15: cookies() must be awaited
  const cookieStore = await cookies();

  // Clear all authentication-related cookies
  // Note: We use 'adminAuthToken' here because that is what the Admin App uses
  cookieStore.set({ name: 'adminAuthToken', value: '', maxAge: 0, path: '/' });
  cookieStore.set({ name: 'refresh', value: '', maxAge: 0, path: '/' });
  // 'access' is likely not used (it's inside authToken), but clearing it is harmless
  cookieStore.set({ name: 'access', value: '', maxAge: 0, path: '/' });

  // Next.js 15: headers() must be awaited
  const headersList = await headers();
  
  const proto = headersList.get('x-forwarded-proto') || 'http';
  const host = headersList.get('x-forwarded-host') || headersList.get('host') || 'localhost:3000';
  
  const origin = `${proto}://${host}`;
  const loginUrl = new URL('/login', origin);

  return NextResponse.redirect(loginUrl);
}