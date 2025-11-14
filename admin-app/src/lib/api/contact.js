"use server";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

export async function submitContactForm(formData) {
    const res = await fetch(`${API_BASE_URL}/contact/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData),
    });

    if (!res.ok) {
        const errorBody = await res.json();
        throw new Error(errorBody.message || "Failed to send message.");
    }

    return res.json();
}