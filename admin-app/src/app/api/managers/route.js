import { NextResponse } from 'next/server';
// Note: fetchManagers comes from the projects library
import { fetchManagers } from '@/lib/api/projects'; 

export async function GET() {
    try {
        const managers = await fetchManagers();
        return NextResponse.json(managers);
    } catch (error) {
        return NextResponse.json({ message: error.message || "An internal server error occurred." }, { status: 500 });
    }
}