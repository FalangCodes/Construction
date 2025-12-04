// frontend-app/src/lib/api/purchase_orders.js
"use server";
import { cookies } from 'next/headers';
import { revalidateTag } from 'next/cache';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

async function getAuthHeader() {
  const cookieStore = await cookies();
  const token = cookieStore.get('authToken')?.value;
    return token ? { Authorization: `Bearer ${token}` } : {};
}

// Fetch Purchase Orders (with optional filters)
export async function fetchPurchaseOrders(filters = {}) {
    const headers = await getAuthHeader();
    const queryParams = new URLSearchParams(filters).toString();
    const url = `${API_BASE_URL}/purchase-orders?${queryParams}`;
    const res = await fetch(url, {
        cache: "no-store",
        headers: headers,
        next: { tags: ['purchase_orders'] }
    });
    if (!res.ok) {
        throw new Error('Failed to fetch purchase orders.');
    }
    return res.json();
};

export async function fetchMyPurchaseOrders() {
    const headers = await getAuthHeader();
    // Assuming you have an endpoint that filters by 'requested_by' or similar
    // You might need to update backend 'list_purchase_orders' to support ?my_orders=true or similar
    // For now, let's assume the standard list endpoint filters by project context if you are a manager.
    const res = await fetch(`${API_BASE_URL}/purchase-orders`, {
        cache: "no-store",
        headers: headers,
    });
    if (!res.ok) throw new Error("Failed to fetch purchase orders");
    return res.json();
}

// Fetch a single Purchase Order by ID
export async function fetchPurchaseOrderById(poId) {
    const headers = await getAuthHeader();
    const res = await fetch(`${API_BASE_URL}/purchase-orders/${poId}`, {
        cache: "no-store",
        headers: headers,
         next: { tags: [`purchase_order_${poId}`] } // Tag specific PO
    });
    if (!res.ok) {
        if (res.status === 404) return null; // Handle not found gracefully
        throw new Error('Failed to fetch purchase order details.');
    }
    return res.json();
}


// Create a new Purchase Order
export async function createPurchaseOrder(poData) {
    const headers = await getAuthHeader();
    // Basic validation for line items
     if (!poData.line_items || poData.line_items.length === 0) {
        throw new Error("Purchase Order must contain at least one line item.");
     }
     poData.line_items.forEach(item => {
         item.quantity = parseFloat(item.quantity) || 1; // Ensure number
         item.unit_price = parseFloat(item.unit_price) || 0; // Ensure number
     });

    const res = await fetch(`${API_BASE_URL}/purchase-orders`, {
        method: 'POST',
        headers: {
            ...headers,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(poData),
    });
    if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to create purchase order.');
    }
    revalidateTag('purchase_orders');
    return res.json();
}

// Update Purchase Order Status (Approve/Reject)
export async function updatePurchaseOrderStatus(poId, status) {
    const headers = await getAuthHeader();
     if (!['approved', 'rejected'].includes(status.toLowerCase())) {
        throw new Error("Invalid status provided.");
     }
    const res = await fetch(`${API_BASE_URL}/purchase-orders/${poId}/status`, {
        method: 'PATCH',
        headers: {
            ...headers,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: status }),
    });
    if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to update purchase order status.');
    }
    revalidateTag('purchase_orders');
    revalidateTag(`purchase_order_${poId}`);
    return res.json();
}

// Delete a Purchase Order
export async function deletePurchaseOrder(poId) {
    const headers = await getAuthHeader();
    const res = await fetch(`${API_BASE_URL}/purchase-orders/${poId}`, {
        method: 'DELETE',
        headers: headers,
    });
     if (!res.ok && res.status !== 204) { // Allow 204 No Content
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to delete purchase order.');
    }
    revalidateTag('purchase_orders');
    revalidateTag(`purchase_order_${poId}`);
    return null; // Return null or appropriate value for 204/success
}

export async function confirmPODelivery(poId, file) {
    const headers = await getAuthHeader();
    delete headers['Content-Type']; // Let browser set boundary

    const formData = new FormData();
    formData.append('delivery_note', file);

    const res = await fetch(`${API_BASE_URL}/purchase-orders/${poId}/confirm-delivery`, {
        method: 'POST',
        headers: headers,
        body: formData,
    });

    if (!res.ok) {
        const error = await res.json().catch(() => ({}));
        throw new Error(error?.message || "Failed to confirm delivery.");
    }

    return res.json();
}