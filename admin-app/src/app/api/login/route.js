// app-admin/src/app/api/login/route.js
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

export async function POST(request) {
  try {
    const { username, password } = await request.json();

    // 1. Call the ADMIN backend endpoint
    const res = await fetch(`${API_BASE_URL}/auth-admin/token/pair`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
    });

    // 2. Check if the backend login failed (e.g., wrong password, not an admin)
    if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        return NextResponse.json(
            { detail: errorData.detail || 'Login failed' },
            { status: res.status }
        );
    }

    // 3. --- THIS IS THE FIX ---
    // Manually get the 'Set-Cookie' headers from the backend's response
    const accessCookieHeader = res.headers.get('Set-Cookie');

    if (!accessCookieHeader) {
         console.error("No 'Set-Cookie' header received from backend.");
         return NextResponse.json({ detail: 'Login succeeded but cookie was not set.' }, { status: 500 });
    }
    
    // 4. Create a new response and *forward* the backend's cookie headers
    const response = NextResponse.json({ message: 'Login successful' });
    
    // Split headers if there are multiple, although 'Set-Cookie' is often one line
    // This is a robust way to handle it.
    accessCookieHeader.split(',').forEach(cookie => {
         response.headers.append('Set-Cookie', cookie.trim());
    });
    // --- END FIX ---

    return response;

  } catch (err) {
    console.error('Login API error:', err);
    return NextResponse.json({ detail: 'Internal server error' }, { status: 500 });
  }
}