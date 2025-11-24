"use server";
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

async function getAuthHeader() {
    const cookieStore = await cookies(); // 2. Await cookies()
    const token = cookieStore.get('adminAuthToken')?.value;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function fetchProjects() {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_BASE_URL}/projects/`, { 
    cache: "no-store",
    headers: headers, // Add this line
  });
  if (!res.ok) throw new Error("Failed to fetch projects");
  return res.json();
}

export async function createProject(data) {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_BASE_URL}/projects/`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    let msg = "Failed to create project";
    try {
      const err = await res.json();
      if (err?.detail) msg = err.detail;
    } catch {}
    throw new Error(msg);
  }
  return res.json();
}

export async function fetchManagers() {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_BASE_URL}/site-managers/`, { cache: "no-store", headers });
  if (!res.ok) throw new Error("Failed to fetch managers");
  return res.json();
}

export const fetchWorkflows = async (projectId) => {
  const headers = await getAuthHeader();
  const response = await fetch(`${API_BASE_URL}/projects/${projectId}/workflows/`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      ...headers, // Use the existing getAuthHeader function
    },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch workflows");
  }

  return response.json();
};

export async function fetchMyProject() {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_BASE_URL}/projects/my-project/`, {
    cache: "no-store",
    headers: headers,
  });
  if (!res.ok) return null; 
  return res.json();
}

export const patchProject = async (projectId, partialData) => {
  const token = cookies().get('authToken')?.value;

  const response = await fetch(`${API_BASE_URL}/projects/${encodeURIComponent(projectId)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`, // 👈 attach token here
    },
    body: JSON.stringify(partialData),
  });

  if (!response.ok) {
    let msg = "Failed to update project fields";
    try {
      const err = await response.json();
      if (err?.detail) msg = err.detail;
    } catch {}
    throw new Error(msg);
  }
  return response.json();
};

export async function fetchDashboardProjects() {
  const headers = await getAuthHeader();
  const res = await fetch(`${API_BASE_URL}/projects/dashboard/`, {
    headers: headers,
  });
  if (!res.ok) {
    throw new Error('Failed to fetch dashboard projects.');
  }
  return res.json();
}

/**
 * Fetches all detailed information for a single project.
 * @param {string} projectId - The ID of the project to fetch.
 */
export async function fetchProjectDetails(projectId) {
  if (!projectId) return null; 

  const res = await fetch(`${API_BASE_URL}/projects/${projectId}/details`, {
    cache: "no-store",
    headers: getAuthHeader(),
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch details for project ${projectId}`);
  }
  return res.json();
}