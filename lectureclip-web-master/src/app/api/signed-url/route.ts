import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const key = request.nextUrl.searchParams.get("key");
  const jobId = request.nextUrl.searchParams.get("jobId");

  if (!key) {
    return NextResponse.json({ error: "Missing key parameter" }, { status: 400 });
  }

  try {
    const apiBase = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8080";
    const params = new URLSearchParams({ key });
    if (jobId) params.append("jobId", jobId);

    const response = await fetch(`${apiBase}/api/presigned-url?${params}`, {
      method: "GET",
      credentials: "include",
    });
    if (!response.ok) {
      throw new Error(`Failed to get presigned URL: ${response.status}`);
    }

    const data = await response.json();
    console.log("Presigned URL data:", data);
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error getting presigned URL:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to get presigned URL" },
      { status: 500 }
    );
  }
}
