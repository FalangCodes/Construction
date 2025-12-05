"use server";
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

async function getAuthHeader() {
  const cookieStore = await cookies();
  const token = cookieStore.get('authToken')?.value;
  return token ? { Authorization: `Bearer ${token}` } : {};
}


export async function fetchManagers() {
  const res = await fetch(`${API_BASE_URL}/site-managers`, { cache: "no-store" });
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