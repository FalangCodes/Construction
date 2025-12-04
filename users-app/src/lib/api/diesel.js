"use server";
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

async function getAuthHeader() {
  const cookieStore = await cookies();
  const token = cookieStore.get('authToken')?.value;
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

// frontend-app/src/lib/api/diesel.js
// ... imports ...

export async function createDieselRequest(requestData) {
  const headers = await getAuthHeader();
  const url = `${API_BASE_URL}/diesel-requests/`; // Note: Ensure trailing slash matches backend expectations

  console.group("🚀 API Call: createDieselRequest");
  console.log("Target URL:", url);
  console.log("Payload being sent:", requestData);
  console.log("Auth Token Present:", !!cookies().get('authToken')?.value);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        ...headers,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestData),
    });

    console.log("Response Status:", res.status);

    if (!res.ok) {
      // Clone response to read text if JSON parsing fails
      const errorText = await res.text(); 
      let errorData;
      try {
          errorData = JSON.parse(errorText);
          console.error("❌ Server JSON Error:", errorData);
      } catch (e) {
          console.error("❌ Server Raw Text Error:", errorText);
      }
      
      console.groupEnd();
      
      // Try to extract a meaningful message
      let errorMessage = 'The request could not be processed.';
      if (errorData?.detail) {
         errorMessage = Array.isArray(errorData.detail) 
            ? errorData.detail.map(err => `${err.loc.join('.')}: ${err.msg}`).join('; ')
            : errorData.detail;
      } else if (errorData?.message) {
          errorMessage = errorData.message;
      }
      
      throw new Error(errorMessage);
    }

    const data = await res.json();
    console.log("✅ Success Response:", data);
    console.groupEnd();
    return data;

  } catch (error) {
    console.error("💥 Network/Fetch Error:", error);
    console.groupEnd();
    throw error;
  }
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
  const res = await fetch(`${API_BASE_URL}/diesel-requests/${requestId}/reject/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeader(),
    },
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error?.detail || "Failed to reject diesel request");
  }

  return res.json();
}

export async function fetchLatestDieselPrice() {
  const res = await fetch(`${API_BASE_URL}/diesel-requests/diesel-price/`, {
    cache: "no-store", 
    headers: getAuthHeader(),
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
    const res = await fetch(`${API_BASE_URL}/diesel-requests/price`, {
        method: 'POST',
        headers: {
            ...getAuthHeader(),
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

export async function confirmDieselFill(requestId, confirmationData, file) {
    const headers = await getAuthHeader();
    // CRITICAL: Remove 'Content-Type' so browser sets the multipart boundary
    delete headers['Content-Type'];

    const formData = new FormData();
    formData.append('actual_quantity', confirmationData.actual_quantity);
    formData.append('filled_at_odometer', confirmationData.filled_at_odometer);
    // Convert boolean to string for FormData
    formData.append('is_full_tank', confirmationData.is_full_tank);
    
    if (file) {
        formData.append('proof_of_fill', file);
    } else {
        throw new Error("A proof of fill (slip/photo) is required.");
    }

    const res = await fetch(`${API_BASE_URL}/diesel-requests/${requestId}/confirm-fill/`, {
        method: 'POST',
        headers: headers,
        body: formData,
    });

    if (!res.ok) {
        const error = await res.json().catch(() => ({}));
        throw new Error(error?.message || "Failed to confirm fill.");
    }

    return res.json();
}