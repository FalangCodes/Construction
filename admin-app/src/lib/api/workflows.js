// frontend-app/src/lib/api/workflows.js
"use server";
import { cookies } from 'next/headers';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

async function getAuthHeader() {
    const cookieStore = await cookies(); // 2. Await cookies()
    const token = cookieStore.get('adminAuthToken')?.value;
  return token ? { 
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  } : {
    'Content-Type': 'application/json'
  };
}

export async function fetchProjectWorkflows(projectId) {
  if (!projectId) return []; 
  const headers = await getAuthHeader();
  const res = await fetch(`${API_BASE_URL}/workflows/project-workflows/${projectId}/`, {
    cache: "no-store",
    headers: headers,
  });
  if (!res.ok) throw new Error("Failed to fetch project workflows");
  return res.json();
}

export const getWorkflows = async () => {
    
    const headers = await getAuthHeader();
    const response = await fetch(`${API_BASE_URL}/workflows/`, {
        method: 'GET',
        headers: headers,
    });
    if (!response.ok) {
        throw new Error('Failed to fetch workflows.');
    }
    return response.json();
};

export const createWorkflow = async (data) => {
    const headers = await getAuthHeader();
    const response = await fetch(`${API_BASE_URL}/workflows/`, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(data),
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to create workflow.');
    }
    return response.json();
};

export const updateWorkflow = async (workflowId, data) => {
    const headers = await getAuthHeader();
    const response = await fetch(`${API_BASE_URL}/workflows/${workflowId}`, {
        method: 'PUT',
        headers: headers,
        body: JSON.stringify(data),
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to update workflow.');
    }
    return response.json();
};

export const deleteWorkflow = async (workflowId) => {
    const response = await fetch(`${API_BASE_URL}/workflows/${workflowId}`, {
        method: 'DELETE',
        headers: getAuthHeader(),
    });
    // 204 No Content is a success status for delete operations
    if (response.status !== 204 && !response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to delete workflow.');
    }
    return; // No content to return on success
};
