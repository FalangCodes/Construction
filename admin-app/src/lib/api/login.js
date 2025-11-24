"use server";

import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

export async function Login(request) {
    data = await request.json()
    const authCookie = cookies().get('adminAuthToken');

  cookies.set({
    name: 'adminAuthToken',
    value: authCookie?.value || '',
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    maxAge: 3600,
  });
  return NextResponse.json({ message: 'Login successful' });
}