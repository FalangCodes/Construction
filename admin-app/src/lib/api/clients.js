"use server";
import { cookies } from 'next/headers';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

async function getAuthHeader() {
  const cookieStore = await cookies();
  const token = cookieStore.get('adminAuthToken')?.value;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function fetchClients() {
    const headers = await getAuthHeader();
    const res = await fetch(`${API_BASE_URL}/clients`, {
        cache: "no-store",
        headers: headers
    });
    if (!res.ok) throw new Error('Failed to fetch clients');
    return res.json();
}

export async function createClient(data) {
    const headers = await getAuthHeader();
    const res = await fetch(`${API_BASE_URL}/clients/`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('Failed to create client');
    return res.json();
}