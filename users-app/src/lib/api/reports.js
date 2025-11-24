"use server";
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

async function getAuthHeader() {
  const cookieStore = await cookies();
  const token = cookieStore.get('authToken')?.value;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export const generateReports = async () => {
    const response = await fetch(`${API_BASE_URL}/reports/generate`, {
        method: 'POST',
        headers: getAuthHeader(),
    });
    if (!response.ok) {
        throw new Error('Failed to generate reports.');
    }
    return response.json();
};

export const fetchReports = async () => {
    const response = await fetch(`${API_BASE_URL}/reports`, {
        headers: getAuthHeader(),
    });
    if (!response.ok) {
        throw new Error('Failed to fetch reports.');
    }
    return response.json();
};