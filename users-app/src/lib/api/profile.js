"use server";
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

// 1. Make this async
async function getAuthHeader() {
  const cookieStore = await cookies(); // 2. Await cookies()
  const token = cookieStore.get('authToken')?.value;
  return token ? { Authorization: `Bearer ${token}` } : {};
}   

export const fetchProfile = async () => {
    // 3. Await the header function
    const headers = await getAuthHeader(); 
    
    const res = await fetch(`${API_BASE_URL}/profile/me`, { 
        cache: "no-store",
        headers: headers,
    });
    
    if (!res.ok) {
        throw new Error('Failed to fetch profile data');
    }

    return res.json();
};

export const changePassword = async (passwords) => {
    // 3. Await the header function here too
    const headers = await getAuthHeader();

    const response = await fetch(`${API_BASE_URL}/profile/change-password`, {
        method: 'POST',
        headers: { 
            'Content-Type': 'application/json', 
            ...headers 
        },
        body: JSON.stringify(passwords),
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'An error occurred.');
    }

    return data;
};