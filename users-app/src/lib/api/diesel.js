"use server";
import { cookies } from 'next/headers';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

async function getAuthHeader() {
  const cookieStore = await cookies();
  const token = cookieStore.get('authToken')?.value;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function createDieselRequest(requestData) {
  const headers = await getAuthHeader();
  const url = `${API_BASE_URL}/diesel-requests/`;

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        ...headers,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestData),
    });

    if (!res.ok) {
      const errorText = await res.text(); 
      let errorData;
      try {
          errorData = JSON.parse(errorText);
      } catch (e) {
      }
      
      console.groupEnd();
      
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
    return data;

  } catch (error) {
    throw error;
  }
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