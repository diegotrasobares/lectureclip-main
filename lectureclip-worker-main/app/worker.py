import os
import sys
import json
import time
import tempfile
import boto3
from pathlib import Path

# Load .env from project root (for local development)
try:
    from dotenv import load_dotenv
    env_path = Path(__file__).parent.parent / '.env'
    if env_path.exists():
        load_dotenv(env_path)
except ImportError:
    print("dotenv not installed, skipping .env load")
    pass

from processors import text, audio, video, narration
from supabase_client import supabase
from utils.s3_utils import upload_result_to_s3, upload_error_to_s3, generate_presigned_url
from datetime import datetime, timezone

AWS_REGION    = os.getenv("AWS_REGION", "eu-west-1")
S3_BUCKET     = os.getenv("S3_BUCKET", "lectureclip-uploads-prod")
QUEUE_JOBS_URL = os.getenv("QUEUE_JOBS_URL")
LOCAL_MODE    = os.getenv("LOCAL_MODE", "").lower() in ("true", "1", "yes", "local", "testing")

s3  = boto3.client("s3",  region_name=AWS_REGION)

# Initialize SQS client for local mode
if LOCAL_MODE:
    sqs = boto3.client("sqs", region_name=AWS_REGION)


def persist_job_status(job_id: str, data: dict) -> None:
    tmp = os.path.join(tempfile.gettempdir(), f"{job_id}.json")
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    s3.upload_file(tmp, S3_BUCKET, f"jobs/{job_id}.json",
                   ExtraArgs={"ContentType": "application/json"})


def _process_by_type(file_type: str, file_key: str, orig_name: str, user_id: str, job_id: str, language_code: str = "es") -> dict:
    if file_type in {"pdf", "docx", "txt"}:
        result = text.process_text(file_key, file_type, orig_name, user_id, language_code)
        result["_type"] = "text"
    elif file_type in {"mp3", "wav", "ogg"}:
        result = audio.process_audio(file_key, file_type, orig_name, user_id, language_code)
        result["_type"] = "audio"
    elif file_type in {"mp4", "mkv", "mov"}:
        result = video.process_video(file_key, file_type, job_id, orig_name, user_id, language_code)
        result["_type"] = "video"
    else:
        raise ValueError(f"Unsupported file type: {file_type}")
    
    return result


def _update_supabase_success(job_id: str, output_key: str, result_dict: dict) -> None:
    title = result_dict.get("main_title", "Untitled")
    
    summary_preview = ""
    if "summary" in result_dict:
        if isinstance(result_dict["summary"], str):
            summary_preview = result_dict["summary"][:250]
        elif isinstance(result_dict["summary"], list):
            summary_preview = " ".join([
                p.get("paragraph_text", "") if isinstance(p, dict) else str(p)
                for p in result_dict["summary"]
            ])[:250]
    
    update_dict = {
        "status": "done",
        "s3_output_key": output_key,
        "title": title,
        "summary_preview": summary_preview,
        "detected_language": result_dict.get("language"),
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    
    supabase.table("files").update(update_dict).eq("job_id", job_id).execute()


def process_one_message(msg: dict) -> None:
    body = json.loads(msg["Body"])
    job_id = body.get("jobId")
    file_key = body.get("fileKey")
    file_type = (body.get("fileType") or "").lower()
    orig_name = body.get("original_file_name")
    user_id = body.get("userId")
    language_code = body.get("languageCode", "es")
    source_type = body.get("source_type", "upload")
    voice = body.get("voice")
    
    print(f"[WORKER] Starting job processing")
    print(f"[WORKER] Job ID: {job_id}")
    print(f"[WORKER] File Key: {file_key}")
    print(f"[WORKER] File Type: {file_type}")
    print(f"[WORKER] Original Name: {orig_name}")
    print(f"[WORKER] User ID: {user_id}")
    print(f"[WORKER] Language Code: {language_code}")
    print(f"[WORKER] Source Type: {source_type}")
    print(f"[WORKER] Voice: {voice}")
    
    try:
        # Update Supabase status to 'processing'
        if job_id:
            print(f"[WORKER] Updating Supabase status to 'processing'...")
            supabase.table("files").update({
                "status": "processing",
                "updated_at": datetime.now(timezone.utc).isoformat(),
            }).eq("job_id", job_id).execute()

        if source_type == "narration":
            print(f"[WORKER] Processing narration...")
            narration_key, podcast_text = narration.process_narration(
                {
                    "summaryText": body.get("summaryText", ""),
                    "instructions": body.get("instructions", ""),
                    "voice": voice,
                    "language": language_code,
                },
                job_id,
            )
            result_dict = {
                "main_title": body.get("original_file_name", "Podcast"),
                "summary": podcast_text,
                "_type": "mp3",
            }
            output_key = narration_key
        else:
            print(f"[WORKER] Processing file type: {file_type}...")
            result_dict = _process_by_type(file_type, file_key, orig_name, user_id, job_id, language_code)
            
            result_type = result_dict.get("_type")
            del result_dict["_type"]
            
            print(f"[WORKER] Uploading results to S3...")
            output_key = upload_result_to_s3(result_dict, file_key, suffix=f"_{result_type}")
            print(f"[WORKER] Uploaded to S3: {output_key}")
        print(f"[WORKER] Updating Supabase with final results...")
        _update_supabase_success(job_id, output_key, result_dict)
        print(f"[WORKER] Supabase updated\n")

        presigned_url = generate_presigned_url(output_key)
        result_response = {
            "jobId": job_id,
            "status": "done",
            "outputKey": output_key,
            "downloadUrl": presigned_url,
            "audioUrl": presigned_url if source_type == "narration" else None,
        }
        persist_job_status(job_id, result_response)

    except Exception as e:
        supabase.table("files").update({
            "status": "error",
            "error_message": str(e),
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }).eq("job_id", job_id).execute()
        
        raise


def main() -> None:

    print(f"[WORKER] Environment:")
    print(f"[WORKER]   AWS_REGION: {os.getenv('AWS_REGION', 'eu-west-1')}")
    print(f"[WORKER]   S3_BUCKET: {os.getenv('S3_BUCKET', 'lectureclip-uploads-prod')}")
    print(f"[WORKER]   LOCAL_MODE: {LOCAL_MODE}")

    
    # Local mode
    if LOCAL_MODE:
        print(f"[WORKER] Starting LOCAL MODE - listening to SQS queue...")
        print(f"[WORKER] Queue URL: {QUEUE_JOBS_URL}\n")
        
        if not QUEUE_JOBS_URL:
            print(f"[WORKER] ERROR: QUEUE_JOBS_URL not set")
            sys.exit(1)
        
        listen_to_sqs_queue()
        return
    
    # This is for deployment mode, when I upload it to AWS
    try:
        job_id = os.getenv("JOB_ID")
        user_id = os.getenv("USER_ID")
        file_type = (os.getenv("FILE_TYPE") or "").lower()
        orig_name = os.getenv("FILE_NAME")
        file_key = os.getenv("FILE_KEY")
        language_code = os.getenv("LANGUAGE_CODE", "es")
        source_type = os.getenv("SOURCE_TYPE", "upload")
        
        # Narration-specific env vars
        summary_text = os.getenv("SUMMARY_TEXT", "")
        instructions = os.getenv("INSTRUCTIONS", "")
        voice = os.getenv("VOICE")
        source_job_id = os.getenv("SOURCE_JOB_ID", "")
        
        print(f"[WORKER] Job environment variables:")
        print(f"[WORKER]   JOB_ID: {job_id}")
        print(f"[WORKER]   FILE_TYPE: {file_type}")
        print(f"[WORKER]   FILE_KEY: {file_key}")
        print(f"[WORKER]   FILE_NAME: {orig_name}")
        print(f"[WORKER]   SOURCE_TYPE: {source_type}")

        
        if not job_id or not file_key:
            print(f"[WORKER] ERROR: Missing required env vars")
            print(f"[WORKER]  job_id={job_id}, file_key={file_key}")
            sys.exit(1)
        
        print(f"[WORKER] All required variables present\n")
        
        body_dict = {
            "jobId": job_id,
            "userId": user_id,
            "fileKey": file_key,
            "fileType": file_type,
            "original_file_name": orig_name,
            "languageCode": language_code,
            "source_type": source_type,
        }
        
        if source_type == "narration":
            body_dict["summaryText"] = summary_text
            body_dict["instructions"] = instructions
            body_dict["voice"] = voice
            body_dict["sourceJobId"] = source_job_id
        
        msg = {
            "Body": json.dumps(body_dict)
        }
        
        process_one_message(msg)
        print(f"\n[WORKER] Job {job_id} completed successfully!!")
        sys.exit(0)
        
    except Exception as e:
        print(f"\n[WORKER] FATAL ERROR")
        print(f"[WORKER] {str(e)}\n")
        sys.exit(1)


def listen_to_sqs_queue() -> None:
    print(f"[WORKER] Waiting for messages from SQS queue...")
    
    message_count = 0
    
    try:
        while True:
            try:
                response = sqs.receive_message(
                    QueueUrl=QUEUE_JOBS_URL,
                    MaxNumberOfMessages=1,
                    WaitTimeSeconds=20
                )
                
                messages = response.get('Messages', [])
                
                if not messages:
                    print(f"[WORKER] No messages received (long poll timeout)...")
                    continue
                
                # Process each message
                for msg in messages:
                    message_count += 1
                    msg_id = msg.get('MessageId', 'unknown')
                    receipt_handle = msg.get('ReceiptHandle')
                    
                    print(f"\n{'='*60}")
                    print(f"[WORKER] Message #{message_count}")
                    print(f"[WORKER] Message ID: {msg_id}")
                    print(f"{'='*60}\n")
                    
                    try:
                        process_one_message(msg)
                        
                        # Delete message from queue after successful processing
                        sqs.delete_message(
                            QueueUrl=QUEUE_JOBS_URL,
                            ReceiptHandle=receipt_handle
                        )
                        print(f"[WORKER] Message deleted from queue!\n")
                        
                    except Exception as e:
                        print(f"\n[WORKER] Error processing message: {str(e)}")
                        #mark message as failed in DB but do not delete from queue
                        
                        
            except KeyboardInterrupt:
                raise
            except Exception as e:
                print(f"[WORKER] Error receiving messages: {str(e)}")
                print(f"[WORKER] Retrying in 5 seconds...\n")
                time.sleep(5)
                
    except KeyboardInterrupt:
        print(f"\n\n[WORKER] Shutdown signal received")
        print(f"[WORKER] Processed {message_count} messages total")
        print(f"[WORKER] Exiting...\n")
        sys.exit(0)


if __name__ == "__main__":
    main()
