import { NextRequest, NextResponse } from "next/server";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000";

export async function POST(request: NextRequest) {
  try {
    const backendRes = await fetch(`${API_BASE}/api/auth/anonymous`, {
      method: "POST",
    });

    const data = await backendRes.json();

    const response = NextResponse.json(data);
    //Getting the cookie from the backend 
    const setCookieHeader = backendRes.headers.get("set-cookie");
    if (setCookieHeader) {
      response.headers.set("set-cookie", setCookieHeader);
    }

    return response;
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to create anonymous user" },
      { status: 500 }
    );
  }
}
