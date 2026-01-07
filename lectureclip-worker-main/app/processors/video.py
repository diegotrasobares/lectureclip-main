import os
import tempfile
import boto3
import json
import subprocess
from dotenv import load_dotenv
from utils.file_validator import get_safe_file_type
from utils.utils import clean_ai_response
from utils.google_ai_client import GoogleAiClient

load_dotenv()

AWS_REGION = os.getenv("AWS_REGION", "eu-west-1")
S3_BUCKET = os.getenv("S3_BUCKET", "lectureclip-uploads-prod")

s3 = boto3.client("s3", region_name=AWS_REGION)


def process_video(file_key: str, file_type: str, job_id: str, orig_name: str, user_id: str, language_code: str = "es") -> dict:
    tmp_path = os.path.join(tempfile.gettempdir(), os.path.basename(file_key))
    s3.download_file(S3_BUCKET, file_key, tmp_path)

    real_type, is_safe = get_safe_file_type(tmp_path, file_type)
    if not is_safe:
        raise ValueError(
            f"File appears to be type '{real_type}' but was submitted as '{file_type}'. "
            f"Cannot process for security reasons."
        )
    
    if real_type not in ["mp4", "mkv"]:
        raise ValueError(
            f"File is of type '{real_type}' which cannot be processed as video."
        )

    audio_tmp_path = os.path.splitext(tmp_path)[0] + ".wav"
    subprocess.run([
        "ffmpeg", "-y", "-i", tmp_path, "-vn", "-acodec", "pcm_s16le", 
        "-ar", "16000", "-ac", "1", audio_tmp_path
    ], check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)

    from faster_whisper import WhisperModel
    model = WhisperModel("base", device="cpu", compute_type="int8")
    
    segments, info = model.transcribe(
        audio_tmp_path,
        task="transcribe",
        language=language_code,
        vad_filter=True,
        vad_parameters=dict(min_silence_duration_ms=500),
        beam_size=1,
    )

    transcript = [{"start": seg.start, "end": seg.end, "text": seg.text} for seg in segments]
    video_language = info.language
    transcript_text = "\n".join([seg["text"] for seg in transcript])

    ai = GoogleAiClient()
    
    lang_instruction = f"ALL output must be in {language_code.upper()} language."
    prompt_combined = f"""
You are an assistant that processes video transcripts and creates educational content.
{lang_instruction}
You must return ONLY valid JSON in the following structure, without any markdown formatting or code blocks:

{{
  "main_title": "Main topic of the video in one sentence.",
  "summary": [
    {{"headline": "Headline 1", "paragraph": "Summary paragraph for headline 1."}},
    {{"headline": "Headline 2", "paragraph": "Summary paragraph for headline 2."}},
    ...
  ],
  "timestamp_summary": [
    {{"timestamp": "00:00", "summary": "Important point with context...", "emoji": "🏰"}},
    {{"timestamp": "01:33", "summary": "Another important point...", "emoji": "🌍"}},
    ...
  ],
  "flashcards": [
    {{"question": "string", "answer": "string"}},
    ...
  ],
  "quizzes": [
    {{
      "question": "string",
      "options": ["option A", "option B", "option C", "option D"],
      "correct": 0
    }},
    ...
  ]
}}

IMPORTANT RULES FOR SUMMARY AND TIMESTAMPS:
- Return ONLY the JSON object, no markdown code blocks
- No additional text before or after the JSON
- Always return valid JSON syntax
- Headlines should be short and descriptive
- Use HH:MM format for timestamps
- Select only the most relevant timestamps
- Add a related emoji to each timestamp
- Make sure to cover from first to last minute

IMPORTANT RULES FOR FLASHCARDS:
- Must cover the main concepts of the transcript
- At least 5 items
- Use short questions or key words

IMPORTANT RULES FOR QUIZZES:
- Create 5-10 multiple choice questions
- Each question must have exactly 4 options
- Vary the position of correct answers
- Make questions clear and unambiguous

Video transcript:
{transcript_text}
"""
    response_json = ai.call(prompt=prompt_combined, type="pro", temperature=0.4)
    cleaned_json = clean_ai_response(response_json)
    
    try:
        parsed = json.loads(cleaned_json)
        if not isinstance(parsed, dict):
            raise ValueError("Response is not a valid JSON object")
        
        required_fields = ["main_title", "summary", "timestamp_summary", "flashcards", "quizzes"]
        for field in required_fields:
            if field not in parsed:
                raise ValueError(f"Missing required field: {field}")
    except (json.JSONDecodeError, ValueError) as e:
        parsed = {
            "main_title": "Processing Error",
            "summary": [],
            "timestamp_summary": [],
            "flashcards": [],
            "quizzes": []
        }
    
    parsed["transcript"] = transcript
    parsed["original_file"] = file_key
    parsed["original_file_name"] = orig_name
    parsed["file_type"] = real_type
    parsed["language"] = language_code
    parsed["detected_language"] = video_language
    parsed["job_id"] = job_id
    parsed["user_id"] = user_id

    return parsed
