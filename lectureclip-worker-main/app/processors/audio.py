import os
import tempfile
import boto3
import json
from dotenv import load_dotenv
from utils.file_validator import get_safe_file_type
from utils.utils import clean_ai_response
from utils.google_ai_client import GoogleAiClient

load_dotenv()

AWS_REGION = os.getenv("AWS_REGION", "eu-west-1")
S3_BUCKET = os.getenv("S3_BUCKET", "lectureclip-uploads-prod")

s3 = boto3.client("s3", region_name=AWS_REGION)


def process_audio(file_key: str, file_type: str, orig_name: str, user_id: str, language_code: str = "en") -> dict:
   
    tmp_path = os.path.join(tempfile.gettempdir(), os.path.basename(file_key))
    s3.download_file(S3_BUCKET, file_key, tmp_path)

    real_type, is_safe = get_safe_file_type(tmp_path, file_type)
    
    if not is_safe:
        raise ValueError(
            f"File appears to be type '{real_type}' but was submitted as '{file_type}'. "
            f"Cannot process for security reasons."
        )
    
    if real_type not in ["mp3", "wav", "ogg"]:
        raise ValueError(
            f"File is type '{real_type}' which cannot be processed as audio."
        )

    from faster_whisper import WhisperModel
    model = WhisperModel("base", device="cpu", compute_type="int8")
    segments, info = model.transcribe(tmp_path, task="translate")
    print(f"[AUDIO] ✓ Transcription complete")
    trans = {"segments": [{"start": seg.start, "end": seg.end, "text": seg.text} for seg in segments], "language": info.language}
    
    transcript = [
        {"start": seg["start"], "end": seg["end"], "text": seg["text"]}
        for seg in trans.get("segments", [])
    ]
    audio_language = trans.get("language", "unknown")

    transcript_text = "\n".join([seg["text"] for seg in transcript])
    ai = GoogleAiClient()
    
    lang_instruction = f"ALL output must be in {language_code.upper()} language."
    prompt_combined = f"""
You are an assistant that processes audio transcripts and creates educational content.
{lang_instruction}
You must return ONLY valid JSON in the following structure, without any markdown formatting or code blocks:

{{
  "main_title": "Main topic of the audio in one sentence.",
  "summary": [
    {{"headline": "Headline 1", "paragraph": "Summary paragraph for headline 1."}},
    {{"headline": "Headline 2", "paragraph": "Summary paragraph for headline 2."}},
    ...
  ],
  "timestamp_summary": [
    {{"timestamp": "00:00", "summary": "Important point with context...", "emoji": "😁"}},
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
- Return ONLY the JSON object, no markdown code blocks (```json or ```)
- No additional text before or after the JSON
- Always return valid JSON syntax
- Headlines should be short and descriptive
- Use HH:MM format for timestamps
- Select only the most relevant timestamps
- Add a related emoji to each timestamp

IMPORTANT RULES FOR FLASHCARDS:
- Flashcards must cover the main concepts of the transcript
- Flashcards must be at least 5 items
- Flashcards should use short questions or key words that can be used for studying

IMPORTANT RULES FOR QUIZZES:
- Create between 5-10 multiple choice questions based on the audio transcript content
- Each question must have exactly 4 options (A, B, C, D)
- options array should contain the 4 possible answers as strings
- correct field is the index (0, 1, 2, or 3) of the correct answer in the options array
- Questions should test understanding of the main concepts discussed in the audio
- Vary the position of correct answers (don't always be the same index)
- Make questions clear and unambiguous

Audio transcript:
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
            "error": "Invalid JSON from model",
            "raw": response_json,
            "cleaned": cleaned_json,
            "parse_error": str(e),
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
    parsed["detected_language"] = audio_language
    parsed["user_id"] = user_id
    
    return parsed
