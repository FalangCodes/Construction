"use server";
import { cookies, headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

async function getAuthHeader() {
    const cookieStore = await cookies(); // 2. Await cookies()
    const token = cookieStore.get('adminAuthToken')?.value;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function fetchDieselRequests() {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_BASE_URL}/diesel-requests/`, {
    cache: "no-store", 
    headers: headers,
  });

  if (!res.ok) {
    throw new Error("Failed to fetch diesel requests");
  }

  return res.json();
}

export async function createDieselRequest(requestData) {
  const res = await fetch(`${API_BASE_URL}/diesel-requests/`, {
    method: 'POST',
    headers: {
      ...getAuthHeader(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(requestData),
  });

  if (!res.ok) {
    const errorData = await res.json();
    let errorMessage = 'The request could not be processed.'; // Default message
    if (errorData.detail) {
      if (Array.isArray(errorData.detail)) {
        errorMessage = errorData.detail.map(err => `${err.loc.join('.')}: ${err.msg}`).join('; ');
      } else {
        errorMessage = errorData.detail;
      }
    }
    throw new Error(errorMessage);
  }

  return res.json();
}

export async function approveDieselRequest(requestId) {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_BASE_URL}/diesel-requests/${requestId}/approve/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error?.detail || "Failed to approve diesel request");
  }

  return res.json();
}

export async function rejectDieselRequest(requestId) {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_BASE_URL}/diesel-requests/${requestId}/reject/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error?.detail || "Failed to reject diesel request");
  }

  return res.json();
}

export async function fetchLatestDieselPrice() {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_BASE_URL}/diesel-requests/diesel-price/`, {
    cache: "no-store", 
    headers: headers,
  });

  if (!res.ok) {
    throw new Error("Failed to fetch diesel price");
  }

  return res.json();
}

export async function fetchMyDieselRequests() {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_BASE_URL}/diesel-requests/my-requests/`, {
    cache: "no-store",
    headers: headers,
  });
  if (!res.ok) {
    throw new Error("Failed to fetch your diesel requests");
  }
  return res.json();
}

export async function updateDieselPrice(newPrice) {
  const headers = await getAuthHeader();
    const res = await fetch(`${API_BASE_URL}/diesel-requests/price`, {
        method: 'POST',
        headers: {
            ...headers,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ price_per_litre: newPrice }),
    });
    if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to update price.');
    }
    // Revalidate both the price and the requests list
    revalidateTag('dieselPrice');
    revalidateTag('dieselRequests');
    return res.json();
}