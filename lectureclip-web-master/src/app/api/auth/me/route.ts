import { NextRequest, NextResponse } from "next/server";
import { auth0 } from "@/lib/auth0";


export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 200,
  });
}

export async function GET(request: NextRequest) {
  try {
    const session = await auth0.getSession(request);

    if (!session || !session.user) {
      return NextResponse.json(
        { error: "Not authenticated" },
        { 
          status: 401
        }
      );
    }

    return NextResponse.json(
      {
        user: {
          sub: session.user.sub,
          name: session.user.name,
          email: session.user.email,
          picture: session.user.picture,
        },
      },
    );
  } catch (error) {
    console.error("Error fetching user session:", error);
    return NextResponse.json(
      { error: "Failed to fetch user session" },
      { 
        status: 500,
      }
    );
  }
}
