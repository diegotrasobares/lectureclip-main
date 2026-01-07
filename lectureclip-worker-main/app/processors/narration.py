import os
import tempfile
import uuid
import json
import boto3
from utils.narrator import Narrator
from utils.google_ai_client import GoogleAiClient
from utils.utils import clean_ai_response

AWS_REGION = os.getenv("AWS_REGION", "eu-west-1")
S3_BUCKET = os.getenv("S3_BUCKET", "lectureclip-uploads-prod")
s3 = boto3.client("s3", region_name=AWS_REGION)

def process_narration(summary_json: dict, job_id: str, language: str = "en") -> tuple:
    print(f"Processing narration for job {job_id}")
    summary_text = summary_json.get("summaryText") or summary_json.get("summary") or ""
    file_key = summary_json.get("fileKey")
    instructions = summary_json.get("instructions", "")
    voice = summary_json.get("voice")
    
    print(f"Instructions: {instructions}")
    
    ai = GoogleAiClient()
    sys = "Adapt the summary so it sounds like a short engaging podcast. No intro/outro; just the content."
    if instructions:
        sys += f"\n\nFollow these style instructions from the user:\n{instructions}\n"

    prompt = f"""{sys}

Summary:
{summary_text}

Respond with ONLY a JSON object with one field:
- "text": the podcast adaptation
"""
    response = ai.call(prompt=prompt, type="pro", temperature=0.7).strip()
    
    response = clean_ai_response(response)
    try:
        response_json = json.loads(response)
        podcast_text = response_json.get("text", response)
    except json.JSONDecodeError:
        print(f"Failed to parse JSON for job {job_id}, using raw text")
        podcast_text = response
    
    
    voice_lang = language.split("-")[0].lower() 
    
    tts_voice = voice if voice else "Kore"
    
    narrator = Narrator()
    tmp_wav = os.path.join(tempfile.gettempdir(), f"narration_{job_id}.wav")
    
    print(f"Generating TTS with Gemini (voice: {tts_voice}, language: {voice_lang})")
    output_path = narrator.call(
        text=podcast_text,
        voice_name=tts_voice,
        output_audio_path=tmp_wav,
        language_code=voice_lang
    )

    narration_key = f"narrations/{job_id}.wav"
    print(f"Uploading narration to S3: {narration_key}")
    s3.upload_file(output_path, S3_BUCKET, narration_key, ExtraArgs={"ContentType": "audio/wav"})
    os.remove(output_path)
    
    return narration_key, podcast_text
