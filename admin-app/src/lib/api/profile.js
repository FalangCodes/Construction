// admin-app/src/lib/api/profile.js
"use server";
import { cookies } from 'next/headers';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

async function getAuthHeader() {
  const cookieStore = await cookies();
  // FIX: Ensure Admin App uses 'adminAuthToken'
  const token = cookieStore.get('adminAuthToken')?.value;
  return token ? { Authorization: `Bearer ${token}` } : {};
}   

export const fetchProfile = async () => {
    // FIX: Await the headers object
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
    // FIX: Await the headers object
    const headers = await getAuthHeader();

    const response = await fetch(`${API_BASE_URL}/profile/change-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(passwords),
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'An error occurred.');
    }

    return data;
};