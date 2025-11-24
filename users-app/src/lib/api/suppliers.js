// frontend-app/src/lib/api/suppliers.js
"use server";
import { cookies } from 'next/headers';
import { revalidateTag } from 'next/cache'; // Import revalidateTag

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

async function getAuthHeader() {
  const cookieStore = await cookies();
  const token = cookieStore.get('authToken')?.value;
    return token ? { Authorization: `Bearer ${token}` } : {};
}

// Fetch all suppliers
export async function fetchSuppliers() {
    const res = await fetch(`${API_BASE_URL}/suppliers`, {
        cache: "no-store", // Or use tags for revalidation
        headers: getAuthHeader(),
        next: { tags: ['suppliers'] } // Add tag
    });
    if (!res.ok) {
        throw new Error('Failed to fetch suppliers.');
    }
    return res.json();
};

// Create a new supplier
export async function createSupplier(supplierData) {
    const res = await fetch(`${API_BASE_URL}/suppliers`, {
        method: 'POST',
        headers: {
            ...getAuthHeader(),
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(supplierData),
    });
    if (!res.ok) {
        // Try to parse error message from backend
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to create supplier.');
    }
    revalidateTag('suppliers'); // Revalidate cache
    return res.json();
}

// Update an existing supplier
export async function updateSupplier(supplierId, supplierData) {
    const res = await fetch(`${API_BASE_URL}/suppliers/${supplierId}`, {
        method: 'PUT',
        headers: {
            ...getAuthHeader(),
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(supplierData),
    });
    if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to update supplier.');
    }
    revalidateTag('suppliers'); // Revalidate cache
    return res.json();
}

// Delete a supplier
export async function deleteSupplier(supplierId) {
    const res = await fetch(`${API_BASE_URL}/suppliers/${supplierId}`, {
        method: 'DELETE',
        headers: getAuthHeader(),
    });
    if (!res.ok) {
         if (res.status === 204) { // Handle successful empty response
             revalidateTag('suppliers');
             return;
         }
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to delete supplier.');
    }
    revalidateTag('suppliers'); // Revalidate cache
     // Check if response has content before parsing
     if (res.headers.get("content-length") > 0) {
        return res.json();
      }
      return null; // Return null or appropriate value for 204
}
