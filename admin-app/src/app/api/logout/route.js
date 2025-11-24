import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { headers } from 'next/headers'; // Import the headers function

export async function GET(request) {
  // Clear all authentication-related cookies
  cookies().set({ name: 'adminAuthToken', value: '', maxAge: 0, path: '/' });
  cookies().set({ name: 'access', value: '', maxAge: 0, path: '/' });
  cookies().set({ name: 'refresh', value: '', maxAge: 0, path: '/' });

  // --- THIS IS THE FIX ---
  // We will manually construct the correct origin URL by looking at the
  // headers provided by the ngrok proxy.

  const headersList = headers();
  const proto = headersList.get('x-forwarded-proto') || 'http';
  const host = headersList.get('x-forwarded-host') || headersList.get('host') || 'localhost:3000';
  
  const origin = `${proto}://${host}`;
  const loginUrl = new URL('/login', origin);

  // Your redirect logic is now guaranteed to use the correct public URL.
  return NextResponse.redirect(loginUrl);
}