// frontend-app/src/lib/api/accounts.js

"use server";
import { cookies, headers } from 'next/headers';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

async function getAuthHeader() {
    const cookieStore = await cookies(); // 2. Await cookies()
    const token = cookieStore.get('adminAuthToken')?.value;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// Function to get all site managers (your existing function)
export async function fetchSiteManagers() {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_BASE_URL}/site-managers/`, {
    cache: "no-store",
    headers,
  });
  if (!res.ok) throw new Error("Failed to fetch site managers");
  return res.json();
}

// 👇 New function to CREATE a site manager
export async function createSiteManager(accountData) {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_BASE_URL}/site-managers/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: JSON.stringify(accountData),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    // Provide a specific error message from the backend if available
    throw new Error(error?.message || "Failed to create account");
  }
  // The backend sends a 201 with a success message
  return await res.json();
}

// 👇 New function to DELETE a site manager
export async function deleteSiteManager(userId) {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_BASE_URL}/site-managers/${userId}`, {
    method: "DELETE",
    headers: {
      ...headers,
    },
  });

  // A successful DELETE returns a 204 No Content, so we just check the status
  if (res.status !== 204) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error?.detail || "Failed to delete account");
  }
  
  // No need to return anything on success
  return;
}