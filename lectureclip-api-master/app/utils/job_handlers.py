import os
import uuid
import json
import boto3
from datetime import datetime, timezone
from pydantic import BaseModel
from fastapi import HTTPException
from app.supabase_client import supabase
from app.utils.s3_utils import generate_presigned_url

AWS_REGION = os.getenv("AWS_REGION", "eu-west-1")
S3_BUCKET = os.getenv("S3_BUCKET", "lectureclip-uploads-prod")
QUEUE_JOBS = os.getenv("QUEUE_JOBS", "lectureclip-jobs")

sqs = boto3.client("sqs", region_name=AWS_REGION)
s3 = boto3.client("s3", region_name=AWS_REGION)
jobs_url = sqs.get_queue_url(QueueName=QUEUE_JOBS)["QueueUrl"]
results_url = sqs.get_queue_url(QueueName=os.getenv("QUEUE_RESULTS", "lectureclip-results"))["QueueUrl"]


class JobRequest(BaseModel):
    fileKey: str
    fileType: str
    original_file_name: str
    languageCode: str = "es"
    userId: str
    sourceType: str | None = "upload"


def create_job(request: JobRequest) -> dict:
    try:
        job_id = str(uuid.uuid4())
        request.original_file_name = request.original_file_name.strip().replace("..", "").replace("/", "")
        print(f"Inserting to supabase job record for job ID: {job_id} with file key: {request.fileKey}")
        file_record = {
            "job_id": job_id,
            "original_file_name": request.original_file_name,
            "source_type": request.sourceType or "upload",
            "file_type": request.fileType,
            "s3_input_key": request.fileKey,
            "status": "queued",
            "user_id": request.userId,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        
        supabase.table("files").insert(file_record).execute()

        message = {
            "jobId": job_id,
            "fileKey": request.fileKey,
            "fileType": request.fileType,
            "original_file_name": request.original_file_name,
            "languageCode": request.languageCode,
        }

        sqs.send_message(
            QueueUrl=jobs_url,
            MessageBody=json.dumps(message)
        )

        return {"jobId": job_id, "status": "queued"}
    except Exception as e:
        print(f"Error creating job: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


def get_job_status(job_id: str) -> dict:
    messages = sqs.receive_message(
        QueueUrl=results_url,
        MaxNumberOfMessages=10,
        WaitTimeSeconds=1
    )
    
    if "Messages" in messages:
        for msg in messages["Messages"]:
            body = json.loads(msg["Body"])
            if body["jobId"] == job_id:
                sqs.delete_message(
                    QueueUrl=results_url,
                    ReceiptHandle=msg["ReceiptHandle"]
                )
                output_key = body.get("outputKey", "")
                if "_error.json" in output_key or output_key.startswith("errors/"):
                    try:
                        import urllib.request
                        download_url = body.get("downloadUrl", "")
                        if download_url:
                            with urllib.request.urlopen(download_url) as response:
                                error_data = json.loads(response.read().decode())
                            return {
                                "jobId": job_id,
                                "status": "error",
                                "error": error_data.get("message", error_data.get("error", "Error desconocido")),
                                "details": error_data
                            }
                    except Exception:
                        return {
                            "jobId": job_id,
                            "status": "error",
                            "error": "Error al procesar el archivo"
                        }
                
                if output_key:
                    body["downloadUrl"] = generate_presigned_url(output_key)
                    body["audioUrl"] = generate_presigned_url(output_key)
                
                return body

    job_status_key = f"jobs/{job_id}.json"
    try:
        job_status_obj = s3.get_object(Bucket=S3_BUCKET, Key=job_status_key)
        job_status_data = json.loads(job_status_obj["Body"].read().decode())
        
        output_key = job_status_data.get("outputKey", "")
        if output_key:
            job_status_data["downloadUrl"] = generate_presigned_url(output_key)
            job_status_data["audioUrl"] = generate_presigned_url(output_key)
        
        return job_status_data
    except Exception:
        pass
    
    return {"status": "pending"}


def get_user_jobs(user_id: str) -> dict:
    try:
        result = supabase.table("files").select("*").eq("user_id", user_id).order("created_at", desc=True).execute()
        jobs = result.data or []
        
        for job in jobs:
            if job.get("s3_output_key"):
                job["downloadUrl"] = generate_presigned_url(job["s3_output_key"])
        
        return {"userId": user_id, "jobs": jobs}
    except Exception as e:
        print(f"Error getting user jobs: {str(e)}")
        return {"userId": user_id, "jobs": [], "error": str(e)}
