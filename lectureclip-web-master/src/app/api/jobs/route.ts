import { NextRequest } from "next/server";
import { auth0 } from "@/lib/auth0";
// Endpoint to create a new job
export async function POST(req: NextRequest) {
  if (!req.body) {
    return new Response(JSON.stringify({ error: "Missing request body" }), { status: 400 });
  }

  const body = await req.json();
  const { fileKey, fileType, original_file_name, languageCode, userId: bodyUserId } = body;
  
  let userId = bodyUserId || null;
  if (!userId) {
    const session = await auth0.getSession();
    userId = session?.user?.sub;
  }
  
  if (!userId) {
    return new Response(JSON.stringify({ error: "User not authenticated" }), { status: 401 });
  }
  
  if (!fileKey || !fileType) {
    return new Response(JSON.stringify({ error: "Missing fileKey or fileType" }), { status: 400 });
  }
  const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000";
  const backendRes = await fetch(`${API_BASE}/jobs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ 
      fileKey, 
      fileType, 
      original_file_name, 
      languageCode, 
      userId,
    }),
  });
  
  const data = await backendRes.text();
  return new Response(data, {
    status: backendRes.status,
    headers: { "Content-Type": "application/json" },
  });
}

export const runtime = 'nodejs';
