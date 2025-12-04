"use server";
import { cookies } from 'next/headers';
import { revalidateTag } from 'next/cache';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

async function getAuthHeader() {
    const cookieStore = await cookies(); // 2. Await cookies()
    const token = cookieStore.get('adminAuthToken')?.value;
    return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function fetchWorkers() {
    const headers = await getAuthHeader();  
    const res = await fetch(`${API_BASE_URL}/attendance/workers`, {
        cache: "no-store",
        headers: headers,
        next: { tags: ['workers'] }
    });
    if (!res.ok) throw new Error('Failed to fetch workers');
    return res.json();
}

export async function createWorker(data) {
    const headers = await getAuthHeader();
    const res = await fetch(`${API_BASE_URL}/attendance/workers`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create worker');
    revalidateTag('workers');
    return res.json();
}

export async function updateWorker(workerId, data) {
    const headers = await getAuthHeader();
    const res = await fetch(`${API_BASE_URL}/attendance/workers/${workerId}`, {
        method: 'PATCH',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update worker');
    revalidateTag('workers');
    return res.json();
}

export async function previewPayRun(projectName, startDate, endDate) {
    const headers = await getAuthHeader();
    // Build query string
    const params = new URLSearchParams({
        project_name: projectName,
        start_date: startDate,
        end_date: endDate
    });

    const res = await fetch(`${API_BASE_URL}/attendance/pay-run/preview?${params}`, {
        headers: headers,
        cache: 'no-store'
    });

    if (!res.ok) throw new Error("Failed to load preview.");
    return res.json();
}

export async function finalizePayRun(payload) {
    // Payload: { project_name, start_date, end_date, otp_code }
    const headers = await getAuthHeader();
    const res = await fetch(`${API_BASE_URL}/attendance/pay-run/finalize`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });

    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Failed to finalize payroll.");
    }
    return res.json();
}

export async function fetchPayRunHistory(projectName) {
    const headers = await getAuthHeader();
    const res = await fetch(`${API_BASE_URL}/attendance/pay-run/history?project_name=${projectName}`, {
        headers: headers,
        cache: 'no-store'
    });
    if (!res.ok) throw new Error("Failed to fetch history.");
    return res.json();
}