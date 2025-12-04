"use server";
import { cookies } from 'next/headers';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

async function getAuthHeader() {
    const cookieStore = await cookies(); // 2. Await cookies()
    const token = cookieStore.get('adminAuthToken')?.value;
    return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function generateOTP() {
    const headers = await getAuthHeader();
    const res = await fetch(`${API_BASE_URL}/security/generate-otp`, {
        method: 'POST',
        headers: headers,
    });
    if (!res.ok) throw new Error('Failed to send OTP');
    return res.json();
}