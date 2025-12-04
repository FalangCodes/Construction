"use server";
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

async function getAuthHeader() {
    const cookieStore = await cookies(); // 2. Await cookies()
    const token = cookieStore.get('adminAuthToken')?.value;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export const generateReports = async () => {
    const headers = await getAuthHeader();
    const response = await fetch(`${API_BASE_URL}/reports/generate`, {
        method: 'POST',
        headers: headers,
    });
    if (!response.ok) {
        throw new Error('Failed to generate reports.');
    }
    return response.json();
};

export const fetchReports = async () => {
    const headers = await getAuthHeader();
    const response = await fetch(`${API_BASE_URL}/reports`, {
        headers: headers,
    });
    if (!response.ok) {
        throw new Error('Failed to fetch reports.');
    }
    return response.json();
};

// Update finalizePayroll to accept otpCode
export async function finalizePayroll(projectName, monthStr, otpCode) {
    const headers = await getAuthHeader();
    // Append otp_code to URL query
    const res = await fetch(`${API_BASE_URL}/reports/finalize-payroll?project_name=${projectName}&month_str=${monthStr}&otp_code=${otpCode}`, {
        method: 'POST',
        headers: headers,
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to finalize payroll');
    }
    return res.json();
}

export async function fetchMonthlyReportPDF(reportId) {
    const headers = await getAuthHeader();
    
    // Call the endpoint: GET /monthly-reports/{id}/pdf
    // Ensure your backend router is mounted at /monthly-reports
    const res = await fetch(`${API_BASE_URL}/reports/${reportId}/pdf`, {
        method: 'GET',
        headers: headers,
        cache: 'no-store'
    });

    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Failed to generate PDF.");
    }

    // The backend returns a simple string (the URL) or a JSON object with the url
    // Based on our router logic: return 200, report.generated_report.url (String)
    // So we parse it as JSON if it's wrapped, or text if it's raw. 
    // Django Ninja usually returns JSON: "https://..."
    return res.json(); 
}