// users-app/src/lib/api/attendance.js
"use server";
import { cookies } from 'next/headers';
import { revalidateTag } from 'next/cache';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

async function getAuthHeader() {
  const cookieStore = await cookies();
  const token = cookieStore.get('authToken')?.value;
    return token ? { Authorization: `Bearer ${token}` } : {};
}

// Get the register for a specific day (or the template if it's a new day)
export async function fetchDailyRegister(dateString) {
    // Backend expects ?date_str=YYYY-MM-DD
    const headers = await getAuthHeader();
    const res = await fetch(`${API_BASE_URL}/attendance/register?date_str=${dateString}`, {
        cache: "no-store",
        headers: headers,
        next: { tags: ['attendance'] }
    });

    if (!res.ok) {
        // Handle specific error cases or generic throw
        throw new Error('Failed to load attendance register.');
    }
    return res.json();
}

export async function submitDailyRegister(payload) {
    const headers = await getAuthHeader();
    const res = await fetch(`${API_BASE_URL}/attendance/register`, {
        method: 'POST',
        headers: {
            ...headers,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
    });

    if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to save attendance.');
    }
    
    revalidateTag('attendance');
    return res.json();
}

export async function uploadAttendanceDoc(logId, file) {
    const headers = await getAuthHeader();
    // Remove Content-Type header to let browser set it with boundary for FormData
    delete headers['Content-Type']; 
    
    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch(`${API_BASE_URL}/attendance/${logId}/upload-doc`, {
        method: 'POST',
        headers: headers,
        body: formData,
    });

    if (!res.ok) {
        throw new Error("Failed to upload document.");
    }
    
    return res.json();
}