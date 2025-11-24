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

export async function fetchMonthlyAttendance(projectName, monthStr) {
    const headers = await getAuthHeader();
    const res = await fetch(`${API_BASE_URL}/attendance/monthly-summary?project_name=${projectName}&month_str=${monthStr}`, {
        cache: "no-store",
        headers: headers,
    });
    if (!res.ok) throw new Error('Failed to fetch attendance summary');
    return res.json();
}