import { NextResponse } from 'next/server';
import { createProject } from '@/lib/api/projects';

export async function POST(request) {
    try {
        const projectData = await request.json();
        const newProject = await createProject(projectData);
        return NextResponse.json(newProject);
    } catch (error) {
        return NextResponse.json({ message: error.message }, { status: 500 });
    }
}