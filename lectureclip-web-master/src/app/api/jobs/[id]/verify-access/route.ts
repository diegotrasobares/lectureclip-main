
// Endpoint to verify access to a job
const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  try {
    const body = await request.json();
    const response = await fetch(
      `${API_BASE}/jobs/${id}/verify-access`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // Forward cookies from client HEREE
          "cookie": request.headers.get("cookie") || "",
        },
        body: JSON.stringify(body),
        credentials: "include",
      }
    );

    const data = await response.json();
    console.log("Verify access response data:", response.status, data);
    return Response.json(data, {
      status: response.status,
      headers: {
        ...(response.headers.get("set-cookie") && {
          "set-cookie": response.headers.get("set-cookie") || "",
        }),
      },
    });
  } catch (error) {
    console.error("Error verifying access:", error);
    return Response.json(
      { detail: "Error verifying access" },
      { status: 500 }
    );
  }
}

