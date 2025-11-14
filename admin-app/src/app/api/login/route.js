import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

export async function POST(request) {
  try {
    const { username, password } = await request.json();

    const res = await fetch(`${API_BASE_URL}/auth/pair`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });

    if (!res.ok) {
      const errorData = await res.json();
      return NextResponse.json({ detail: errorData.detail || 'Login failed' }, { status: res.status });
    }

    const data = await res.json();

    const isProduction = process.env.NODE_ENV === 'production';

    cookies().set({
      name: 'authToken',
      value: data.access,
      httpOnly: true,
      // CORRECTED: Only enforce 'secure' in production
      secure: isProduction,
      sameSite: 'lax',
      path: '/', // Add path to make it available site-wide
      maxAge: 7200, // 2 hours
    });

    return NextResponse.json({ message: 'Login successful' });
  } catch (err) {
    console.error('Login API error:', err);
    return NextResponse.json({ detail: 'Internal server error' }, { status: 500 });
  }
}