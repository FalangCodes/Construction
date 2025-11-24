// frontend-app/src/lib/api/vehicles.js
"use server";
import { cookies } from 'next/headers';
import { revalidateTag } from 'next/cache';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

async function getAuthHeader() {
    const cookieStore = await cookies(); // 2. Await cookies()
    const token = cookieStore.get('adminAuthToken')?.value;
    return token ? { Authorization: `Bearer ${token}` } : {};
}

// Fetch all vehicles/equipment
export async function fetchVehicles() {
    const headers = await getAuthHeader();
    const res = await fetch(`${API_BASE_URL}/vehicles`, {
        cache: "no-store",
        headers: headers,
        next: { tags: ['vehicles'] }
    });
    if (!res.ok) {
        throw new Error('Failed to fetch vehicles.');
    }
    return res.json();
};

// Fetch a single vehicle by ID
export async function fetchVehicleById(vehicleId) {
    const headers = await getAuthHeader();
     const res = await fetch(`${API_BASE_URL}/vehicles/${vehicleId}`, {
        cache: "no-store",
        headers: headers,
        next: { tags: [`vehicle_${vehicleId}`] }
    });
    if (!res.ok) {
        if (res.status === 404) return null;
        throw new Error('Failed to fetch vehicle details.');
    }
    return res.json();
}

// Fetch all vehicle/equipment types
export async function fetchVehicleTypes() {
    const headers = await getAuthHeader();
    const res = await fetch(`${API_BASE_URL}/vehicles/types`, {
        cache: "no-store", // Or use tags if types change rarely
        headers: headers,
        next: { tags: ['vehicle_types'] }
    });
    if (!res.ok) {
        throw new Error('Failed to fetch vehicle types.');
    }
    return res.json();
};

// Create a new vehicle/equipment
export async function createVehicle(vehicleData) {
    const headers = await getAuthHeader();
    const res = await fetch(`${API_BASE_URL}/vehicles`, {
        method: 'POST',
        headers: {
            ...headers,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(vehicleData),
    });
    if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to create vehicle.');
    }
    revalidateTag('vehicles');
    return res.json();
}

// Update an existing vehicle/equipment
export async function updateVehicle(vehicleId, vehicleData) {
    const headers = await getAuthHeader();
    const res = await fetch(`${API_BASE_URL}/vehicles/${vehicleId}`, {
        method: 'PUT',
        headers: {
            ...headers,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(vehicleData),
    });
    if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to update vehicle.');
    }
    revalidateTag('vehicles');
    revalidateTag(`vehicle_${vehicleId}`);
    return res.json();
}

// Delete a vehicle/equipment
export async function deleteVehicle(vehicleId) {
    const headers = await getAuthHeader();
    const res = await fetch(`${API_BASE_URL}/vehicles/${vehicleId}`, {
        method: 'DELETE',
        headers: headers,
    });
     if (!res.ok && res.status !== 204) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to delete vehicle.');
    }
    revalidateTag('vehicles');
    revalidateTag(`vehicle_${vehicleId}`);
    return null; // For 204 No Content
}

export async function createVehicleEquipment(name) {
    
    const headers = await getAuthHeader();
    const res = await fetch(`${API_BASE_URL}/vehicles/types`, {
        method: 'POST',
        headers: {
            ...headers,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name }),
    });
    if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to create vehicle type.');
    }
    revalidateTag('vehicle_types'); // Refreshes the dropdown list automatically
    return res.json();
}