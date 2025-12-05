// admin-app/src/lib/api/accounts.js
"use server";
import { cookies } from 'next/headers';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

async function getAuthHeader() {
  const cookieStore = await cookies();
  const token = cookieStore.get('adminAuthToken')?.value;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function fetchSiteManagers() {
    // We now fetch all system users (admins + managers)
    const res = await fetch(`${API_BASE_URL}/users/`, {
        headers: await getAuthHeader(),
        cache: 'no-store'
    });
    if (!res.ok) throw new Error("Failed to fetch accounts");
    return res.json();
}

export async function createSiteManager(data) {
    const res = await fetch(`${API_BASE_URL}/users/`, {
        method: 'POST',
        headers: { 
            ...await getAuthHeader(),
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
    });

    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Failed to create account");
    }
    return res.json();
}

export async function deleteSiteManager(id) {
    const res = await fetch(`${API_BASE_URL}/users/${id}`, {
        method: 'DELETE',
        headers: await getAuthHeader()
    });
    if (!res.ok) throw new Error("Failed to delete account");
    return true;
}