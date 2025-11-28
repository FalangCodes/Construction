// src/lib/api/faults.js

"use server";
import { cookies } from 'next/headers';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

async function getAuthHeader() {
  const cookieStore = await cookies();
  const token = cookieStore.get('authToken')?.value;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function createFaultLog(faultData) {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_BASE_URL}/faults/`, {
    method: 'POST',
    headers: {
      ...headers,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(faultData),
  });

  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.detail || 'Failed to create fault log.');
  }

  return res.json();
}