"use server";
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

function getAuthHeader() {
  const token = cookies().get('authToken')?.value;
  return token ? { Authorization: `Bearer ${token}` } : {};
}
export const fetchDashboardSummary = async () => {
    const API_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/dashboard/summary`;
    const headers = getAuthHeader();

    if (!headers.Authorization) {
        throw new Error('Not authenticated');
    }
    
    const response = await fetch(API_URL, { headers });

    if (!response.ok) {
        throw new Error('Failed to fetch dashboard data.');
    }

    return response.json();
};