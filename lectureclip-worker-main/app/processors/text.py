import os
import tempfile
import boto3
import json
from dotenv import load_dotenv
from utils.google_ai_client import GoogleAiClient
from PyPDF2 import PdfReader
import docx
from utils.utils import save_log, clean_ai_response
import re

load_dotenv()

AWS_REGION = os.getenv("AWS_REGION", "eu-west-1")
S3_BUCKET = os.getenv("S3_BUCKET", "lectureclip-uploads-prod")

s3 = boto3.client("s3", region_name=AWS_REGION)
ai = GoogleAiClient()


def extract_text_from_file(file_path: str, file_type: str) -> str:
    print(f"Extracting text from file: {file_path}")
    if file_type in ["txt", "plain"]:
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            return f.read()
    elif file_type == "pdf":
        reader = PdfReader(file_path)
        return "\n".join(page.extract_text() or "" for page in reader.pages)
    elif file_type == "docx":
        doc = docx.Document(file_path)
        return "\n".join(p.text for p in doc.paragraphs)
    else:
        raise ValueError(f"Unsupported file format: {file_type}")


def process_text(file_key: str, file_type: str, original_file_name: str, user_id: str, language_code: str = "es") -> dict:
    tmp_path = os.path.join(tempfile.gettempdir(), os.path.basename(file_key))
    s3.download_file(S3_BUCKET, file_key, tmp_path)

    text_content = extract_text_from_file(tmp_path, file_type)

    lang_instruction = f"ALL output must be in {language_code.upper()} language."
    prompt = f"""
You are an assistant that summarizes documents and creates educational content.
{lang_instruction}
Return ONLY valid JSON in the following format, no markdown or code blocks:
{{
    "main_title": "string",
  "summary": [
  {{
  "paragraph_title": "string",
  "paragraph_text": "string"
  }}
  ...
  ],
  "key_points": [
    {{"emoji": "...", "text": "...", "reference": "..."}},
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
  ],
  "language": "string",
}}
IMPORTANT RULES FOR SUMMARY AND KEY POINTS:
- key_points must be an array of objects, each with emoji, text, and reference fields
- The title should be short and descriptive
- Add <b></b> tags around important text on the paragraph_text
- The paragraph_title should be descriptive and concise about the paragraph content
- Return ONLY the JSON object, no markdown or code blocks
- No additional text before or after the JSON
- reference should be a quote from the original text where the key point is found
- The text language should be in code "{language_code}"

IMPORTANT RULES FOR FLASHCARDS:
- Flashcards should cover the main concepts of the text using short questions or key words that can be used for studying
- Flashcards must be at least 5 items

IMPORTANT RULES FOR QUIZZES:
- Create between 5-10 multiple choice questions based on the document content
- Each question must have exactly 4 options (A, B, C, D)
- options array should contain the 4 possible answers as strings
- correct field is the index (0, 1, 2, or 3) of the correct answer in the options array
- Questions should test understanding of the main concepts
- Vary the position of correct answers (don't always be the same index)
- Make questions clear and unambiguous

Document content:
{text_content}
"""
    summary_json_str = ai.call(prompt, type="pro", temperature=0.5)
    save_log(prompt, summary_json_str, file_key)
    
    try:
        summary_json_str = clean_ai_response(summary_json_str)
        summary_data = json.loads(summary_json_str)
    except Exception as e:
        print(f"ERROR parsing summary JSON: {e}")
        raise ValueError("Failed to parse AI response as JSON.")

    summary_data["file_type"] = file_type
    job_id_match = re.search(r"([a-f0-9\-]{36})", file_key)
    summary_data["file_key"] = job_id_match.group(1) if job_id_match else "unknown"
    summary_data["original_text"] = text_content
    summary_data["original_file_name"] = original_file_name
    summary_data["user_id"] = user_id
    if "language" not in summary_data:
        summary_data["language"] = "unknown"

    return summary_data
