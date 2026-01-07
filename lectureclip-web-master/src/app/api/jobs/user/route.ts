import { auth0 } from "@/lib/auth0";
import { NextResponse } from "next/server";
// Endpoint to get all jobs for the authenticated user
export async function GET() {
  try {
    const session = await auth0.getSession();
    
    if (!session?.user?.sub) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.sub;
    const response = await fetch(`http://localhost:8000/jobs/user/${userId}`);
    
    if (!response.ok) {
      return NextResponse.json({ error: "Failed to fetch jobs" }, { status: response.status });
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error fetching user jobs:", error);
    return NextResponse.json({ error: "Failed to fetch jobs" }, { status: 500 });
  }
}

export const runtime = 'nodejs';
