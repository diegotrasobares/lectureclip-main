
import os
import json
import tempfile
import boto3
import uuid
from dotenv import load_dotenv

load_dotenv()

AWS_REGION = os.getenv("AWS_REGION", "eu-west-1")
S3_BUCKET = os.getenv("S3_BUCKET", "lectureclip-uploads-prod")

s3 = boto3.client("s3", region_name=AWS_REGION)


def upload_result_to_s3(data: dict, file_key: str, suffix: str = "result") -> str:

    base_name = os.path.splitext(os.path.basename(file_key))[0]
    unique_id = uuid.uuid4().hex[:8]
    new_filename = f"{base_name}_{unique_id}{suffix}.json"
    new_key = f"outputs/{new_filename}"

    tmp_out = os.path.join(tempfile.gettempdir(), new_filename)
    with open(tmp_out, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    print(f"Just before uploading to s3: temporary file path is {tmp_out} and S3 key will be {new_key}")

    s3.upload_file(
        tmp_out,
        S3_BUCKET,
        new_key,
        ExtraArgs={"ContentType": "application/json"}
    )
    
    print(f"Uploaded result to {new_key}")
    return new_key


def upload_error_to_s3(error_data: dict, file_key: str) -> str:
    return upload_result_to_s3(error_data, file_key, suffix="_error")


def generate_presigned_url(key: str, ttl: int = 86400) -> str:
    return s3.generate_presigned_url(
        "get_object",
        Params={"Bucket": S3_BUCKET, "Key": key},
        ExpiresIn=ttl
    )
