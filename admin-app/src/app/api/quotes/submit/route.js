import { NextResponse } from 'next/server';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

export async function POST(request) {
    try {
        const formData = await request.json();

        // Forward the data to the Django backend
        const res = await fetch(`${API_BASE_URL}/quotes/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData),
        });

        if (!res.ok) {
            // If the backend returned an error, pass it along
            const errorBody = await res.json();
            throw new Error(errorBody.detail || "Failed to submit quote to backend.");
        }

        const data = await res.json();
        return NextResponse.json(data);

    } catch (error) {
        // Return a generic error if anything goes wrong
        return NextResponse.json({ message: error.message }, { status: 500 });
    }
}