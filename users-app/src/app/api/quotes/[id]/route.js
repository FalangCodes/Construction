import { NextResponse } from 'next/server';
import { updateQuoteStatus } from '@/lib/api/quotes';

export async function PATCH(request, { params }) {
    try {
        const { id } = params;
        const { status } = await request.json();
        
        if (!id || !status) {
            return NextResponse.json({ message: "Missing quote ID or status." }, { status: 400 });
        }

        const updatedQuote = await updateQuoteStatus(id, status);
        return NextResponse.json(updatedQuote);

    } catch (error) {
        return NextResponse.json({ message: error.message }, { status: 500 });
    }
}