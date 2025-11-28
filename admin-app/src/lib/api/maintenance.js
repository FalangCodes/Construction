"use server";
import { cookies } from 'next/headers';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

async function getAuthHeader() {
    const cookieStore = await cookies(); // 2. Await cookies()
    const token = cookieStore.get('adminAuthToken')?.value;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function createMaintenanceRequest(requestData) {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_BASE_URL}/maintenance/`, {
    method: 'POST',
    headers: {
      ...headers,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(requestData),
  });

  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.detail || 'Failed to create maintenance request.');
  }

  return res.json();
}

export async function fetchMaintenanceLogs() {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_BASE_URL}/maintenance/`, { 
    cache: "no-store",
    headers: headers,
  });
  if (!res.ok) throw new Error("Failed to fetch maintenance logs");
  return res.json();
}

// ADD THESE NEW FUNCTIONS
export async function approveMaintenanceRequest(requestId) {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_BASE_URL}/maintenance/${requestId}/approve/`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
  });
  if (!res.ok) throw new Error("Failed to approve maintenance request");
  return res.json();
}

export async function rejectMaintenanceRequest(requestId) {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_BASE_URL}/maintenance/${requestId}/reject/`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
  });
  if (!res.ok) throw new Error("Failed to reject maintenance request");
  return res.json();
}

export async function fetchMyMaintenanceRequests() {
    const headers = await getAuthHeader();
    const res = await fetch(`${API_BASE_URL}/maintenance/my-requests/`, { 
      cache: "no-store",
      headers: headers,
    });
    if (!res.ok) throw new Error("Failed to fetch your maintenance requests");
    return res.json();
}