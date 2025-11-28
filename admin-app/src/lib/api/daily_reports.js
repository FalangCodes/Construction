"use server";
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

async function getAuthHeader() {
    const cookieStore = await cookies(); // 2. Await cookies()
    const token = cookieStore.get('adminAuthToken')?.value;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function getGroupedDailyReports() {
    const headers = await getAuthHeader();
    const res = await fetch(`${API_BASE_URL}/daily-reports/grouped-by-manager`, {
        cache: "no-store",
        headers: headers,
    });
    if (!res.ok) {
        throw new Error('An error occurred while fetching the data.');
    }
    return res.json();
};

