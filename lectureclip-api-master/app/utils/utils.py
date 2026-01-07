def clean_ai_response(response: str) -> str:
    cleaned = response.strip()
    
    patterns_to_remove = [
        "```json\n",
        "```json",
        "```\n",
        "```",
        "json\n",
    ]
    
    for pattern in patterns_to_remove:
        if cleaned.startswith(pattern):
            cleaned = cleaned[len(pattern):]
            break
    
    if cleaned.endswith("```"):
        cleaned = cleaned[:-3]
    
    return cleaned.strip()
import json
import boto3

import os

s3 = boto3.client("s3")
S3_BUCKET = os.getenv("S3_BUCKET", "lectureclip-uploads-prod")

def save_log(prompt: str, response: str, job_id: str) -> None:
    log_entry = {
        "prompt": prompt,
        "response": response,
        "job_id": job_id
    }
    log_file = f"logs/{job_id}.json"
    formatted_json = json.dumps(log_entry, indent=2, ensure_ascii=False)
    s3.put_object(Bucket=S3_BUCKET, Key=log_file, Body=formatted_json)
