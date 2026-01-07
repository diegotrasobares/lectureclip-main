import { NextRequest, NextResponse } from "next/server";
import { auth0 } from "@/lib/auth0";
// Endpoint to refresh the flashcards questions
const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000";

export async function POST(request: NextRequest) {
  try {
    const session = await auth0.getSession(request);
    const { jobId, userId } = await request.json();
    const response = await fetch(`${API_BASE}/jobs/${jobId}/regenerate-flashcards`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: userId,
      }),
    });
    const data = await response.json();
    console.log("regenerated flashcards response:", data);
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ flashcards: [] });
  }
}
