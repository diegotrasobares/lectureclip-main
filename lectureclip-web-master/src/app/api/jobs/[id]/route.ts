import { NextRequest, NextResponse } from "next/server";
// Endpoint to get job details by ID
const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  const backendRes = await fetch(`${API_BASE}/jobs/${id}`);
  const data = await backendRes.text();

  return new Response(data, {
    status: backendRes.status,
    headers: {
      "Content-Type":
        backendRes.headers.get("content-type") ?? "application/json",
    },
  });
}
