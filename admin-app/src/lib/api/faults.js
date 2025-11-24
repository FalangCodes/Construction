// src/lib/api/faults.js

"use server";
import { cookies } from 'next/headers';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

async function getAuthHeader() {
    const cookieStore = await cookies(); // 2. Await cookies()
    const token = cookieStore.get('adminAuthToken')?.value;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// This function is correct, no changes needed.
export async function fetchFaults() {
  const res = await fetch(`${API_BASE_URL}/faults/`, {
    method: "GET",
    headers: {
      ...getAuthHeader(),
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error("Failed to fetch faults");
  }

  return res.json();
}

// Renamed and updated the function to match the backend
export async function escalateFault(faultId, maintenanceData) {
  // Corrected URL to match the backend router
  const res = await fetch(`${API_BASE_URL}/faults/${faultId}/escalate`, { 
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeader(),
    },
    body: JSON.stringify(maintenanceData),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error?.detail || "Failed to create maintenance request");
  }
  
  // The backend returns a 201 with a simple message, so we might not need to return a json body.
  // Returning the response status is often enough to confirm success.
  return res.status; 
}

export async function deleteFault(faultId) {
  const res = await fetch(`${API_BASE_URL}/faults/${faultId}`, { // Notice the updated URL
    method: "DELETE", // The method is DELETE
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeader(),
    },
  });

  // A 204 response has no JSON body, so we just check the status
  if (res.status !== 204) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error?.detail || "Failed to delete fault");
  }

  // On success, we don't need to return anything
  return;
}

export async function createFaultLog(faultData) {
  const res = await fetch(`${API_BASE_URL}/faults/`, {
    method: 'POST',
    headers: {
      ...getAuthHeader(),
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