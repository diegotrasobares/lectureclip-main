import { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const inferContentType = (key: string) => {
  const lower = key.toLowerCase();
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".docx"))
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  if (lower.endsWith(".txt")) return "text/plain; charset=utf-8";
  return "application/octet-stream";
};

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const key = searchParams.get("key");
  if (!key) return new Response("Missing key", { status: 400 });
  const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000";
  const backendUrl = `${API_BASE}/api/file?key=${encodeURIComponent(key)}`;

  // We forward the Range header if present (for streaming mainly)
  const range = req.headers.get("range") || undefined;
  const fileRes = await fetch(backendUrl, {
    headers: range ? { range } : {},
    cache: "no-store",
  });

  if (!fileRes.ok && fileRes.status !== 206) {
    return new Response("File not found", { status: 404 });
  }


  const headers = new Headers();
  const allow = [
    "content-type",
    "content-length",
    "accept-ranges",
    "content-range",
    "last-modified",
    "etag",
    "cache-control",
  ];

  fileRes.headers.forEach((value, name) => {
    if (allow.includes(name.toLowerCase())) headers.set(name, value);
  });


  if (!headers.get("content-type")) {
    headers.set("content-type", inferContentType(key));
  }

  // Force INLINE (avoids automatic download for documents)
  const filename = key.split("/").pop() || "file";
  headers.set("content-disposition", `inline; filename="${filename}"`);

  if (!headers.get("accept-ranges")) headers.set("accept-ranges", "bytes");

  headers.set("access-control-allow-origin", "*");
  headers.set(
    "access-control-expose-headers",
    "Accept-Ranges, Content-Range, Content-Length, Content-Type, Content-Disposition"
  );

 // Allow embedding in iframes (for the preview)
  headers.delete("x-frame-options");
  return new Response(fileRes.body, {
    status: fileRes.status,
    headers,
  });
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const key = searchParams.get("key");
  if (!key) return new Response("Missing key", { status: 400 });

  const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000";
  const backendUrl = `${API_BASE}/api/file?key=${encodeURIComponent(key)}`;

  const deleteRes = await fetch(backendUrl, {
    method: "DELETE",
    cache: "no-store",
  });

  if (!deleteRes.ok) {
    return new Response("Failed to delete file", { status: deleteRes.status });
  }

  return new Response(JSON.stringify({ success: true }), {
    status: 200,
    headers: {
      "content-type": "application/json",
      "access-control-allow-origin": "*",
    },
  });
}
