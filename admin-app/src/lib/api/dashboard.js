"use server";
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

async function getAuthHeader() {
    const cookieStore = await cookies(); // 2. Await cookies()
    const token = cookieStore.get('adminAuthToken')?.value;
  return token ? { Authorization: `Bearer ${token}` } : {};
}
export const fetchDashboardSummary = async () => {
    const API_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/dashboard/summary`;
    const headers = await getAuthHeader();

    if (!headers.Authorization) {
        throw new Error('Not authenticated');
    }
    
    const response = await fetch(API_URL, { headers });

    if (!response.ok) {
        throw new Error('Failed to fetch dashboard data.');
    }

    return response.json();
};