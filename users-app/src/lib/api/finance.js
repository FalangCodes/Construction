"use server";
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

function getAuthHeader() {
  const token = cookies().get('authToken')?.value;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function fetchFinanceRecords() {
  const res = await fetch(`${API_BASE_URL}/finance/records`, 
    { cache: "no-store",
      headers: getAuthHeader()
    });
  if (!res.ok) throw new Error("Failed to fetch finance records");
  return res.json();
}
