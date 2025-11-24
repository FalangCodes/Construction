"use server";
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

async function getAuthHeader() {
    const cookieStore = await cookies(); // 2. Await cookies()
    const token = cookieStore.get('adminAuthToken')?.value;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function fetchFinanceRecords() {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_BASE_URL}/finance/records`, 
    { cache: "no-store",
      headers: headers
    });
  if (!res.ok) throw new Error("Failed to fetch finance records");
  return res.json();
}

export async function receivePayment(data) {
    const headers = await getAuthHeader();
    const res = await fetch(`${API_BASE_URL}/finance/receive-payment`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
    
    if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to record payment');
    }
    
    revalidateTag('finance');
    revalidateTag('dashboardSummary'); // Important: Update dashboard totals
    return res.json();
}