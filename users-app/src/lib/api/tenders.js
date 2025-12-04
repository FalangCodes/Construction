// users-app/src/lib/api/tenders.js
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

export async function fetchActiveTenders() {
  // No Auth Header needed - this is public!
  const res = await fetch(`${API_BASE_URL}/public/tenders/active`, {
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error("Failed to fetch tenders");
  }

  return res.json();
}