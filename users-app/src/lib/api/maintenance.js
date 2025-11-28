// users-app/src/lib/api/maintenance.js
"use server";
import { cookies } from 'next/headers';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

async function getAuthHeader() {
  const cookieStore = await cookies();
  const token = cookieStore.get('authToken')?.value;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function createMaintenanceRequest(data) {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_BASE_URL}/maintenance/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error?.message || "Failed to create maintenance request");
  }

  return res.json();
}

export async function fetchMyMaintenanceRequests() {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_BASE_URL}/maintenance/my-requests/`, {
    cache: "no-store",
    headers: headers,
  });

  if (!res.ok) {
    throw new Error("Failed to fetch maintenance requests");
  }

  return res.json();
}

// --- NEW FUNCTION ---
export async function confirmMaintenanceCompletion(requestId) {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_BASE_URL}/maintenance/${requestId}/confirm-completion/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error?.message || "Failed to confirm completion");
  }

  return res.json();
}