import os
import uuid
from fastapi import FastAPI, Request, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, Response
from dotenv import load_dotenv

from app.utils.job_handlers import (
    JobRequest,
    create_job,
    get_job_status,
    get_user_jobs,
)
from app.utils.narration_handler import create_narration_job
from app.utils.ai_regenerators import regenerate_flashcards, regenerate_quizzes
from app.utils.s3_utils import generate_presigned_url
from app.utils.access_validator import validate_file_access, get_user_from_request
from app.supabase_client import supabase

load_dotenv()

app = FastAPI()

allowed_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.port = int(os.getenv("PORT", "8080"))
AWS_REGION = os.getenv("AWS_REGION", "eu-west-1")
S3_BUCKET = os.getenv("S3_BUCKET", "lectureclip-uploads-prod")

import boto3
s3 = boto3.client("s3", region_name=AWS_REGION)

@app.options("/api/file")
async def options_file():
    return {"ok": True}

#ENDPOINTS

# POST ENDPOINTS 

@app.post("/jobs")
def create_job_endpoint(request_obj: JobRequest, request: Request):
    if not request_obj.userId:
        request_obj.userId = request.cookies.get("lectureclip_user_id")
    
    if not request_obj.userId:
        raise HTTPException(status_code=401, detail="No user identifier provided")
    
    return create_job(request_obj)




@app.post("/jobs/{job_id}/verify-access")
async def verify_file_access(job_id: str, request: Request):
    try:
        body = await request.json()
        user_id = get_user_from_request(body, request.cookies)
        print(f"Verifying access for user_id: {user_id} on job_id: {job_id}")
        validate_file_access(job_id, user_id)
        
        return {
            "jobId": job_id,
            "hasAccess": True,
            "message": "Access verified"
        }
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error verifying access: {str(e)}")
        raise HTTPException(status_code=500, detail="Error verifying access")

@app.post("/api/auth/anonymous")
def create_anonymous_user(response: Response):
    anon_id = str(uuid.uuid4())
    response.set_cookie(
        key="lectureclip_user_id",
        value=anon_id,
        max_age=30 * 24 * 60 * 60, 
        httponly=False,
        secure=False,  
        samesite="lax"
    )
    return {"userId": anon_id}


@app.post("/jobs/{job_id}/narrate")
async def narrate_job_endpoint(job_id: str, request: Request):
    body = await request.json()
    user_id = get_user_from_request(body, request.cookies)
    print(f"Narration request by user_id: {user_id} for job_id: {job_id}")
    validate_file_access(job_id, user_id)
    
    return create_narration_job(job_id, body)


@app.post("/jobs/{job_id}/regenerate-flashcards")
async def regenerate_flashcards_endpoint(job_id: str, request: Request):
    body = await request.json()
    user_id = get_user_from_request(body, request.cookies)
    
    result = regenerate_flashcards(job_id, user_id)
    
    if "error" in result:
        return Response(content=result.get("error"), status_code=result.get("status", 500))
    return result


@app.post("/jobs/{job_id}/regenerate-quizzes")
async def regenerate_quizzes_endpoint(job_id: str, request: Request):
    body = await request.json()
    user_id = get_user_from_request(body, request.cookies)

    result = regenerate_quizzes(job_id, user_id)
    
    if "error" in result:
        return Response(content=result.get("error"), status_code=result.get("status", 500))
    return result



# GET ENDPOINTS

@app.get("/api/presigned-url")
def get_presigned_url(request: Request, key: str, job_id: str | None = None):
    if not key:
        return Response(content="Missing key parameter", status_code=400)
    
    try:
        if job_id:
            user_id = get_user_from_request(cookies=request.cookies)
            validate_file_access(job_id, user_id)
        
        url = generate_presigned_url(key)
        return {"key": key, "presignedUrl": url}
    except HTTPException as e:
        return Response(content=e.detail, status_code=e.status_code)
    except Exception as e:
        return Response(content=f"Error generating presigned URL: {str(e)}", status_code=500)


@app.get("/jobs/user/{user_id}")
def get_user_jobs_endpoint(user_id: str):
    return get_user_jobs(user_id)


@app.get("/jobs/{job_id}")
def get_job_endpoint(job_id: str, request: Request):
    return get_job_status(job_id)


@app.get("/api/file")
async def get_file(request: Request, key: str, job_id: str | None = None):
    try:
        if job_id:
            user_id = get_user_from_request(cookies=request.cookies)
            validate_file_access(job_id, user_id)
        
        obj_head = s3.head_object(Bucket=S3_BUCKET, Key=key)
        file_size = obj_head["ContentLength"]

        range_header = request.headers.get("Range")
        status_code = 200
        headers = {}

        if range_header:
            try:
                range_start = int(range_header.split("bytes=")[1].split("-")[0])
                range_end = file_size - 1
                status_code = 206
                headers["Content-Range"] = f"bytes {range_start}-{range_end}/{file_size}"
                obj = s3.get_object(Bucket=S3_BUCKET, Key=key, Range=f"bytes={range_start}-{range_end}")
            except:
                obj = s3.get_object(Bucket=S3_BUCKET, Key=key)
        else:
            obj = s3.get_object(Bucket=S3_BUCKET, Key=key)

        headers["Content-Type"] = obj["ContentType"]
        headers["Content-Length"] = str(file_size)
        headers["Accept-Ranges"] = "bytes"

        return StreamingResponse(obj["Body"], status_code=status_code, headers=headers, media_type=obj["ContentType"])
    except Exception as e:
        print(f"Error serving file: {str(e)}")
        raise HTTPException(status_code=404, detail="File not found")


# OTHER ENDPOINTS

@app.delete("/api/file")
async def delete_file(request: Request, key: str):
    try:
        if not key:
            raise HTTPException(status_code=400, detail="Missing key parameter")
        
        # Delete from S3
        s3.delete_object(Bucket=S3_BUCKET, Key=key)
        
        return {"success": True, "message": "File deleted successfully"}
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error deleting file: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error deleting file: {str(e)}")



@app.patch("/jobs/{job_id}/visibility")
async def update_file_visibility(job_id: str, request: Request):
    try:
        body = await request.json()
        is_public = body.get("public", False)
        user_id = get_user_from_request(body, request.cookies)
        
        if not user_id:
            raise HTTPException(status_code=401, detail="Authentication required")
        
        result = supabase.table("files").select("*").eq("job_id", job_id).execute()
        
        if not result.data or len(result.data) == 0:
            raise HTTPException(status_code=404, detail="File not found")
        
        file_record = result.data[0]
        
        if file_record.get("user_id") != user_id:
            raise HTTPException(status_code=403, detail="Only file owner can change visibility")
        
        supabase.table("files").update({"public": is_public}).eq("job_id", job_id).execute()
        
        return {
            "jobId": job_id,
            "public": is_public,
            "message": "File visibility updated"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error updating file visibility: {str(e)}")
        raise HTTPException(status_code=500, detail="Error updating visibility")
