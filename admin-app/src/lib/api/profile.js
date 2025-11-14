"use server";
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

function getAuthHeader() {
  const token = cookies().get('authToken')?.value;
  return token ? { Authorization: `Bearer ${token}` } : {};
}   

export const fetchProfile = async () => {
    const res = await fetch(`${API_BASE_URL}/profile/me`, { 
    cache: "no-store",
    headers: getAuthHeader(),
  });
    if (!res.ok) {
        throw new Error('Failed to fetch profile data');
    }

    return res.json();
};

export const changePassword = async (passwords) => {
    const response = await fetch(`${API_BASE_URL}/profile/change-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify(passwords),
    });

    const data = await response.json();

    if (!response.ok) {
        // If the server returns an error, throw it so we can catch it in the component
        throw new Error(data.message || 'An error occurred.');
    }

    return data;
};