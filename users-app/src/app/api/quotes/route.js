import { NextResponse } from 'next/server';
import { fetchQuotes } from '@/lib/api/quotes';

export async function GET() {
    try {
        const quotes = await fetchQuotes();
        return NextResponse.json(quotes);
    } catch (error) {
        // Ensure a proper error response is sent
        return NextResponse.json({ message: error.message || "An internal server error occurred." }, { status: 500 });
    }
}