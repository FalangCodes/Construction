// frontend-app/src/lib/api/workflows.js
"use server";
import { cookies } from 'next/headers';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

async function getAuthHeader() {
  const cookieStore = await cookies();
  const token = cookieStore.get('authToken')?.value;
  return token ? { 
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  } : {
    'Content-Type': 'application/json'
  };
}

export async function fetchProjectWorkflows(project_name) {
  if (!project_name) return []; 
  
  const headers = await getAuthHeader();
  const res = await fetch(`${API_BASE_URL}/workflows/project-workflows/${project_name}/`, {
    cache: "no-store",
    headers: headers,
  });
  if (!res.ok) throw new Error("Failed to fetch project workflows");
  return res.json();
}

