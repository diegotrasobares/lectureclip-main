import { NextResponse } from "next/server";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "crypto";

const s3 = new S3Client({
  region: process.env.AWS_REGION!,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});
export async function POST(req: Request) {
  const { contentType, fileName } = await req.json(); 
  console.log("Received fileName:", fileName, "and contentType:", contentType);
  const ext = fileName.split(".").pop()?.toLowerCase();
  const key = `uploads/${randomUUID()}.${ext}`; 

  const command = new PutObjectCommand({
    Bucket: process.env.AWS_BUCKET!,
    Key: key,
    ContentType: contentType,
  });

  const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 36000 });

  return NextResponse.json({ uploadUrl, fileKey: key });
}
