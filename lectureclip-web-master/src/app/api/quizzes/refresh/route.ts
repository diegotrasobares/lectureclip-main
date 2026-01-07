import { NextRequest, NextResponse } from "next/server";
import { auth0 } from "@/lib/auth0";
// Endpoint to refresh the quizzes questions (similar to the flashcards refresh)
const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000";

export async function POST(request: NextRequest) {
  try {
    const session = await auth0.getSession(request);
    const { jobId, userId } = await request.json();

    const response = await fetch(`${API_BASE}/jobs/${jobId}/regenerate-quizzes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: userId,
      }),
    });
    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ quizzes: [] });
  }
}
