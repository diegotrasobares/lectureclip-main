import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
// Endpoint to get existing narration for a job from Supabase
// ONNLY CURRENTLY WORKS FOR AUTHENTICATED USERS (As their files are saved in the database)
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_KEY!;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error("Missing Supabase environment variables");
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

export async function GET(request: NextRequest) {
  try {
    const jobId = request.nextUrl.searchParams.get("jobId");

    if (!jobId) {
      return NextResponse.json(
        { error: "Missing jobId parameter" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("files")
      .select("s3_output_key")
      .eq("source_job", jobId)
      .eq("source_type", "narration")
      .order("created_at", { ascending: false })
      .limit(1);

    if (error) {
      console.error("Supabase error:", error);
      return NextResponse.json(
        { error: "Failed to fetch narration" },
        { status: 500 }
      );
    }

    if (!data || data.length === 0) {
      return NextResponse.json({
        narrationUrl: null,
        found: false,
      });
    }

    const s3Key = data[0].s3_output_key;
    if (!s3Key) {
      return NextResponse.json({
        narrationUrl: null,
        found: false,
      });
    }

    const apiBase = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000";
    const audioUrl = `${apiBase}/api/file?key=${encodeURIComponent(s3Key)}`;

    return NextResponse.json({
      narrationUrl: audioUrl,
      found: true,
      s3Key,
    });
  } catch (error) {
    console.error("Error in GET /api/narrations/existing:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
