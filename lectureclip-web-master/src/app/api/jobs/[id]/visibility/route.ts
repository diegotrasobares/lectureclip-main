import { NextRequest, NextResponse } from "next/server";
//endpoint to update job visibility
const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { public: isPublic, userId } = await request.json();
    const jobId = (await context.params).id;

    const response = await fetch(
      `${API_BASE}/jobs/${jobId}/visibility`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "cookie": request.headers.get("cookie") || "",
        },
        body: JSON.stringify({
          public: isPublic,
          userId,
        }),
        credentials: "include",
      }
    );
    console.log("Update visibility response status:", response.status);
    if (!response.ok || response.status ) {
      const error = await response.json().catch(() => ({}));
      return NextResponse.json(
        { detail: error.detail || "Failed to update visibility" },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error updating visibility:", error);
    return NextResponse.json(
      { detail: "Internal server error" },
      { status: 500 }
    );
  }
}