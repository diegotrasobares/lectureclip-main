import os
import uuid
import json
import boto3
from datetime import datetime, timezone
from fastapi import HTTPException
from app.supabase_client import supabase

AWS_REGION = os.getenv("AWS_REGION", "eu-west-1")
S3_BUCKET = os.getenv("S3_BUCKET", "lectureclip-uploads-prod")
QUEUE_JOBS = os.getenv("QUEUE_JOBS", "lectureclip-jobs")

sqs = boto3.client("sqs", region_name=AWS_REGION)
jobs_url = sqs.get_queue_url(QueueName=QUEUE_JOBS)["QueueUrl"]


def create_narration_job(job_id: str, body: dict) -> dict:
    narration_job_id = str(uuid.uuid4())
    user_id = body.get("userId")
    
    if user_id:
        try:
            narration_record = {
                "job_id": narration_job_id,
                "detected_language": body.get("languageCode"),
                "source_job": job_id,
                "original_file_name": body.get("original_file_name", "Narration"),
                "source_type": "narration",
                "file_type": "mp3",
                "s3_input_key": f"narrations/{narration_job_id}.txt",
                "status": "queued",
                "user_id": user_id,
                "created_at": datetime.now(timezone.utc).isoformat(),
            }
            
            supabase.table("files").insert(narration_record).execute()
        except Exception as e:
            print(f"[NARRATE] Error creating narration record: {str(e)}")
            raise HTTPException(status_code=500, detail="Error creating narration record")
    
    message = {
        "jobId": narration_job_id,
        "fileKey": f"narrations/{narration_job_id}.txt", 
        "fileType": "mp3",
        "original_file_name": body.get("original_file_name", "Narration"),
        "languageCode": body.get("languageCode", "es"),
        "source_type": "narration",
        "sourceJobId": job_id,  
        "summaryText": body.get("summaryText", ""), 
        "instructions": body.get("instructions", ""),
        "voice": body.get("voice", "fenrir"),
    }
    sqs.send_message(QueueUrl=jobs_url, MessageBody=json.dumps(message))
    return {"jobId": narration_job_id, "status": "queued"}
