// frontend-app/src/lib/api/invoices.js
"use server";
import { cookies } from 'next/headers';
import { revalidateTag } from 'next/cache';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

async function getAuthHeader() {
    const cookieStore = await cookies(); // 2. Await cookies()
    const token = cookieStore.get('adminAuthToken')?.value;
    return token ? { Authorization: `Bearer ${token}` } : {};
}

// Fetch all invoices
export async function fetchInvoices() {
    const headers = await getAuthHeader();
    const res = await fetch(`${API_BASE_URL}/invoices`, {
        cache: "no-store",
        headers: headers,
        next: { tags: ['invoices'] }
    });
    if (!res.ok) {
        throw new Error('Failed to fetch invoices.');
    }
    return res.json();
};

// Create a new invoice
export async function createInvoice(invoiceData) {
    const headers = await getAuthHeader();
    const res = await fetch(`${API_BASE_URL}/invoices/`, {
        method: 'POST',
        headers: {
            ...headers,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(invoiceData),
    });
    if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to create invoice.');
    }
    revalidateTag('invoices');
    return res.json();
}

// Update an existing invoice's DETAILS (not payment)
export async function updateInvoice(invoiceId, invoiceData) {
    const headers = await getAuthHeader();
    const res = await fetch(`${API_BASE_URL}/invoices/${invoiceId}`, {
        method: 'PUT',
        headers: {
            ...headers,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(invoiceData),
    });
    if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to update invoice.');
    }
    revalidateTag('invoices');
    revalidateTag('suppliers');
    return res.json();
}

// --- NEW FUNCTION ---
// Records a new payment against an invoice
export async function recordInvoicePayment(invoiceId, paymentData) {
    // paymentData should be: { new_payment_amount: 1000.00, payment_date: '2025-10-22' }
    const headers = await getAuthHeader();
    const res = await fetch(`${API_BASE_URL}/invoices/${invoiceId}/pay`, {
        method: 'POST',
        headers: {
            ...headers,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(paymentData),
    });
    if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to record payment.');
    }
    revalidateTag('invoices'); // Revalidate list
    revalidateTag('projects'); // Revalidate projects (spending updated)
    return res.json();
}
// --- END NEW FUNCTION ---

// Delete an invoice
export async function deleteInvoice(invoiceId) {
    const headers = await getAuthHeader();
    const res = await fetch(`${API_BASE_URL}/invoices/${invoiceId}`, {
        method: 'DELETE',
        headers: headers,
    });
     if (!res.ok && res.status !== 204) { // Handle 204
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to delete invoice.');
    }
    revalidateTag('invoices');
    return null;
}

// Optional: Function to upload invoice file
export async function uploadInvoiceFile(invoiceId, formData) {
    const headers = await getAuthHeader();
    const res = await fetch(`${API_BASE_URL}/invoices/${invoiceId}/upload-file`, {
        method: 'POST',
        headers: {
           ...headers,
        },
        body: formData,
    });
     if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to upload file.');
    }
    revalidateTag('invoices');
    return res.json();
}