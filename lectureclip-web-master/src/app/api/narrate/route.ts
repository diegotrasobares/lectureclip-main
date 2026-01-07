import { NextRequest, NextResponse } from "next/server";
import { auth0 } from "@/lib/auth0";
import { cookies } from "next/headers";
//Endpoint to create narration for a job
export async function POST(request: NextRequest) {
  try {
    const session = await auth0.getSession(request);
    let userId = session?.user?.sub;

    // If no Auth0 session, get userId from cookies (no registered user)
    if (!userId) {
      const cookieStore = await cookies();
      userId = cookieStore.get("lectureclip_user_id")?.value;
    }

    const body = await request.json();
    const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000";
    
    const response = await fetch(`${API_BASE}/jobs/${body.jobId}/narrate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // Forward cookies to backend HERE
        "cookie": request.headers.get("cookie") || "",
      },
      body: JSON.stringify({
        ...body,
      }),
      credentials: "include",
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[narrate API] FastAPI error: ${response.status}`, errorText);
      return NextResponse.json(
        { error: "Failed to create narration" },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("[narrate API] Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

