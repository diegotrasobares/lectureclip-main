import os
import json
import urllib.request
import boto3
from fastapi import Response
from app.utils.google_ai_client import GoogleAiClient
from app.utils.utils import clean_ai_response

AWS_REGION = os.getenv("AWS_REGION", "eu-west-1")
S3_BUCKET = os.getenv("S3_BUCKET", "lectureclip-uploads-prod")

s3 = boto3.client("s3", region_name=AWS_REGION)


def extract_text_from_result(job_result: dict) -> str:
    original_text = job_result.get("original_text", "")
    
    if original_text:
        return original_text
    
    transcript = job_result.get("transcript", [])
    if isinstance(transcript, list) and len(transcript) > 0:
        combined_text = " ".join([seg.get("text", "") for seg in transcript if isinstance(seg, dict)])
        return combined_text.strip()
    
    return ""


def regenerate_flashcards(job_id: str, identifier: str | None = None) -> dict:
    try:
        ai = GoogleAiClient()
        
        try:
            obj = s3.get_object(Bucket=S3_BUCKET, Key=f"jobs/{job_id}.json")
            job_data = json.loads(obj["Body"].read().decode())
        except:
            return {"flashcards": []}
        
        download_url = job_data.get("downloadUrl", "")
        if not download_url:
            return {"flashcards": []}
        
        with urllib.request.urlopen(download_url) as response:
            job_result = json.loads(response.read().decode())

        original_text = extract_text_from_result(job_result)
        if not original_text:
            return {"flashcards": []}
        
        existing_flashcards = job_result.get("flashcards", [])

        prompt = f"""Return ONLY valid JSON (no markdown):
{{"flashcards": [{{"question": "...", "answer": "..."}}, ...]}}
Avoid duplicates with existing flashcards: {json.dumps(existing_flashcards)}
Create 5-8 NEW flashcard questions about:
{original_text}
"""
        
        response = ai.call(prompt, type="pro", temperature=0.5)
        response = clean_ai_response(response)
        data = json.loads(response)
        return data
    except Exception as e:
        print(f"Error regenerating flashcards: {e}")
        return {"flashcards": []}


def regenerate_quizzes(job_id: str, identifier: str | None = None) -> dict:
    try:
        ai = GoogleAiClient()
        
        try:
            obj = s3.get_object(Bucket=S3_BUCKET, Key=f"jobs/{job_id}.json")
            job_data = json.loads(obj["Body"].read().decode())
        except:
            return {"quizzes": []}
        
        download_url = job_data.get("downloadUrl", "")
        if not download_url:
            return {"quizzes": []}
        
        with urllib.request.urlopen(download_url) as response:
            job_result = json.loads(response.read().decode())
        
        print(f"Job result for quizzes regeneration: {job_result}")
        original_text = extract_text_from_result(job_result)
        if not original_text:
            return {"quizzes": []}
        
        prompt = f"""Return ONLY valid JSON (no markdown):
{{"quizzes": [{{"question": "...", "options": ["A", "B", "C", "D"], "correct": 0}}, ...]}}
Avoid duplicates with existing quizzes: {json.dumps(job_result.get("quizzes", []))}
Create 5-8 NEW multiple choice questions about:
{original_text}
Each question needs:
- question: string
- options: array of 4 strings
- correct: index of correct answer (0-3)"""
        
        response = ai.call(prompt, type="pro", temperature=0.5)
        response = clean_ai_response(response)
        data = json.loads(response)
        
        return data
    except Exception as e:
        print(f"Error regenerating quizzes: {e}")
        return {"quizzes": []}
